/**
 * Phase 1 payment proof against the two real testnet nodes. Nothing here is simulated:
 * every status and balance printed is read back from a node.
 * Writes the same output to docs/evidence.md.  Run: npm run prove
 */
import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { FiberNode, NodeUnavailable, RpcError, type InvoiceStatus, type PaymentStatus } from "../src/lib/fiber/rpc.ts";

const reporter = new FiberNode(process.env.REPORTER_RPC ?? "http://127.0.0.1:8227");
const fund = new FiberNode(process.env.FUND_RPC ?? "http://127.0.0.1:8237");

const FUND_P2P = process.env.FUND_P2P ?? "/ip4/127.0.0.1/tcp/8238";
const BOND = 5n * 100_000_000n; // 5 CKB in shannons
const LIMIT_SECONDS = 52 * 60 * 60; // invoice expiry: 187200 s
const LIMIT_MS = LIMIT_SECONDS * 1000; // final_expiry_delta: 187200000 ms

const lines: string[] = [];
function log(text = "") {
  console.log(text);
  lines.push(text);
}

function check(condition: boolean, what: string) {
  if (!condition) throw new Error(`CHECK FAILED: ${what}`);
  log(`  ok: ${what}`);
}

const ckb = (hexShannons: string) => (Number(BigInt(hexShannons)) / 1e8).toFixed(2);

/** The single Fidela channel, seen from the reporter side. */
async function channel() {
  const [ch, ...rest] = await reporter.listChannels();
  if (!ch || rest.length) throw new Error("expected exactly one channel");
  return ch;
}

async function balances(label: string) {
  const ch = await channel();
  log(
    `  [${label}] channel ${ch.state.state_name} | reporter ${ckb(ch.local_balance)} CKB | ` +
      `fund ${ckb(ch.remote_balance)} CKB | held ${ckb(ch.offered_tlc_balance)} CKB`,
  );
  return ch;
}

async function waitFor<T>(what: string, read: () => Promise<T>, done: (value: T) => boolean, seconds = 60) {
  let last: T | undefined;
  for (let i = 0; i < seconds * 2; i++) {
    try {
      last = await read();
      if (done(last)) return last;
    } catch (error) {
      if (!(error instanceof NodeUnavailable)) throw error;
    }
    await sleep(500);
  }
  throw new Error(`timed out waiting for ${what}; last seen ${JSON.stringify(last)}`);
}

const waitInvoice = (hash: string, status: InvoiceStatus) =>
  waitFor(`invoice ${status}`, () => fund.getInvoice(hash), (i) => i.status === status);
const waitPayment = (hash: string, status: PaymentStatus) =>
  waitFor(`payment ${status}`, () => reporter.getPayment(hash), (p) => p.status === status);
// Not pending_tlcs: fnn keeps a finished entry (RemoveAckConfirmed) there until the next payment.
const waitSettledChannel = (before: { offered_tlc_balance: string }) =>
  waitFor("this bond to leave the held amount", channel, (c) => c.offered_tlc_balance === before.offered_tlc_balance);

async function statuses(hash: string) {
  const [i, p] = await Promise.all([fund.getInvoice(hash), reporter.getPayment(hash)]);
  log(`  fund get_invoice: ${i.status} | reporter get_payment: ${p.status}${p.failed_error ? ` (${p.failed_error})` : ""}`);
  return { invoice: i.status, payment: p.status };
}

/** Programme makes the secret; the fund node only ever gets its SHA-256 hash until forfeit. */
async function lock(expirySeconds = LIMIT_SECONDS) {
  const secret = randomBytes(32);
  const hash = `0x${createHash("sha256").update(secret).digest("hex")}`;
  log(`  payment hash: ${hash}`);
  const before = await balances("before");
  const invoice = await fund.newHoldInvoice({
    paymentHash: hash,
    amountShannons: BOND,
    expirySeconds,
    finalExpiryMs: LIMIT_MS,
  });
  await reporter.sendPayment(invoice.invoice_address);
  await waitInvoice(hash, "Received");
  const held = await balances("held");
  const state = await statuses(hash);
  check(state.invoice === "Received" && state.payment === "Inflight", "bond is held, not spent");
  // fnn keeps held money inside local_balance and reports it separately.
  check(BigInt(held.offered_tlc_balance) === BigInt(before.offered_tlc_balance) + BOND, "5 CKB more is shown as held");
  check(held.local_balance === before.local_balance, "reporter still owns it");
  check(held.remote_balance === before.remote_balance, "fund side has not received it");
  return { hash, secret: `0x${secret.toString("hex")}`, before };
}

type Lock = Awaited<ReturnType<typeof lock>>;

async function refund({ hash, before }: Lock) {
  await fund.cancelInvoice(hash);
  await waitInvoice(hash, "Cancelled");
  await waitPayment(hash, "Failed");
  await waitSettledChannel(before);
  await statuses(hash);
  const after = await balances("after");
  check(after.local_balance === before.local_balance, "reporter has the full bond back");
  check(after.remote_balance === before.remote_balance, "fund got nothing");
}

