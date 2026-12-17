# Feedback for the Fiber Network team

**From:** the Fidela project (a refundable bond for bug reports, built on Fiber)
**About:** `fnn` v0.10.1 on CKB testnet, hold invoices in particular
**Status of this document:** every claim is labelled so you can tell how sure we are.

| Label | Meaning |
|---|---|
| **MEASURED** | We ran it on testnet and kept the output (`docs/evidence.md`, `scripts/long-hold.ts`). |
| **SOURCE-READ** | We read it in the v0.10.1 source and did not see it happen. |
| **HYPOTHESIS** | Our best explanation. Not verified. We say what would verify it. |

---

## 1. Summary

Fiber's **hold invoice** is exactly the primitive that conditional payments need: lock money now,
decide later. We built a product on it and it works. But a hold has **no lifecycle of its own**.
It is spread across an invoice, a payment and a channel's pending payments, each with its own
status and its own clock, and **they disagree**.

The result is that a developer cannot answer the one question a hold-based product must answer:

> **"This payment is held. When, exactly, will it stop being held, and how will I find out?"**

In our tests the answer was: *not when the invoice says, not when we expected from the source, and
you find out only by polling two different nodes.* One held payment was still `Inflight` **23.5 hours
into a 16-hour limit**.

We propose a small, backward-compatible change: make the hold a **first-class object with one state,
one deadline and push events**, plus three smaller fixes (peer persistence, an `available_balance`
field, and a shorter minimum for short holds).

---

## 2. Who we are and what we built

Bug bounty programmes drown in junk reports. Fidela asks a first-time reporter for a small bond
(5 test CKB), locked with a Fiber hold invoice:

* **Good faith** → the receiver cancels the invoice → refund.
* **Junk** → the receiver settles it with a secret → forfeit to a separate fund.
* **No reply in 48 hours** → refund automatically.

So our product is a long-held payment that ends one of two ways. That makes us an unusually good
stress test of hold invoices. See the [README](README.md) for the app.

---

## 3. The problem

A hold invoice has three places where "state" lives, and no one place that is the truth.

```
   Receiver (fund node)                      Sender (reporter node)
   --------------------                      ----------------------
   get_invoice  -> "Received"                get_payment -> "Inflight"
   its own expiry (seconds)                  the payment's own limit (milliseconds)
                                             list_channels -> pending_tlcs[]
                                                (finished entries stay: RemoveAckConfirmed)
```

What we found, one by one:

| # | Finding | How sure |
|---|---|---|
| 1 | **Invoice `expiry` does not release a held payment.** With a 30 s expiry, the bond was still held 70 s after it. | MEASURED (`docs/evidence.md`, scenario f) |
| 2 | **A held payment outlived its own limit.** Locked 16 Dec 2026 18:15 UTC with a 16 h limit. At 17 Dec 11:05 UTC (16.8 h), 12:24 UTC (18.1 h) and again at 17:47 UTC (23.5 h, 7.5 h past the limit): invoice `Received`, payment `Inflight`, channel `ChannelReady`, 5 CKB held. | MEASURED (`scripts/long-hold.ts check`) |
| 3 | **The source suggests an early removal we never saw.** The code appears to remove a held TLC about 160 min (plus a 60 s check) before the payment limit. It did not happen in our run. | SOURCE-READ, then contradicted by (2) |
| 4 | **Nodes do not reconnect after a restart.** After restarting both, no peers appeared within 60 s. A manual `connect_peer` was needed. | MEASURED (scenario e) |
| 5 | **Held money is inside `local_balance`.** "Can I take another payment?" needs `local_balance - offered_tlc_balance`, which you must know to compute. | MEASURED |
| 6 | **`pending_tlcs` keeps finished entries** (`RemoveAckConfirmed`), so its length is not "how many are live". | MEASURED |
| 7 | **The invoice can still say `Received` after the node released the money.** The sender's payment status is the real answer. | SOURCE-READ (we handle it, but could not trigger it) |
| 8 | **Minimum hold is 16 hours.** `final_expiry_delta` is limited to 16 h to 14 days. A product that wants a 1-hour hold still ties up liquidity for 16 hours. | SOURCE-READ (the documented range; we used 52 h and never tried smaller) |

---

## 4. The real pain point

Findings 1, 2, 3 and 7 are one problem seen from four angles:

> **The hold is not modelled as one thing with a deadline the network enforces and tells you about.**

It is an invoice (receiver view) plus a payment (sender view) plus a channel's TLC. Each has its own
timer, and the timers use different units (seconds vs milliseconds) and different clocks. Nothing
says "this hold ends at time T, for reason R".

Why this is more than a nuisance:

1. **A hold-based product cannot promise a refund time.** Ours promises 48 hours. We can promise it
   only because our own worker cancels the invoice. If we had trusted the network's limit, we could
   not say when the money comes back.
