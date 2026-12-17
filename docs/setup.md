# Node setup (CKB testnet)

Two `fnn` v0.10.1 nodes on one Linux machine (here: Ubuntu 24.04 in WSL 2).

| Node | Role | P2P | RPC |
|---|---|---|---|
| reporter | test wallet, pays bonds | 127.0.0.1:8228 | 127.0.0.1:8227 |
| fund | creates, settles and cancels hold invoices | 127.0.0.1:8238 | 127.0.0.1:8237 |

Keys, passwords, node data and logs live in `~/.fidela` inside Linux, outside the project.

## Commands (from Windows PowerShell, in the project folder)

```powershell
wsl --install -d Ubuntu-24.04 --no-launch
wsl -d Ubuntu-24.04 -u root -- bash /mnt/d/bugbounty/scripts/nodes/install.sh
# keep this one running in its own terminal
wsl -d Ubuntu-24.04 -u root -- bash /mnt/d/bugbounty/scripts/nodes/start.sh
# versions, peers, on-chain balances, channels
wsl -d Ubuntu-24.04 -u root -- python3 -B /mnt/d/bugbounty/scripts/nodes/status.py
```

`install.sh` checks the SHA-256 of both downloads against the digests GitHub publishes.
The config is the official testnet one with local-only ports and no public bootnodes.

## Fund the wallets

Claim test CKB at https://faucet.nervos.org for both addresses in
`~/.fidela/<node>/key-info.txt`. The fund node needs its own CKB too: it adds 100 CKB
when it accepts the channel.

## Open the channel

```powershell
wsl -d Ubuntu-24.04 -u root -- python3 -B /mnt/d/bugbounty/scripts/nodes/open_channel.py 1000
```

One direct, private channel, funded from the reporter side. This is a simplification and
is disclosed to users. 100 CKB on each side is reserved while the channel is open (99 + 1 shutdown fee): funding
1000 CKB leaves 900 spendable.

## Hold timing (read from the v0.10.1 source, to be proven in Phase 1)

- `final_expiry_delta`: milliseconds, 16 hours to 14 days. `expiry`: seconds.
- Once an invoice is `Received`, its `expiry` no longer releases the payment.
- Source reading says the fund node removes a held payment about 161 minutes (160 + one check interval)
  before the payment's own limit, but a live test did not confirm this (see docs/limits.md).
- The invoice may still read `Received` after that release, so the reporter node's
  payment status must be checked too.
- If the fund node is offline at that moment, the reporter node force-closes the channel.

## Payment proof (Phase 1)

```powershell
npm install
npm run prove                        # six scenarios, about 5 minutes; rewrites docs/evidence.md
npx tsx scripts/long-hold.ts check   # state of the 16-hour early-release test
```

Behaviour seen on testnet that the backend has to handle:

- After both nodes restart they do **not** reconnect by themselves, even with `save: true`.
  The channel still reads `ChannelReady`, so check `list_peers` and call `connect_peer`.
- `local_balance` still includes held money. Spendable is `local_balance - offered_tlc_balance`.
- After a refund, `pending_tlcs` keeps a finished entry (`RemoveAckConfirmed`) until the next
  payment. Use the held amount and the invoice and payment statuses instead.

## Run the app (Phase 2)

With both nodes running, in two terminals:

```powershell
npm run build; npm start     # web app and API on http://127.0.0.1:3000
npm run worker               # run exactly one: deadlines and node calls
```

```powershell
npm test                     # 18 tests, stand-in nodes, no testnet needed
npm run api-check             # all three endings on testnet (about 4 minutes), writes docs/evidence-api.md
npm run create-programme -- "Name"   # a real 48-hour programme
```

## Screens (Phase 3)

Open http://127.0.0.1:3000 with the app and worker running, then "Get started".

```powershell
npx playwright install chromium   # once
npm run test:e2e                  # all three endings, phone and desktop, about 4 minutes, writes screenshots to test-results/screens
npm run check:offline             # freezes the fund node briefly and checks the screens stay honest
```
