import { randomBytes } from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { POST as demo } from "@/app/api/demo/route";
import { GET as inbox } from "@/app/api/inbox/route";
import { POST as addHashes } from "@/app/api/inbox/hashes/route";
import { POST as check } from "@/app/api/inbox/check/route";
import { POST as goodFaith } from "@/app/api/inbox/bonds/[id]/good-faith/route";
import { POST as junk } from "@/app/api/inbox/bonds/[id]/junk/route";
import { POST as lock } from "@/app/api/p/[slug]/bonds/route";
import { GET as page } from "@/app/api/p/[slug]/route";
import { GET as status } from "@/app/api/b/[token]/route";
import { GET as statsRoute } from "@/app/api/stats/[slug]/route";
import { closeDb, getDb } from "@/lib/db";
import { holdLease, releaseLease, tick } from "@/lib/engine";
import { resetRateLimits } from "@/lib/http";
import { paymentHashOf } from "@/lib/secrets";
import { FakeNetwork } from "./fake-nodes";

let net: FakeNetwork;
let now: number;

const headers = (cookie = "") => ({ host: "app.test", origin: "http://app.test", "content-type": "application/json", cookie });
const post = (payload: unknown, cookie = "") =>
  new Request("http://app.test/x", { method: "POST", headers: headers(cookie), body: JSON.stringify(payload) });
const get = (cookie = "") => new Request("http://app.test/x", { headers: headers(cookie) });
const params = <T>(value: T) => ({ params: Promise.resolve(value) });

/** One worker pass. The clock is real time plus whatever a test jumped forward. */
const work = () => tick(getDb(), net.nodes, () => {}, Date.now() + now);
const settle = async () => {
  for (let i = 0; i < 5; i++) await work();
};

beforeEach(() => {
  closeDb();
  resetRateLimits();
  net = new FakeNetwork();
  now = 0;
});

async function newProgramme() {
  const response = await demo(post({}));
  const { slug } = await response.json();
  const cookie = response.headers.get("set-cookie")!.split(";")[0]!;
  const secrets = Array.from({ length: 20 }, () => `0x${randomBytes(32).toString("hex")}`);
  await addHashes(post({ hashes: secrets.map(paymentHashOf) }, cookie));
  const secretFor = (hash: string) => secrets.find((s) => paymentHashOf(s) === hash)!;
  return { slug, cookie, secretFor };
}

const view = async (token: string) => (await status(get(), params({ token }))).json();

async function heldBond(slug: string) {
  await work(); // heartbeat: the app refuses locks until the worker has seen both nodes
  const { token } = await (await lock(post({}), params({ slug }))).json();
  await settle();
  const bond = await view(token);
  expect(bond.state).toBe("HELD");
  const row = getDb().prepare("SELECT id FROM bonds WHERE payment_hash = ?").get(bond.paymentHash) as { id: number };
  return { token, id: String(row.id), ...bond };
}

const events = (id: string) =>
  (getDb().prepare("SELECT to_state FROM events WHERE bond_id = ? ORDER BY id").all(id) as { to_state: string }[]).map(
    (e) => e.to_state,
  );

describe("the three endings", () => {
  it("good faith refunds, and the receipt code finds the bond", async () => {
    const p = await newProgramme();
    const bond = await heldBond(p.slug);
    const found = await check(post({ code: bond.receiptCode }, p.cookie));
    expect((await found.json()).bond.id).toBe(Number(bond.id));
    await goodFaith(post({}, p.cookie), params({ id: bond.id }));
    await settle();
    expect(await view(bond.token)).toMatchObject({ state: "REFUNDED", refundReason: "GOOD_FAITH" });
    expect(net.invoices.get(bond.paymentHash)).toBe("Cancelled");
  });

  it("junk with the right secret forfeits", async () => {
    const p = await newProgramme();
    const bond = await heldBond(p.slug);
    await junk(post({ category: "spam", secret: p.secretFor(bond.paymentHash) }, p.cookie), params({ id: bond.id }));
    await settle();
    expect(await view(bond.token)).toMatchObject({ state: "FORFEITED", junkCategory: "spam" });
  });

  it("no reply refunds after the deadline with no request from anyone", async () => {
    const p = await newProgramme();
    const bond = await heldBond(p.slug);
    now = 3 * 60_000 + 1000;
    await settle();
    expect(await view(bond.token)).toMatchObject({ state: "REFUNDED", refundReason: "TIMEOUT" });
  });
});

