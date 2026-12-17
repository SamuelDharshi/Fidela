# Architecture

One rule explains most of the design: **the web app only records what someone asked for, and one
worker is the only thing that moves money.**

```
 browser ──HTTPS──> caddy ──> web (Next.js, API) ──> SQLite <── worker ──RPC──> reporter node
                                                                   │              │ one direct channel
                                                                   └──RPC──> fund node
```

The web app has no route to the nodes. The nodes publish no ports. Only the worker holds their RPC address.

## Parts

| Part | File | Job |
|---|---|---|
| Node client | `src/lib/fiber/rpc.ts` | Typed JSON-RPC. Separates "the node said no" from "no answer" (unknown result) |
| State changes | `src/lib/bonds.ts` | The only code that changes a bond's state, one guarded `UPDATE` each |
| Worker steps | `src/lib/engine.ts` | Reads what the nodes say, takes one step per bond. Safe to repeat |
| Worker loop | `src/worker.ts` | Ticks every second. Holds a database lease so only one runs |
| API | `src/app/api/**` | Records intent; reads status. CSRF, Zod, rate limits in `src/lib/http.ts` |
| Browser keys | `src/lib/client/keys.ts` | Makes secrets with Web Crypto, keeps them in IndexedDB |
| Screens | `src/app/**`, `src/components/**` | Landing, demo guide, reporter, bond, inbox, stats, docs |

## States

```
CREATED -> LOCKING -> HELD -> REFUNDING -> REFUNDED
                        └──> FORFEITING -> FORFEITED
LOCKING -> FAILED
FORFEITING -> REFUNDING     only if the node returned the money before we could settle
```

Every change is `UPDATE bonds SET state = new WHERE id = ? AND state = old` plus an event row, in one
transaction. If someone else moved the bond first, it changes nothing. That is why:

- double clicks are harmless (the second one finds the state already moved);
- a decision and the timeout cannot both win: a decision needs `deadline_at > now`, the timeout
  needs `deadline_at <= now`, and both are single statements on a `HELD` bond.

## Why a payment can be trusted

- **Lock:** the fund node makes a hold invoice from a hash only. The receipt code exists only after
  `get_invoice` says `Received`. The bond page never shows "Locked" from anything else.
- **Refund:** worker calls `cancel_invoice`, then waits for the invoice to read `Cancelled` and the
  reporter node's payment to read `Failed`.
- **Forfeit:** the programme's browser reveals the secret. The server checks `SHA-256(secret)` equals
  the stored hash, the worker calls `settle_invoice`, then waits for `Paid` and payment `Success`.
- **Early release by the node:** the invoice can still read `Received` after the node hands the
  money back, so the reporter node's payment status is what the worker trusts.
- **Unknown results:** a timed-out call is never retried blind. The next tick asks the nodes what
  happened first.

## Data

`programmes`, `hashes`, `bonds`, `events`, plus `health` (worker heartbeat) and `worker_lease`.
There is no column for bug details or emails. A programme secret is stored only after it is revealed
for a forfeit, so a restarted worker can finish the settlement. Receipt codes are derived from the
reporter's private link, so the database holds only their hash.

## Limits that protect the demo wallet

Per-IP rate limits, a 10 CKB bond cap, 5 open bonds per programme, 50 overall, and new locks stop
when the reporter wallet could fall under 50 CKB spendable.
