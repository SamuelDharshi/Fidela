<p align="center">
  <img src="docs/logo-readme@2x.png" alt="Fidela logo" width="96" height="96">
</p>

<h1 align="center">Fidela</h1>

<p align="center"><strong>A deposit you get back for being honest, not for being right.</strong></p>

<p align="center">
  A small, refundable bond for bug bounty reports, built on the Fiber Network on Nervos CKB.<br>
  <sub>Built on test money. It has no value.</sub>
</p>

<p align="center">
  <a href="https://irrevocable-darell-martyrly.ngrok-free.dev"><strong>Try it live</strong></a> &nbsp;·&nbsp;
  <a href="https://youtu.be/wiZfqPjkV9o"><strong>Watch the video</strong></a> &nbsp;·&nbsp;
  <a href="https://irrevocable-darell-martyrly.ngrok-free.dev/stats"><strong>Live status for judges</strong></a>
</p>

<p align="center">
  <img src="docs/screenshots/desktop-01-hero.png" alt="The Fidela landing page: black page, big heading 'Honesty pays back' over an animated green dotted texture" width="900">
</p>

---

## Contents

1. [The idea](#1-the-idea)
2. [Why Fiber](#2-why-fiber)
3. [The three endings](#3-the-three-endings)
4. [Sequence diagram](#4-sequence-diagram)
5. [How the app works, in pictures](#5-how-the-app-works-in-pictures)
6. [How to use it](#6-how-to-use-it)
7. [Screens](#7-screens)
8. [On-chain evidence, and how we use Nervos CKB and Fiber](#8-on-chain-evidence-and-how-we-use-nervos-ckb-and-fiber)
9. [What is real, what is simplified, what you must trust](#9-what-is-real-what-is-simplified-what-you-must-trust)
10. [Tech and layout](#10-tech-and-layout)
11. [Run it yourself](#11-run-it-yourself)
12. [How it was checked](#12-how-it-was-checked)

---

## 1. The idea

Bug bounty programmes get a lot of reports that are made up, copied or empty. Reporting is free, so
sending junk costs nothing, and the people reading the reports pay for it with their time.

The usual fix is a fee. A fee punishes everyone, including the honest first-time reporter who is
already nervous about sending a report to a stranger.

**Fidela asks for a deposit instead of a fee.**

* A programme asks a *first-time* reporter to lock a small bond (default **5 test CKB**).
* The bond is **locked, not spent**. Nobody can use it while it is held.
* The reporter pastes a **receipt code** into the programme's own private report. Fidela never sees the bug.
* The programme then chooses what happens to the bond:

  | Programme does | What happens to the bond |
  |---|---|
  | **Good faith** | Refunded to the reporter, **even if the bug turns out to be invalid** |
  | **Junk** | Forfeited to a **separate fund**, never to the programme. A reason is required |
  | **Nothing for 48 hours** | Refunded automatically |

The key point: **the bond is judged on honesty, not on being right.** A wrong but honest report costs
the reporter nothing. A made-up, copied or empty report costs 5 CKB. Because the forfeited money goes
to a separate fund and not to the programme, the programme has no reason to call honest reports junk
(and a public forfeit rate makes a programme that does so easy to spot).

---

## 2. Why Fiber

Fiber is a payment network on CKB. Fidela uses one feature of it: the **hold invoice**.

A normal payment completes as soon as it arrives. A hold invoice does not. The money is **locked on
the way**, and the receiver can later choose one of two things:

```
                      +--------------------------+
                      |  payment is HELD         |
                      |  (locked, not spent)     |
                      +------------+-------------+
                                   |
              +--------------------+--------------------+
              |                                         |
   receiver CANCELS the invoice              receiver SETTLES with a secret
              |                                         |
              v                                         v
   money goes BACK to the payer              money is KEPT by the receiver
        =  REFUND                                  =  FORFEIT
```

That is exactly a bond: lock it, then either give it back or keep it. Locking and refunding are cheap,
need no card, no merchant account per programme and no chargeback process.

---

## 3. The three endings

```
                           +-----------------+
                           |  Reporter locks |
                           |  a 5 CKB bond   |
                           +--------+--------+
                                    |
                                    v
                           +-----------------+
                           |  HELD           |   "Locked, not spent"
                           |  48 h countdown |
                           +--------+--------+
                                    |
          +-------------------------+--------------------------+
          |                         |                          |
          v                         v                          v
 +------------------+     +--------------------+     +--------------------+
 | Programme says   |     | Programme says     |     | Nobody answers     |
 | GOOD FAITH       |     | JUNK + a reason    |     | for 48 hours       |
 +--------+---------+     +---------+----------+     +---------+----------+
          |                         |                          |
          v                         v                          v
 +------------------+     +--------------------+     +--------------------+
 |  REFUNDED        |     |  FORFEITED         |     |  REFUNDED          |
 |  5 CKB back      |     |  5 CKB to the      |     |  5 CKB back        |
 |  (even if the    |     |  separate fund,    |     |  (automatic)       |
 |  bug is invalid) |     |  never the         |     |                    |
 |                  |     |  programme         |     |                    |
 +------------------+     +--------------------+     +--------------------+
```

---

## 4. Sequence diagram

This is the whole life of one bond. Every status the reporter or programme sees is **read from a
Fiber node**, never guessed.

```mermaid
sequenceDiagram
    autonumber
    actor R as Reporter
    participant W as Fidela web app
    participant K as Worker (only thing that talks to the nodes)
    participant N as Fiber nodes (reporter node and fund node)
    actor P as Programme

    R->>W: Click "Lock bond"
    W->>W: Record the intent (state CREATED)
    K->>N: Fund node makes a hold invoice, reporter node pays it
    N-->>K: Payment is held (invoice "Received")
    K->>W: State becomes HELD
    W-->>R: "Locked, not spent" + receipt code
    R->>P: Pastes the receipt code into the programme's own private report

    alt Programme answers "Good faith"
        P->>W: Good faith
        K->>N: Cancel the invoice
        N-->>K: Payment failed back to the payer
        K->>W: REFUNDED
        W-->>R: "Refunded"
    else Programme answers "Junk" (reason + its secret)
        P->>W: Junk (the secret is made and kept in the programme's browser)
        K->>N: Settle the invoice with the secret
        N-->>K: Invoice paid
        K->>W: FORFEITED
        W-->>R: "Forfeited, went to the separate fund"
    else Nobody answers within 48 hours
        K->>N: Cancel the invoice
        K->>W: REFUNDED (reason: timeout)
        W-->>R: "Refunded automatically"
    end
```

---

## 5. How the app works, in pictures

### 5.1 The parts

The web app never touches the payment nodes. **One worker is the only thing that does**, and it
always reads the node first and acts second.

```
   Browser (reporter)            Browser (programme)
          |                              |
          |  receipt code, status        |  decide, check a code
          v                              v
   +----------------------------------------------+
   |   Fidela web app  (Next.js)                  |
   |   - records intent only                      |
   |   - serves screens and a small API           |
   +----------------------+-----------------------+
                          |
                          v
   +----------------------------------------------+
   |   SQLite  (bonds, events, programme hashes)  |
   +----------------------+-----------------------+
                          ^
                          |  reads and writes state
   +----------------------+-----------------------+
   |   Worker  (exactly one runs, via a DB lease) |
   |   - reads the Fiber node                     |
   |   - then moves money                         |
   +----------+-----------------------+-----------+
              |                       |
              v                       v
   +--------------------+   +--------------------+
   |  Reporter node     |<->|  Fund node         |
   |  (pays the bond)   |   |  (holds, cancels,  |
   |  fnn v0.10.1       |   |   or settles)      |
   +--------------------+   +--------------------+
              \                       /
               \_____ CKB testnet ___/
```

Rules that follow from this:

* The nodes are on a **private network**. Their RPC is never exposed to the internet.
* If a node is down, the screens **say so** and show the last status the node confirmed. New bonds pause.
* Two things can never both win. A decision and a timeout race through one guarded database update.

### 5.2 One bond's states

```
   CREATED --> LOCKING --> HELD --> REFUNDING --> REFUNDED
                  |          |
                  |          +----> FORFEITING --> FORFEITED
                  |                      |
                  |                      +----> REFUNDING   (node already returned the money)
                  v
               FAILED        (the payment did not complete, nothing moved)
```

* **HELD** is the only state where the programme can decide.
* Refunds carry a reason: `GOOD_FAITH`, `TIMEOUT`, or `NODE_EXPIRED`.

### 5.3 The programme's secret (why the fund cannot take a bond alone)

```
   Programme browser                        Fidela server                 Fiber node
   -----------------                        -------------                 ----------
   make 20 random secrets
   keep them (IndexedDB)
   send ONLY the SHA-256 hashes  ------->   store the hashes
                                            (a bond uses one hash as
                                             its payment hash)

   ... bond is held ...

   click "Junk"
   send that one secret          ------->   check it matches the hash
                                            hand it to the worker  ------->  settle invoice
                                                                             (node also refuses
                                                                              a wrong secret)
```

The fund node cannot forfeit a bond without the programme's secret. A wrong secret is refused by both
the API and the node (`Hash mismatch`).

### 5.4 The screens and how you move between them

```
                          +---------------------+
                          |  Landing  ( / )     |
                          |  idea, rules        |
                          +----------+----------+
                                     |  "Get started"
                                     v
                          +---------------------+
                          |  /start             |  guide to all three endings
                          +----+-----------+----+
                               |           |
              reporter side    |           |    programme side
                               v           v
              +----------------------+   +----------------------+
              |  /p/<programme>      |   |  /inbox              |
              |  "Lock bond"         |   |  Decide | Your       |
              +----------+-----------+   |  programme (keys)    |
                         |               +----------+-----------+
                         v                          |
              +----------------------+              |  paste code, Check,
              |  /b/<receipt link>   |              |  Good faith / Junk
              |  Locked, not spent   |<-------------+
              |  Refunded / Forfeited|   (the reporter sees the result here)
              +----------------------+

   Also:  /stats/<programme>  public numbers      /how-it-works  real vs trusted      /pitch  the deck
```

---

## 6. How to use it

### 6.1 As a judge or a visitor (about 5 minutes, nothing to install)

If the link first shows an ngrok warning page, press **Visit Site**.

Live site: https://irrevocable-darell-martyrly.ngrok-free.dev  
Video walkthrough: https://youtu.be/wiZfqPjkV9o  
Live status page (node health, bonds, what the node reported): https://irrevocable-darell-martyrly.ngrok-free.dev/stats

You need no account, wallet or money. You play **both sides**: the reporter who locks a bond and the
programme that decides.

1. Open the site and click **Get started**. This makes a programme for you. Its secret keys stay in
   your browser. The next page lists the three endings to try.
2. Move between the reporter page and the **Inbox** with the links on that page and the header.
3. **Good faith**
   1. Open the reporter page and click **Lock bond**.
   2. Wait for **"Locked, not spent"** and copy the **receipt code**.
   3. Open **Inbox**, paste the code, click **Check**, then click **Good faith**.
   4. Open the bond page again (the link at the top of the reporter page flow). The bond reads **Refunded**.
4. **Junk**
   1. Lock a second bond and copy its code.
   2. In the inbox click **Junk…**, pick a reason, then **Confirm junk**.
   3. The result reads **Forfeited** and says the money went to the separate fund.
5. **No reply**
   1. Lock a third bond and do nothing.
   2. After 3 minutes it refunds by itself. This is **Judge mode** (see below): the timer is shortened so
      you can watch it. The real window is 48 hours.
6. Open **Stats**. Under **For judges** it shows a live view read from the running app and the two payment
   nodes: whether both nodes are online, the worker is running, how many bonds were locked, refunded and
   forfeited, the latest bonds with a short payment hash, and what the node itself reported at each step.
7. Open **How it works** to see what is real and what you must trust.

**What is Judge mode?** A programme made with the **Get started** button is in Judge mode. Everything is
real (real Fiber nodes, real testnet payments). The only difference is the no-reply timer: **3 minutes
instead of 48 hours**, so you can see the automatic refund without waiting two days. A notice on the
reporter page and the bond page says so. A programme made any other way uses the real 48 hours.

Things worth trying:

* Open **Technical details** on a bond page to see its payment hash.
* On the inbox, the **Your programme** tab lets you download a backup of your keys.
* Try to mark a bond as junk from a *different browser*. It can only be refunded, because that browser does not hold the key.

### 6.2 As a bug bounty programme

```
   1. Get a programme (an admin key is made for you, shown once).
   2. Share your reporter link   /p/<your-programme>   with first-time reporters.
   3. A reporter locks a bond and pastes the receipt code in your private report.
   4. Open the Inbox. Paste the code. Click Check. It says "Valid" if a bond is held.
   5. Decide:   Good faith  -> refund        Junk + reason -> forfeit
   6. Do nothing for 48 hours and it refunds on its own.
```

Keep your **key backup** (Inbox, *Your programme*, *Download key backup*). Without a key in the browser,
a bond can only be refunded, not forfeited.

### 6.3 As a reporter

```
   1. Open the programme's reporter link.
   2. Read what happens to the bond, then click "Lock bond".
   3. Copy the receipt code. Paste it into the programme's own private report,
      next to your bug details. (Never type bug details into Fidela.)
   4. Keep your bond page link private. It is how you come back.
   5. The page tells you the outcome: Refunded or Forfeited, and why.
```

---

## 7. Screens

The whole interface is black with white text and green accents. Every status pairs a word and an icon
with its colour, so colour is never the only signal.

**Landing page** (scrolls: progress bar, sections that rise in, text that lights up word by word)

<img src="docs/screenshots/desktop-02-landing-full.png" alt="The full landing page: hero, how it works, manifesto, three endings, rules calculator, in use, about" width="900">

| Your programme is ready | Reporter page | Bond locked |
|---|---|---|
| <img src="docs/screenshots/desktop-03-ready.png" alt="Programme ready: the three endings to try" width="300"> | <img src="docs/screenshots/desktop-04-reporter-page.png" alt="Reporter page: the bond amount, the rules, the test wallet and Lock bond" width="300"> | <img src="docs/screenshots/desktop-05-bond-locked.png" alt="Bond status: a steady green ring, Locked not spent, and the receipt code" width="300"> |

| Inbox: check a code | Mark as junk | Refunded |
|---|---|---|
| <img src="docs/screenshots/desktop-06-inbox.png" alt="Programme inbox table: receipt, amount, time left, status, action" width="300"> | <img src="docs/screenshots/desktop-07-junk-confirm.png" alt="Junk: pick a reason and confirm" width="300"> | <img src="docs/screenshots/desktop-08-refunded.png" alt="Bond status: the ring opens and the dots flow back" width="300"> |

| Forfeited | Public numbers | How it works |
|---|---|---|
| <img src="docs/screenshots/desktop-09-forfeited.png" alt="Bond status: the ring breaks apart in red" width="300"> | <img src="docs/screenshots/desktop-10-stats.png" alt="Stats page with the live judge view: node status, bond totals, latest bonds and what the node reported" width="300"> | <img src="docs/screenshots/desktop-11-how-it-works.png" alt="How it works: what is real and what you must trust" width="300"> |

**Pitch deck** (`/pitch`, animated slides, arrow keys to move)

| <img src="docs/screenshots/desktop-13-pitch-use-case.png" alt="Pitch slide: the use case, a first report from a stranger" width="440"> | <img src="docs/screenshots/desktop-14-pitch-fidela.png" alt="Pitch slide: Fidela, honesty pays back" width="440"> |
| --- | --- |
| <img src="docs/screenshots/desktop-12-pitch-how-it-works.png" alt="Pitch slide: lock, report, decide" width="440"> | <img src="docs/screenshots/desktop-15-pitch-architecture.png" alt="Pitch slide: one worker moves the money, with the architecture drawn as boxes and lines" width="440"> |

**On a phone**

| Home | Reporter page | Bond locked | Inbox |
|---|---|---|---|
| <img src="docs/screenshots/mobile-01-hero.png" alt="Home on a phone" width="140"> | <img src="docs/screenshots/mobile-02-reporter-page.png" alt="Reporter page on a phone" width="140"> | <img src="docs/screenshots/mobile-03-bond-locked.png" alt="Bond page on a phone" width="140"> | <img src="docs/screenshots/mobile-04-inbox.png" alt="Inbox on a phone" width="140"> |

---

## 8. On-chain evidence, and how we use Nervos CKB and Fiber

<p>
  <img src="public/brands/nervos.png" alt="Nervos" width="56" align="left">
  Fidela is built on the <strong>Fiber Network</strong> (payment channels) on <strong>Nervos CKB</strong>.
  Everything below was read from the two running nodes and from the public CKB testnet on 17 December 2026.
</p>
<br clear="left">

**Every transaction and address below is real.** Fidela deploys **no smart contract of its own**. The only on-chain
transaction is the one that opened the payment channel. Each bond is then a *hold payment inside that
channel*, so it moves off-chain, between the two nodes, and is not a separate on-chain transaction.

### 8.1 The channel, on chain

| What | Value |
|---|---|
| Network | CKB testnet (Pudge) |
| Node software | `fnn` (Fiber Network Node) v0.10.1, two nodes |
| Channel id | `0xad7c07db21187b32ecb6e28df6929f682a0186ca9e1e31d17579cbde22a3de08` |
| **Channel opening transaction** | [`0x4047c3e41802db5b75d142ea1f3151481068660c102fa3d161a17692053adad9`](https://pudge.explorer.nervos.org/transaction/0x4047c3e41802db5b75d142ea1f3151481068660c102fa3d161a17692053adad9) (output 0) |
| Status and block | committed, block **23,408,487** |
| Funding cell | 1,100 CKB (output 0 of that transaction) |
| Channel state | `ChannelReady` |
| Reporter node public key | `0334b61fccb969aabde3c8f527ed0c47398b3d02a374ff8fab5fa44fcdd56956bd` |
| Fund node public key | `023aa3a31b073f2c32db7d732b49bc0b11a15fa8d45b925144500b213f9d86736e` |
| Reporter funding address | [`ckt1qzda0cr08m85hc8jlnfp3zer7xulejywt49kt2rr0vthywaa50xwsqfy8en7scr0x64zmzx2e0fm3qtsh5cf7kq9eefrh`](https://pudge.explorer.nervos.org/address/ckt1qzda0cr08m85hc8jlnfp3zer7xulejywt49kt2rr0vthywaa50xwsqfy8en7scr0x64zmzx2e0fm3qtsh5cf7kq9eefrh) |
| Fund funding address | [`ckt1qzda0cr08m85hc8jlnfp3zer7xulejywt49kt2rr0vthywaa50xwsqg8sh3u2ahue0r4wm49dgdspvs37z5umgq44j5qy`](https://pudge.explorer.nervos.org/address/ckt1qzda0cr08m85hc8jlnfp3zer7xulejywt49kt2rr0vthywaa50xwsqg8sh3u2ahue0r4wm49dgdspvs37z5umgq44j5qy) |

### 8.2 The on-chain script that holds the channel

The funding cell is locked by Fiber's funding-lock script. It is part of the Fiber network, not ours.

```json
{
  "code_hash": "0x6c67887fe201ee0c7853f1682c0b77c0e6214044c156c7558269390a8afa6d7c",
  "hash_type": "type",
  "args": "0x9e96a98b0309139f5844925435b8ca5a6becd242"
}
```

The transaction loads its scripts through one cell dependency (a dependency group):
`0xf8de3bb47d055cdf460d93a2a6e1b05f7432f9777c8c474abf4eec1d4aee5d37`, index `0`.
Both funding addresses use CKB's standard single-key lock
(`0x9bd7e06f3ecf4be0f2fcd2188b23f1b9fcc88e5d4b65a8637b17723bbda3cce8`, type).

To check it yourself, with no tools of ours:

```bash
curl -s -H "Content-Type: application/json" https://testnet.ckbapp.dev/ \
  -d '{"id":1,"jsonrpc":"2.0","method":"get_transaction","params":["0x4047c3e41802db5b75d142ea1f3151481068660c102fa3d161a17692053adad9"]}'
```

### 8.3 The bonds themselves (payments inside the channel)

Each bond has a payment hash. It is shown under **Technical details** on the bond page. The payment
hashes of runs on testnet are listed in [docs/evidence.md](docs/evidence.md) and
[docs/evidence-api.md](docs/evidence-api.md), for example a good-faith refund
(`0x4d68b999bc7f5d506cb32ae90a34fbee1d194fca3997625b2f8511ba6e790757`), a forfeit
(`0xafad3bf516ebf36dfcfde9d5fe11c17aea7af5112cefda0a72d4394513fbcbe0`) and an automatic refund
(`0xc3f81c9a76c6693fd99ab0315a687f8f076ee5047e7530820c48cbe53a051a37`).

### 8.4 How we use the resources

| Resource | How Fidela uses it |
|---|---|
| **Nervos CKB testnet** | Holds the channel's funding transaction and cell. Faucet test CKB funds the two nodes. `get_cells_capacity` on the public testnet RPC gives the on-chain balances in `scripts/nodes/status.py`. |
| **Fiber `fnn` v0.10.1** | Two nodes: a *reporter* node that pays the bond and a *fund* node that holds, refunds or settles it. |
| **Fiber hold invoices** | The bond. The fund node is given only the payment hash, so it cannot take the money until it is told the secret. |
| **Fiber JSON-RPC** | `node_info`, `list_peers`, `list_channels`, `new_invoice`, `send_payment`, `get_payment`, `get_invoice`, `cancel_invoice`, `settle_invoice`. Only our worker calls them, over a private network. The node ports are never exposed to the internet. |

### 8.5 The code that does it

A bond is a hold invoice. The node receives the hash only (`src/lib/fiber/rpc.ts`):

```ts
newHoldInvoice(input: { paymentHash: string; amountShannons: bigint; expirySeconds: number; finalExpiryMs: number }) {
  return this.call("new_invoice", [{
    payment_hash: input.paymentHash,
    amount: hex(input.amountShannons),
    currency: "Fibt",
    hash_algorithm: "sha256",
    expiry: hex(input.expirySeconds),
    final_expiry_delta: hex(input.finalExpiryMs),
  }], z.object({ invoice_address: z.string() }));
}
```

Refunding cancels the invoice. Forfeiting settles it with the programme's secret
(`src/lib/engine.ts`, the worker reads the node first, then acts):

```ts
if (invoice?.status === "Open" || invoice?.status === "Received") await nodes.fund.cancelInvoice(hash); // refund
// ...
if (invoice?.status === "Received") await nodes.fund.settleInvoice(hash, bond.revealed_secret!);        // forfeit
```

---

## 9. What is real, what is simplified, what you must trust

**Real**

* Every lock, refund and forfeit is a payment on **CKB testnet** between two `fnn` v0.10.1 nodes.
* Every status on screen is read from those nodes. If a node is unreachable, the screens say so. **There is no silent simulation.**
* Programme secrets are made and kept in the programme's browser. The server only receives hashes.
* The 48-hour refund works with every browser closed: the worker does it.

**Simplified**

* Money is **test CKB** with no value.
* The reporter pays from a **test wallet that Fidela controls**. A real reporter would pay from their own Fiber node.
* In **Judge mode** (programmes made with Get started) the no-reply refund takes **3 minutes** instead of 48 hours so you can watch it. The node-side limits stay at 52 hours.
* One direct channel between the two nodes, not a routed network. The fund is run by us, not a charity.
* No sign-in for reporters, no email, no mainnet.

**What you have to trust**

* The programme alone decides what is junk. The public forfeit rate is the only check.
* The fund node can refund early, and could collude with a programme.
* The fund node cannot take a bond without the programme's secret.
* The worker is the single point that finishes refunds.

Full list: [docs/limits.md](docs/limits.md).

---

## 10. Tech and layout

| Part | Choice |
|---|---|
| Language | TypeScript (strict) |
| App | Next.js 16, React, Tailwind 4 |
| Data | SQLite (`better-sqlite3`), Zod for input |
| Payments | Two Fiber nodes (`fnn` v0.10.1) on CKB testnet |
| Tests | Vitest (backend), Playwright + axe (browser, accessibility) |
| Deploy | Docker Compose with Caddy for HTTPS |

```
src/app/            screens and the small API (api/ ...)
src/components/     page pieces (landing, nav, dithered art, inbox parts)
src/lib/            bond rules, database, engine, Fiber RPC client
src/worker.ts       the one process that talks to the nodes
scripts/            node setup, payment proof, API run, backups
tests/              backend tests and browser tests
docs/               architecture, limits, setup, deploy, evidence, screenshots
deploy/  compose.yaml  Dockerfile    the production stack
```

Start with [docs/architecture.md](docs/architecture.md).

---

## 11. Run it yourself

You need Node 22 and the two Fiber nodes running (see [docs/setup.md](docs/setup.md) for the node and
wallet setup; keys and passwords stay on your machine and are never committed).

```bash
npm install
npm run build
npm run start        # the web app on http://127.0.0.1:3000
npm run worker       # in a second terminal: the only thing that talks to the nodes
```

Useful commands:

```bash
npm test             # backend tests
npm run typecheck    # strict type check
npm run prove        # the payment scenarios on testnet (needs the nodes)
npm run api-check    # all three endings through the API
npm run test:e2e     # browser run of all three endings + accessibility scan
```

Production with HTTPS: [docs/deploy.md](docs/deploy.md).

---

## 12. How it was checked

All run on this repository:

* **6 of 6** payment scenarios passed on CKB testnet: refund, forfeit, wrong secret refused, timer refund, restart then refund, invoice expiry (`docs/evidence.md`).
* **19** backend tests: double clicks, decision against timeout, wrong secret, node offline, lost reply, restart recovery, one worker at a time.
* **3 of 3** endings played end to end through the API (`docs/evidence-api.md`) and in a real browser at phone and desktop width, with an accessibility scan (no WCAG 2.1 A/AA violations on the screens scanned) and a check for sideways scrolling.
* An **offline check** freezes the real fund node and confirms the screens stay honest.

