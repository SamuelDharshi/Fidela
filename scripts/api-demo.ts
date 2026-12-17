/**
 * Gate 2: all three endings through the real API, worker and testnet nodes.
 * This script plays the browsers: it makes the secrets and sends only their hashes.
 * Needs `npm start` and `npm run worker` running. Writes docs/evidence-api.md.
 */
import { createHash, randomBytes } from "node:crypto";
import { writeFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

const APP = process.env.APP_URL ?? "http://localhost:3000";
let cookie = "";
const lines: string[] = [];
const log = (text: string) => {
  console.log(text);
  lines.push(text);
};

async function api(path: string, body?: unknown) {
  const response = await fetch(`${APP}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { "content-type": "application/json", origin: APP, cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const set = response.headers.get("set-cookie");
  if (set) cookie = set.split(";")[0]!;
  const json = (await response.json()) as any;
  log(`${body === undefined ? "GET " : "POST"} ${path.replace(/\/b\/.*/, "/b/[private]")} -> ${response.status}`);
  if (!response.ok) throw new Error(json.error);
  return json;
}

async function waitState(token: string, state: string, seconds: number) {
  for (let i = 0; i < seconds; i++) {
    const response = await fetch(`${APP}/api/b/${token}`);
    const bond = (await response.json()) as any;
    if (bond.state === state) {
      log(`  state ${state}${bond.refundReason ? ` (${bond.refundReason})` : ""} | payment hash ${bond.paymentHash}`);
      return bond;
    }
    await sleep(1000);
  }
  throw new Error(`never reached ${state}`);
}

log(`Run: ${new Date().toISOString()}`);
const programme = await api("/api/demo", {});
const secrets = Array.from({ length: 20 }, () => randomBytes(32));
const hashes = secrets.map((s) => `0x${createHash("sha256").update(s).digest("hex")}`);
log(`  added ${(await api("/api/inbox/hashes", { hashes })).added} hashes`);

async function lockBond() {
  const { token } = await api(`/api/p/${programme.slug}/bonds`, {});
  const bond = await waitState(token, "HELD", 60);
  const found = (await api("/api/inbox/check", { code: bond.receiptCode })).bond;
  log(`  receipt code checked: bond ${found.id} is ${found.state}`);
  return { token, id: found.id as number, secret: `0x${secrets[hashes.indexOf(bond.paymentHash)]!.toString("hex")}` };
}

log("\n=== 1. Good faith ===");
const first = await lockBond();
await api(`/api/inbox/bonds/${first.id}/good-faith`, {});
await waitState(first.token, "REFUNDED", 60);

log("\n=== 2. Junk ===");
const second = await lockBond();
await api(`/api/inbox/bonds/${second.id}/junk`, { category: "no_evidence", secret: second.secret });
await waitState(second.token, "FORFEITED", 60);

log("\n=== 3. No reply (demo window: 3 minutes, shortened for demo) ===");
const third = await lockBond();
log("  doing nothing");
await waitState(third.token, "REFUNDED", 240);

writeFileSync(
  "docs/evidence-api.md",
  `# Phase 2 evidence\n\nOutput of \`npm run api-check\`: real web app, worker and CKB testnet nodes.\n\n\`\`\`text\n${lines.join("\n")}\n\`\`\`\n`,
);
log("\nALL THREE ENDINGS PASSED");