2. **Liquidity can be stranded.** A held payment that outlives its limit locks the sender's
   channel balance with no automatic exit. On a small channel that blocks everything else.
3. **A node going offline at the wrong moment is dangerous.** Our reading of the source is that if
   the receiver is offline when a held TLC must be released, the sender's node may **force-close
   the channel**. That is expensive and is exactly what a developer cannot test safely.
4. **Every developer re-discovers this.** It took us repeated testing and source reading to learn the lifecycle. Escrow, subscriptions,
   marketplaces, pay-on-delivery and our bonds all need a hold. They will all hit the same wall.

This is architectural, not a one-line bug. Hold invoices are the doorway from "payments" to
"programmable payments", which is what Fiber is trying to be. A doorway should not be this dark.

---

## 5. What could have been done

The cheapest time to fix this was when hold invoices were added. The pattern that was missing is
**"a long-running operation is a resource with a status, a deadline and events"**, the same pattern
payment providers use for authorisations (authorise, capture or void, with an expiry).

Concretely, the design should have started from these questions:

1. What is the single object a developer holds? (A *hold*.)
2. What states can it be in, and who moves it between them?
3. What is the one deadline, in one unit, and what happens exactly when it passes?
4. How does a developer learn about a change without polling two nodes?

Today (1), (3) and (4) have no answer, and (2) is implicit.

---

## 6. Near-perfect solution

### 6.1 A first-class hold, with one state

```
   REQUESTED -> HELD -> SETTLED         (receiver settled with the secret)
                  |
                  +---> CANCELLED       (receiver cancelled: refund)
                  |
                  +---> EXPIRED         (the deadline passed: refund, automatically)
                  |
                  +---> FAILED          (the payment never became held)
```

One new read call, answering on **either** node with the **same** answer:

```jsonc
// get_hold { "payment_hash": "0x8c7d..." }
{
  "state": "HELD",
  "amount": "0x1dcd6500",
  "held_since": 1797444950477,        // ms
  "release_at": 1797502550477,        // ms: the ONE deadline the network will enforce
  "release_reason": null,             // "cancelled" | "settled" | "expired" once finished
  "sender_status": "Inflight",        // what the sender's payment says
  "receiver_status": "Received"       // what the invoice says
}
```

The rule that matters: **`release_at` is enforced.** When it passes, the hold becomes `EXPIRED` and
the money returns, on both nodes, in the same step. No more "invoice says one thing, payment says
another".

### 6.2 Push, not poll

A subscription (or a webhook) for hold state changes: `hold.held`, `hold.settled`,
`hold.cancelled`, `hold.expired`. We poll two nodes every second today. That is wasteful and, worse,
we only see a release when our next poll lands.

### 6.3 Three smaller fixes

| Fix | What | Why |
|---|---|---|
| **Peer persistence** | Remember peers across restarts and reconnect on start. | Finding 4. Every deployment writes the same `connect_peer` workaround. |
| **`available_balance`** | Add it to `list_channels` (= `local_balance - offered_tlc_balance`). | Finding 5. One field removes a whole class of off-by-held bugs. |
| **Short holds** | Allow `final_expiry_delta` below 16 h behind an explicit, documented safety setting. | Finding 8. Many holds are minutes to hours. |

### 6.4 Documentation

Add one page: **"Hold invoices: lifecycle and deadlines"**, with the diagram above and a table of
which unit and clock each field uses. Most of our lost time was reading source to learn this.

---

## 7. Implementation plan

Small steps, each shippable and each with a test that fails today.

| Phase | Work | Done when |
|---|---|---|
| **0. Reproduce** | Check in our two scripts (`scripts/prove.ts` scenario f, `scripts/long-hold.ts`) as a public repro. Find why the 16 h payment outlived its limit (see Section 9). | The maintainers can run it and see (2). |
| **1. `available_balance` + docs** | Add the field. Write the lifecycle page. | No behaviour change; one new field. Lowest risk. |
| **2. Peer persistence** | Persist peers; reconnect on start with backoff. | Restart both nodes: peers are back within seconds, no manual call. |
| **3. `get_hold` (read only)** | Compute the unified state from existing data. | Same answer from both nodes for every state in the diagram. |
| **4. Enforce `release_at`** | When the deadline passes, fail the held TLC and mark `EXPIRED` on both sides. | A hold with a 20-minute limit returns the money at 20 minutes, even if the invoice is `Received`. |
| **5. Events** | Subscription or webhook for hold changes. | A client gets `hold.expired` without polling. |
| **6. Short holds** | Lower the minimum behind a setting; test force-close safety. | A 1-hour hold works and an offline receiver does not close the channel. |

Phases 1 to 3 are additive. Only phases 4 and 6 change behaviour, and both can ship behind a flag.

