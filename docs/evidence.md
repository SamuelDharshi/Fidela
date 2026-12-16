# Phase 1 evidence

Output of `npm run prove` on CKB testnet, copied by the script itself.

```text
Run: 2026-12-16T18:12:13.294Z
reporter node fnn 0.10.1 0334b61fccb969aabde3c8f527ed0c47398b3d02a374ff8fab5fa44fcdd56956bd
fund node     fnn 0.10.1 023aa3a31b073f2c32db7d732b49bc0b11a15fa8d45b925144500b213f9d86736e
channel       0xad7c07db21187b32ecb6e28df6929f682a0186ca9e1e31d17579cbde22a3de08
limits        invoice expiry 187200 s, final_expiry_delta 187200000 ms

=== a) lock, then refund ===
  payment hash: 0x92cd7f87793154433d7829a2360cb615273fba7965207d5a4c8dacd8333bc289
  [before] channel ChannelReady | reporter 890.00 CKB | fund 10.00 CKB | held 0.00 CKB
  [held] channel ChannelReady | reporter 890.00 CKB | fund 10.00 CKB | held 5.00 CKB
  fund get_invoice: Received | reporter get_payment: Inflight
  ok: bond is held, not spent
  ok: 5 CKB more is shown as held
  ok: reporter still owns it
  ok: fund side has not received it
  fund get_invoice: Cancelled | reporter get_payment: Failed (InvoiceCancelled)
  [after] channel ChannelReady | reporter 890.00 CKB | fund 10.00 CKB | held 0.00 CKB
  ok: reporter has the full bond back
  ok: fund got nothing

=== b) lock, then forfeit with the correct secret ===
  payment hash: 0xfc3fd9936b838cc12119b1f65c815b87f02b216dd71ee27cd43ce14c66fb6c52
  [before] channel ChannelReady | reporter 890.00 CKB | fund 10.00 CKB | held 0.00 CKB
  [held] channel ChannelReady | reporter 890.00 CKB | fund 10.00 CKB | held 5.00 CKB
  fund get_invoice: Received | reporter get_payment: Inflight
  ok: bond is held, not spent
  ok: 5 CKB more is shown as held
  ok: reporter still owns it
  ok: fund side has not received it
  fund get_invoice: Paid | reporter get_payment: Success
  [after] channel ChannelReady | reporter 885.00 CKB | fund 15.00 CKB | held 0.00 CKB
  ok: fund received the bond
  ok: reporter lost the bond

=== c) forfeit with a wrong secret must fail ===
  payment hash: 0x4396f3ce2422218e0a1bb52fa43fac5ebdbaba013e0a16d9d84de16d82f612cc
  [before] channel ChannelReady | reporter 885.00 CKB | fund 15.00 CKB | held 0.00 CKB
  [held] channel ChannelReady | reporter 885.00 CKB | fund 15.00 CKB | held 5.00 CKB
  fund get_invoice: Received | reporter get_payment: Inflight
  ok: bond is held, not spent
  ok: 5 CKB more is shown as held
  ok: reporter still owns it
  ok: fund side has not received it
  node refused: settle_invoice: Hash mismatch
  fund get_invoice: Received | reporter get_payment: Inflight
  ok: bond is still held
  cleanup: refund
  fund get_invoice: Cancelled | reporter get_payment: Failed (InvoiceCancelled)
  [after] channel ChannelReady | reporter 885.00 CKB | fund 15.00 CKB | held 0.00 CKB
  ok: reporter has the full bond back
  ok: fund got nothing

=== d) lock, then automatic refund by a timer ===
  payment hash: 0x665dbe68fbe0e42d14ab930e6267a1c7b2dd36ebd0f1cb9c37dd6ccd931bce0d
  [before] channel ChannelReady | reporter 885.00 CKB | fund 15.00 CKB | held 0.00 CKB
  [held] channel ChannelReady | reporter 885.00 CKB | fund 15.00 CKB | held 5.00 CKB
  fund get_invoice: Received | reporter get_payment: Inflight
  ok: bond is held, not spent
  ok: 5 CKB more is shown as held
  ok: reporter still owns it
  ok: fund side has not received it
  timer: 30 s (shortened for this proof; the app window is 48 h)
  timer fired, cancelling
  fund get_invoice: Cancelled | reporter get_payment: Failed (InvoiceCancelled)
  [after] channel ChannelReady | reporter 885.00 CKB | fund 15.00 CKB | held 0.00 CKB
  ok: reporter has the full bond back
  ok: fund got nothing

=== e) lock, restart both nodes, then refund ===
  payment hash: 0xdb6fc642fd9550606f06ae66bb286a0be20c140f51e583a9e285dce77b7a19b0
  [before] channel ChannelReady | reporter 885.00 CKB | fund 15.00 CKB | held 0.00 CKB
  [held] channel ChannelReady | reporter 885.00 CKB | fund 15.00 CKB | held 5.00 CKB
  fund get_invoice: Received | reporter get_payment: Inflight
  ok: bond is held, not spent
  ok: 5 CKB more is shown as held
  ok: reporter still owns it
  ok: fund side has not received it
  fnn process ids before: 811, 812
  ok: both nodes are down
  fnn process ids after: 975, 976
  nodes did NOT reconnect within 60 s; calling connect_peer
  reconnected after connect_peer
  fund get_invoice: Received | reporter get_payment: Inflight
  ok: bond is still held after restart
  fund get_invoice: Cancelled | reporter get_payment: Failed (InvoiceCancelled)
  [after] channel ChannelReady | reporter 885.00 CKB | fund 15.00 CKB | held 0.00 CKB
  ok: reporter has the full bond back
  ok: fund got nothing

=== f) extra: invoice expiry does not release a held bond ===
  payment hash: 0x4aab69182b6c7985e6134153a917b2c9731851de7de7bc84a7b9fed68c0de0f4
  [before] channel ChannelReady | reporter 885.00 CKB | fund 15.00 CKB | held 0.00 CKB
  [held] channel ChannelReady | reporter 885.00 CKB | fund 15.00 CKB | held 5.00 CKB
  fund get_invoice: Received | reporter get_payment: Inflight
  ok: bond is held, not spent
  ok: 5 CKB more is shown as held
  ok: reporter still owns it
  ok: fund side has not received it
  invoice expiry was 30 s; waiting 100 s
  fund get_invoice: Received | reporter get_payment: Inflight
  ok: still held 70 s after invoice expiry
  fund get_invoice: Cancelled | reporter get_payment: Failed (InvoiceCancelled)
  [after] channel ChannelReady | reporter 885.00 CKB | fund 15.00 CKB | held 0.00 CKB
  ok: reporter has the full bond back
  ok: fund got nothing

=== summary ===
PASS  a) lock, then refund
PASS  b) lock, then forfeit with the correct secret
PASS  c) forfeit with a wrong secret must fail
PASS  d) lock, then automatic refund by a timer
PASS  e) lock, restart both nodes, then refund
PASS  f) extra: invoice expiry does not release a held bond
```