async function forfeit({ hash, secret, before }: Lock) {
  await fund.settleInvoice(hash, secret);
  await waitInvoice(hash, "Paid");
  await waitPayment(hash, "Success");
  await waitSettledChannel(before);
  await statuses(hash);
  const after = await balances("after");
  check(BigInt(after.remote_balance) === BigInt(before.remote_balance) + BOND, "fund received the bond");
  check(BigInt(after.local_balance) === BigInt(before.local_balance) - BOND, "reporter lost the bond");
}

function nodePids(): string {
  return execFileSync("wsl", ["-d", "Ubuntu-24.04", "-u", "root", "--", "pgrep", "-x", "fnn"])
    .toString()
    .trim()
    .split("\n")
    .join(", ");
}

async function restartNodes() {
  const old = nodePids();
  log(`  fnn process ids before: ${old}`);
  execFileSync("wsl", ["-d", "Ubuntu-24.04", "-u", "root", "--", "pkill", "-x", "fnn"]);
  await sleep(1000);
  const down = await Promise.allSettled([reporter.info(), fund.info()]);
  check(down.every((r) => r.status === "rejected"), "both nodes are down");
  // start.sh brings them back.
  await waitFor("both nodes to answer", () => Promise.all([reporter.info(), fund.info()]), () => true, 90);
  log(`  fnn process ids after: ${nodePids()}`);
  await waitFor("channel ready again", channel, (c) => c.state.state_name === "ChannelReady", 180);
  // A channel can read ChannelReady while the nodes are not connected, so check peers too.
  try {
    await waitFor("peers", () => reporter.listPeers(), (p) => p.length === 1, 60);
    log("  nodes reconnected on their own; channel is ChannelReady");
  } catch {
    log("  nodes did NOT reconnect within 60 s; calling connect_peer");
    await reporter.connectPeer(FUND_P2P);
    await waitFor("peers", () => reporter.listPeers(), (p) => p.length === 1, 30);
    log("  reconnected after connect_peer");
  }
}

const scenarios: Record<string, () => Promise<void>> = {
  "a) lock, then refund": async () => {
    await refund(await lock());
  },
  "b) lock, then forfeit with the correct secret": async () => {
    await forfeit(await lock());
  },
  "c) forfeit with a wrong secret must fail": async () => {
    const bond = await lock();
    const wrong = `0x${randomBytes(32).toString("hex")}`;
    try {
      await fund.settleInvoice(bond.hash, wrong);
      throw new Error("CHECK FAILED: the node accepted a wrong secret");
    } catch (error) {
      if (!(error instanceof RpcError)) throw error;
      log(`  node refused: ${error.message}`);
    }
    await sleep(3000);
    const state = await statuses(bond.hash);
    check(state.invoice === "Received" && state.payment === "Inflight", "bond is still held");
    log("  cleanup: refund");
    await refund(bond);
  },
  "d) lock, then automatic refund by a timer": async () => {
    const bond = await lock();
    log("  timer: 30 s (shortened for this proof; the app window is 48 h)");
    await sleep(30_000);
    log("  timer fired, cancelling");
    await refund(bond);
  },
  "e) lock, restart both nodes, then refund": async () => {
    const bond = await lock();
    await restartNodes();
    const state = await statuses(bond.hash);
    check(state.invoice === "Received" && state.payment === "Inflight", "bond is still held after restart");
    await refund(bond);
  },
  "f) extra: invoice expiry does not release a held bond": async () => {
    const bond = await lock(30);
    log("  invoice expiry was 30 s; waiting 100 s");
    await sleep(100_000);
    const state = await statuses(bond.hash);
    check(state.invoice === "Received" && state.payment === "Inflight", "still held 70 s after invoice expiry");
    await refund(bond);
  },
};

async function main() {
  const only = process.argv[2];
  const [r, f] = await Promise.all([reporter.info(), fund.info()]);
  log(`Run: ${new Date().toISOString()}`);
  log(`reporter node fnn ${r.version} ${r.pubkey}`);
  log(`fund node     fnn ${f.version} ${f.pubkey}`);
  log(`channel       ${(await channel()).channel_id}`);
  log(`limits        invoice expiry ${LIMIT_SECONDS} s, final_expiry_delta ${LIMIT_MS} ms`);

  const results: string[] = [];
  for (const [name, run] of Object.entries(scenarios)) {
    if (only && !name.startsWith(only)) continue;
    log(`\n=== ${name} ===`);
    try {
      await run();
      results.push(`PASS  ${name}`);
    } catch (error) {
      log(`  ${error instanceof Error ? error.message : String(error)}`);
      results.push(`FAIL  ${name}`);
    }
  }
  log("\n=== summary ===");
  results.forEach((line) => log(line));

  if (!only) {
    writeFileSync(
      "docs/evidence.md",
      `# Phase 1 evidence\n\nOutput of \`npm run prove\` on CKB testnet, copied by the script itself.\n\n\`\`\`text\n${lines.join("\n")}\n\`\`\`\n`,
    );
  }
  process.exitCode = results.every((line) => line.startsWith("PASS")) ? 0 : 1;
}

await main();