describe("safety", () => {
  it("double clicks are harmless", async () => {
    const p = await newProgramme();
    const bond = await heldBond(p.slug);
    const click = () => goodFaith(post({}, p.cookie), params({ id: bond.id }));
    const both = await Promise.all([click(), click()]);
    await settle();
    expect(both.map((r) => r.status)).toEqual([202, 202]);
    expect((await click()).status).toBe(202);
    expect(events(bond.id)).toEqual(["CREATED", "LOCKING", "HELD", "REFUNDING", "REFUNDED"]);
  });

  it("an opposite decision cannot override the first", async () => {
    const p = await newProgramme();
    const bond = await heldBond(p.slug);
    await goodFaith(post({}, p.cookie), params({ id: bond.id }));
    const second = await junk(
      post({ category: "spam", secret: p.secretFor(bond.paymentHash) }, p.cookie),
      params({ id: bond.id }),
    );
    expect(second.status).toBe(409);
    await settle();
    expect((await view(bond.token)).state).toBe("REFUNDED");
  });

  it("junk after the deadline is rejected and the timeout wins", async () => {
    const p = await newProgramme();
    const bond = await heldBond(p.slug);
    getDb().prepare("UPDATE bonds SET deadline_at = ? WHERE id = ?").run(Date.now() - 1, bond.id);
    const late = await junk(post({ category: "spam", secret: p.secretFor(bond.paymentHash) }, p.cookie), params({ id: bond.id }));
    expect(late.status).toBe(409);
    await settle();
    expect(await view(bond.token)).toMatchObject({ state: "REFUNDED", refundReason: "TIMEOUT" });
    expect(net.invoices.get(bond.paymentHash)).toBe("Cancelled");
  });

  it("a decision made in time is not undone by the timer", async () => {
    const p = await newProgramme();
    const bond = await heldBond(p.slug);
    await junk(post({ category: "spam", secret: p.secretFor(bond.paymentHash) }, p.cookie), params({ id: bond.id }));
    now = 10 * 60_000;
    await settle();
    expect((await view(bond.token)).state).toBe("FORFEITED");
  });

  it("a wrong secret changes nothing", async () => {
    const p = await newProgramme();
    const bond = await heldBond(p.slug);
    const wrong = `0x${randomBytes(32).toString("hex")}`;
    const response = await junk(post({ category: "spam", secret: wrong }, p.cookie), params({ id: bond.id }));
    expect(response.status).toBe(400);
    await settle();
    expect((await view(bond.token)).state).toBe("HELD");
    const row = getDb().prepare("SELECT revealed_secret s FROM bonds WHERE id = ?").get(bond.id) as { s: string | null };
    expect(row.s).toBeNull();
  });

  it("another programme cannot see or decide the bond", async () => {
    const p = await newProgramme();
    const other = await newProgramme();
    const bond = await heldBond(p.slug);
    expect((await goodFaith(post({}, other.cookie), params({ id: bond.id }))).status).toBe(404);
    expect((await check(post({ code: bond.receiptCode }, other.cookie))).status).toBe(404);
    expect((await inbox(get())).status).toBe(401);
  });

  it("requests from another site are blocked", async () => {
    const forged = new Request("http://app.test/x", {
      method: "POST",
      headers: { ...headers(), origin: "http://evil.test" },
      body: "{}",
    });
    expect((await demo(forged)).status).toBe(403);
  });
});

describe("one worker", () => {
  it("a second worker stands by until the first stops or goes silent", () => {
    const db = getDb();
    expect(holdLease(db, "a", 0)).toBe(true);
    expect(holdLease(db, "b", 1000)).toBe(false);
    expect(holdLease(db, "a", 2000)).toBe(true);
    expect(holdLease(db, "b", 200_000)).toBe(true);
    releaseLease(db, "b");
    expect(holdLease(db, "a", 200_001)).toBe(true);
  });
});