**Tests to add** (each is a scenario we already run by hand):

1. Invoice expiry shorter than the hold limit: money stays held (documents finding 1).
2. Hold passes `release_at`: both nodes agree it is `EXPIRED` and the sender's balance is back.
3. Restart both nodes mid-hold: still held, peers return on their own.
4. Receiver offline when the deadline passes: **no force-close**, and the hold resolves when it returns.
5. Wrong secret on settle: refused (this already works; keep it).

---

## 8. What we did in Fidela because of this

These are the workarounds a developer has to write today. They are also the proof of the pain:

* **One worker is the only caller of the nodes**, and it reads node state before it acts. State
  changes are one guarded database update each, so a decision and a timeout can never both win.
* **Our own 48 h timer** cancels the invoice. We do **not** trust the node's limit to return money.
* **We treat the sender's payment status as the truth**, and the invoice status as a hint.
* **We call `connect_peer` on start and after any peer loss.**
* **We compute `spendable` ourselves** and pause new bonds when it is low.
* **We label refunds** `GOOD_FAITH`, `TIMEOUT` or `NODE_EXPIRED`, so we can tell the node returned it.
* A node being down is **shown on screen**, never hidden. We never invent a status.

All of this is in `src/lib/engine.ts`, `src/lib/bonds.ts` and `docs/architecture.md`.

---

## 9. What we do not know (and how to find out)

* **Why did the 16-hour payment outlive its limit?** We do not know.
  * *HYPOTHESIS A:* the sender's actual TLC expiry is the invoice's `final_expiry_delta` **plus** a
    per-hop delta, so the real limit is later than 16 h. *Check:* read `tlc_expiry` on the pending
    TLC in `list_channels` and compare it with the lock time.
  * *HYPOTHESIS B:* the early-removal path (finding 3) only runs in a state we were not in (for
    example, only for forwarded TLCs, not a direct channel). *Check:* the source around that check,
    with a routed payment.
  * *HYPOTHESIS C:* a real bug. *Check:* the maintainers' own run of `scripts/long-hold.ts`.
* **Does an offline receiver really cause a force-close?** We read it; we did not trigger it
  because it risks the channel. A maintainer-run test on a throwaway channel would settle it.

We would rather say this than pretend. Our bond **does not depend** on the answer, because our own
timer returns the money.

---

## 10. Alternatives we considered

| Option | Why not |
|---|---|
| Use ordinary payments and refund by hand | Not atomic; the refund can fail after the payment succeeded, and it needs a second payment path. |
| Escrow in a CKB script on-chain | Works, but every lock and refund is an on-chain transaction: slower and dearer, which defeats a 5 CKB bond. Fiber's hold is the right tool. |
| Poll harder and wait for the node | We did; findings 2 and 7 show it can leave a bond held with no end date. |
| Fix it only inside Fidela | We did that (Section 8). It does not help the next developer. |

---

## 11. Risks and trade-offs of the proposal

| Risk | Mitigation |
|---|---|
| Enforcing `release_at` could race with a settle in flight | Settle wins if the secret arrives first; define the tie rule and test it (test 2 and 5). |
| Shorter holds weaken force-close safety margins | Keep it behind a setting; require the operator to accept the margin (phase 6). |
| Unified state hides which side is lagging | Return `sender_status` and `receiver_status` next to `state`, as in 6.1. |
| Events add a delivery guarantee to support | Start with at-least-once and an idempotency key (the payment hash). |

---

## 12. How to judge whether it worked

* A developer can build a hold-based product **without reading node source** to learn the lifecycle.
* The same `payment_hash` gives the **same state** from both nodes, always.
* A hold with a deadline **returns the money at the deadline**, with the invoice and the payment agreeing.
* After a restart, peers return with **no application code**.
* The workarounds in Section 8 are no longer needed in a product like ours.

---

## 13. Reproduce it

```bash
# finding 1 (invoice expiry does not release a hold) and finding 4 (no reconnect)
npm run prove                       # about 5 minutes; rewrites docs/evidence.md

# findings 2 and 3 (a hold outliving its limit)
npx tsx scripts/long-hold.ts start  # locks 5 CKB with a 16 h limit
npx tsx scripts/long-hold.ts check  # run again over the next day
```

Node setup is in [docs/setup.md](docs/setup.md). Evidence: [docs/evidence.md](docs/evidence.md) and
[docs/limits.md](docs/limits.md).

---

## 14. Closing

Fiber already has the hard part: a payment that can be locked and then either returned or kept. What
is missing is the thin layer that makes it **predictable**: one object, one deadline, one place to
look, and a message when it changes. That layer is small, mostly additive, and it turns hold invoices
from "a feature you can use if you read the source" into "the reason people build on Fiber".

We are happy to turn Sections 6 and 7 into issues or a pull request, and to share our scripts as the
public reproduction.
