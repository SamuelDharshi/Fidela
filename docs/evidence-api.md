# Phase 2 evidence

Output of `npm run api-check`: real web app, worker and CKB testnet nodes.

```text
Run: 2026-12-16T18:26:00.521Z
POST /api/demo -> 201
POST /api/inbox/hashes -> 200
  added 20 hashes

=== 1. Good faith ===
POST /api/p/demo-e7432be38a/bonds -> 201
  state HELD | payment hash 0x4d68b999bc7f5d506cb32ae90a34fbee1d194fca3997625b2f8511ba6e790757
POST /api/inbox/check -> 200
  receipt code checked: bond 1 is HELD
POST /api/inbox/bonds/1/good-faith -> 202
  state REFUNDED (GOOD_FAITH) | payment hash 0x4d68b999bc7f5d506cb32ae90a34fbee1d194fca3997625b2f8511ba6e790757

=== 2. Junk ===
POST /api/p/demo-e7432be38a/bonds -> 201
  state HELD | payment hash 0xafad3bf516ebf36dfcfde9d5fe11c17aea7af5112cefda0a72d4394513fbcbe0
POST /api/inbox/check -> 200
  receipt code checked: bond 2 is HELD
POST /api/inbox/bonds/2/junk -> 202
  state FORFEITED | payment hash 0xafad3bf516ebf36dfcfde9d5fe11c17aea7af5112cefda0a72d4394513fbcbe0

=== 3. No reply (demo window: 3 minutes, shortened for demo) ===
POST /api/p/demo-e7432be38a/bonds -> 201
  state HELD | payment hash 0xc3f81c9a76c6693fd99ab0315a687f8f076ee5047e7530820c48cbe53a051a37
POST /api/inbox/check -> 200
  receipt code checked: bond 3 is HELD
  doing nothing
  state REFUNDED (TIMEOUT) | payment hash 0xc3f81c9a76c6693fd99ab0315a687f8f076ee5047e7530820c48cbe53a051a37
```
