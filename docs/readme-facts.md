# Facts for your README and submission

All checked against this repository on 17 December 2026.

**What it is:** Fidela lets a bug bounty programme ask first-time reporters for a small refundable bond.
Good-faith reports get it back, even if the bug is invalid. Junk reports lose it to a separate fund.
No reply in 48 hours refunds automatically.

**Why Fiber:** a hold invoice locks a payment without completing it. The receiving node can then
settle it (forfeit) or cancel it (refund). Locking and refunding are cheap and need no card, no
merchant account per programme and no chargeback process.

**Stack:** TypeScript (strict), Next.js 16, Tailwind 4, SQLite (`better-sqlite3`), Zod, Vitest,
Playwright. Two `fnn` v0.10.1 nodes on CKB testnet. Docker Compose with Caddy for HTTPS.

**Numbers you can quote**
- 3 of 3 endings work on testnet, from a script (`docs/evidence.md`) and through the API
  (`docs/evidence-api.md`), and from a browser at phone and desktop widths.
- 19 backend tests (double clicks, decision against timeout, wrong secret, node offline, lost reply,
  restart recovery, node release, one worker at a time).
- Default bond 5 test CKB. Node limits 52 hours (187,200 s invoice expiry, 187,200,000 ms final delta);
  app window 48 hours; quick window 3 minutes.
- Automated accessibility scan: no WCAG 2.1 A/AA violations on the screens it scanned.

**Findings worth telling judges (you will be asked why they matter)**
- An invoice's expiry does not release a held bond. Only the payment's own time limit does.
- The nodes do not reconnect after a restart, so the worker reconnects them.
- Held money stays inside `local_balance`.

**Architecture in one line:** the web app only records intent; one worker, the only thing with node
access, moves money by reading node state first. See `docs/architecture.md`.

**Not claimed:** anything under "Not yet proven" in `docs/limits.md`. The live test of the
161-minute early release did NOT show a release: at 16.8 hours into a 16-hour limit the bond was
still held (invoice Received, payment Inflight, channel open, 5 CKB held). Do not say the node
releases held bonds by itself.

**Submission checklist (yours to do)**
- [ ] Project details on CKBoost, in your own words
- [ ] Project submission: live link, `docs/judge-steps.md`, video
- [ ] List what is real and simplified: `docs/limits.md`
- [ ] Give judges access to the code (the repository is local and not pushed)
- [ ] Check the name Fidela is free to use
- [ ] Add at least one real quote or the refusals from reporters you asked
