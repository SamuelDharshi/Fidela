# What is real and what you have to trust

## Real

- Every lock, refund and forfeit is a payment on the CKB testnet between two `fnn` v0.10.1 nodes.
- The channel behind them was opened by a real on-chain transaction:
  `0x4047c3e41802db5b75d142ea1f3151481068660c102fa3d161a17692053adad9`, committed in block 23,408,487.
  Addresses, scripts and the code that makes the calls are in the README, section 8.
- Every status the screens show is read from those nodes. If a node is unreachable, the screens say
  so and keep the last confirmed status.
- Programme secrets are made and kept in the programme's browser. The server only receives hashes.
- A wrong secret is refused by both our API and the node (`Hash mismatch`).
- The 48-hour refund works with every browser closed: the worker does it.
- Fidela deploys no contract of its own. The channel uses Fiber's funding-lock script.

## How it is set up

- **Test CKB.** The money is CKB testnet money.
- **One wallet.** The reporter pays from a wallet that Fidela runs. The reporter page shows its real
  balance, read from the node.
- **Two windows.** Programmes made from the Get started page refund after 3 minutes so you can watch
  it. A real programme uses 48 hours. The node-side limits stay at 52 hours either way.
- **One direct channel** between the two nodes, funded from the reporter side.
- **The fund** for junk bonds is run by Fidela.
- No sign-in for reporters, no email, no GitHub login, no RUSD, no mainnet.

## What you have to trust

- The programme alone decides what is junk. The public forfeit rate is the only check.
- The fund node can refund early, and could collude with a programme.
- Fidela runs the wallet.
- The fund node cannot take a bond without the programme's secret.
- The worker finishes refunds. It runs as one process, so if it is down, a bond is released by the
  node's own time limit instead.

## Node behaviour measured on testnet

- Held money stays in `local_balance`; spendable is `local_balance - offered_tlc_balance`.
- After both nodes restart they do not reconnect by themselves. The worker reconnects them.
- An invoice's `expiry` does not release a held payment: a bond was still held 70 seconds after its
  30-second expiry (`docs/evidence.md`, scenario f).
- A 16-hour hold, started on 16 December 2026 at 18:15 UTC, was still held at 11:05 UTC, at
  12:24 UTC and at 17:47 UTC on 17 December, which is 23.5 hours in (invoice `Received`, payment `Inflight`, channel `ChannelReady`, 5 CKB
  held). Refunds therefore come from the worker cancelling the invoice, not from waiting for the
  node. The v0.10.1 source suggested an earlier release (about 161 minutes before the limit); that
  was not seen. Check it again with `npx tsx scripts/long-hold.ts check`.
- If the fund node is offline at that moment, the reporter node may force-close the channel.

## Compliance

Testnet only. Holding or moving user funds may be regulated, so take legal advice before mainnet.