describe("node trouble", () => {
  it("offline: no new locks, and nothing is claimed to have happened", async () => {
    const p = await newProgramme();
    const bond = await heldBond(p.slug);
    net.down.fund = true;
    await goodFaith(post({}, p.cookie), params({ id: bond.id }));
    await settle();
    expect(await view(bond.token)).toMatchObject({ state: "REFUNDING", nodesOnline: false });
    expect((await lock(post({}), params({ slug: p.slug }))).status).toBe(503);
    expect((await (await page(get(), params({ slug: p.slug }))).json()).unavailable).toMatch(/offline/);
    net.down.fund = false;
    await settle();
    expect((await view(bond.token)).state).toBe("REFUNDED");
  });

  it("a lost send_payment reply is checked, not retried", async () => {
    const p = await newProgramme();
    net.loseSendReply = true;
    await heldBond(p.slug);
    expect(net.sends).toBe(1);
  });

  it("restart: a new worker finishes what the database says is unfinished", async () => {
    const p = await newProgramme();
    const bond = await heldBond(p.slug);
    await junk(post({ category: "spam", secret: p.secretFor(bond.paymentHash) }, p.cookie), params({ id: bond.id }));
    // The node settled, then the process died before writing FORFEITED.
    await net.nodes.fund.settleInvoice(bond.paymentHash, p.secretFor(bond.paymentHash));
    net.connected = false; // nodes restarted too
    await settle();
    expect(net.connected).toBe(true);
    expect((await view(bond.token)).state).toBe("FORFEITED");
  });

  it("if the node releases a held bond itself, we say refunded", async () => {
    const p = await newProgramme();
    const bond = await heldBond(p.slug);
    net.nodeReleases(bond.paymentHash);
    await settle();
    expect(await view(bond.token)).toMatchObject({ state: "REFUNDED", refundReason: "NODE_EXPIRED" });
  });

  it("released before settle: never reported as forfeited", async () => {
    const p = await newProgramme();
    const bond = await heldBond(p.slug);
    await junk(post({ category: "spam", secret: p.secretFor(bond.paymentHash) }, p.cookie), params({ id: bond.id }));
    net.nodeReleases(bond.paymentHash);
    await settle();
    expect(await view(bond.token)).toMatchObject({ state: "REFUNDED", refundReason: "NODE_EXPIRED" });
  });

  it("a lock that never completes fails, with no receipt", async () => {
    const p = await newProgramme();
    await work();
    const { token } = await (await lock(post({}), params({ slug: p.slug }))).json();
    net.down.reporter = true;
    now = 2 * 60_000;
    await settle();
    expect((await view(token)).state).toBe("CREATED");
    net.down.reporter = false;
    await settle();
    expect(await view(token)).toMatchObject({ state: "FAILED", receiptCode: null });
    expect(net.sends).toBe(0);
  });
});

describe("limits and stats", () => {
  it("caps active bonds per programme and protects the wallet", async () => {
    const p = await newProgramme();
    for (let i = 0; i < 5; i++) await heldBond(p.slug);
    expect((await lock(post({}), params({ slug: p.slug }))).status).toBe(429);
    net.spendable = 52n * 100_000_000n;
    const other = await newProgramme();
    await work();
    expect((await lock(post({}), params({ slug: other.slug }))).status).toBe(503);
  });

  it("shows a forfeit rate only after 5 resolved bonds", async () => {
    const p = await newProgramme();
    const read = async () => (await statsRoute(get(), params({ slug: p.slug }))).json();
    for (let i = 0; i < 5; i++) {
      expect((await read()).enoughData).toBe(false);
      const bond = await heldBond(p.slug);
      if (i === 0) {
        await junk(post({ category: "spam", secret: p.secretFor(bond.paymentHash) }, p.cookie), params({ id: bond.id }));
      } else await goodFaith(post({}, p.cookie), params({ id: bond.id }));
      await settle();
    }
    expect(await read()).toMatchObject({ enoughData: true, resolved: 5, forfeited: 1, forfeitRate: 0.2 });
  });
});
