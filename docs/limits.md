# Real, mocked and trusted

## Real

- Every lock, refund and forfeit is a payment on CKB testnet between two `fnn` v0.10.1 nodes.
- Every status the screens show is read from those nodes. If a node is unreachable, the screens
  say so and keep the last confirmed status. There is no silent simulation anywhere in the product.
- Programme secrets are made and kept in the programme's browser. The server only receives hashes.
- A wrong secret is refused by both our API and the node (`Hash mismatch`).
- The 48-hour refund works with every browser closed: the worker does it.

## Mocked or simplified

- **Money is test CKB** with no value.
- **The reporter pays from a demo wallet we control.** A real reporter would pay from their own
  wallet. The reporter page shows it as a test wallet.
- **Demo programmes refund after 3 minutes, not 48 hours.** The reporter page states the shortened window ("No reply within 3 minutes").
  The node-side limits stay at 52 hours.
- **One direct channel** between our two nodes, funded from the reporter side. Not a routed network.
- **The fund is run by us**, not by a charity.
- No sign-in for reporters, no email, no GitHub login, no RUSD, no mainnet.

## What you have to trust

- The programme alone decides what is junk. The public forfeit rate is the only check.
- The fund node can refund early, and could collude with a programme.
- Fidela controls the demo wallet.
- The fund node cannot take a bond without the programme's secret.
- The worker is a single point of failure for finishing refunds. If it is down, bonds are released
  by the node's own time limit instead (see below).

## Node behaviour measured on testnet

- Held money stays in `local_balance`; spendable is `local_balance - offered_tlc_balance`.
- After both nodes restart they do not reconnect by themselves. The worker reconnects them.
- An invoice's `expiry` does **not** release a held payment: a bond was still held 70 seconds after
  its 30-second expiry (`docs/evidence.md`, scenario f).

## Not yet proven

- **The node releasing a held bond about 161 minutes before its limit: NOT observed.** The live
  test (`scripts/long-hold.ts`) locked 5 CKB on 16 December 2026 at 18:15 UTC with a 16-hour
  limit. It should have been released at about 07:34 UTC on 17 December (13:05 IST). At
  11:05 UTC (16.8 hours in, 49 minutes past the 16-hour limit) the nodes still said: invoice
  `Received`, reporter payment `Inflight`, channel `ChannelReady` (not closed), 5 CKB held. So the
  claim read from the v0.10.1 source is **not confirmed and may be wrong for this setup**. Do not
  rely on a node releasing a held bond by itself. The worker's own 48-hour refund (cancelling the
  invoice) is what returns the money, and it is proven. Open question: why the payment was still
  held past its own limit; the next step is to keep watching it and read the node logs.
- If the fund node is offline at that moment, the reporter node may force-close the channel.
- Honest reporters' willingness to post a bond is untested. See the PRD's plan to ask three and
  publish refusals.

## Compliance

Holding or moving user funds may be regulated. This is testnet only. Take legal advice in India and
in each launch market before mainnet.
