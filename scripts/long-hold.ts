/**
 * Proves when the fund node releases a held bond on its own. Uses the shortest limit fnn allows
 * (16 h), so the expected release is about 13 h 19 min after locking. The computer must stay on.
 *   npx tsx scripts/long-hold.ts start    lock one bond and remember it
 *   npx tsx scripts/long-hold.ts check    print what the nodes say now
 */
import { createHash, randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { FiberNode } from "../src/lib/fiber/rpc.ts";

const reporter = new FiberNode("http://127.0.0.1:8227");
const fund = new FiberNode("http://127.0.0.1:8237");
const FILE = "data/long-hold.json";
const HOUR = 3_600_000;
const LIMIT_MS = 16 * HOUR;

async function report(hash: string) {
  const [invoice, payment, [channel]] = await Promise.all([
    fund.getInvoice(hash),
    reporter.getPayment(hash),
    reporter.listChannels(),
  ]);
  console.log(`now ${new Date().toISOString()}`);
  console.log(`payment hash ${hash}`);
  console.log(`fund get_invoice: ${invoice.status}`);
  console.log(`reporter get_payment: ${payment.status} ${payment.failed_error ?? ""}`);
  console.log(`channel ${channel?.state.state_name}, held ${Number(BigInt(channel?.offered_tlc_balance ?? "0")) / 1e8} CKB`);
}

if (process.argv[2] === "start") {
  const hash = `0x${createHash("sha256").update(randomBytes(32)).digest("hex")}`;
  const { invoice_address } = await fund.newHoldInvoice({
    paymentHash: hash,
    amountShannons: 500_000_000n,
    expirySeconds: LIMIT_MS / 1000,
    finalExpiryMs: LIMIT_MS,
  });
  await reporter.sendPayment(invoice_address);
  const lockedAt = Date.now();
  while ((await fund.getInvoice(hash)).status !== "Received") await sleep(500);
  mkdirSync("data", { recursive: true });
  writeFileSync(FILE, JSON.stringify({ hash, lockedAt }));
  await report(hash);
  console.log(`locked at ${new Date(lockedAt).toISOString()}`);
  console.log(`expected release about ${new Date(lockedAt + LIMIT_MS - 161 * 60_000).toISOString()}`);
} else {
  const saved = JSON.parse(readFileSync(FILE, "utf8")) as { hash: string; lockedAt: number };
  console.log(`locked ${((Date.now() - saved.lockedAt) / HOUR).toFixed(2)} h ago`);
  await report(saved.hash);
}
