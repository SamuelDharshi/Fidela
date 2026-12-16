import { config } from "./config";
import type { Db } from "./db";
import { ApiError } from "./errors";
import { newToken, paymentHashOf, receiptCodeFor, receiptCodeHash, sha256 } from "./secrets";

/**
 *   CREATED -> LOCKING -> HELD -> REFUNDING -> REFUNDED
 *   HELD -> FORFEITING -> FORFEITED
 *   LOCKING -> FAILED
 *   FORFEITING -> REFUNDING   only if the node gave the money back before we could settle
 */
export type State =
  | "CREATED" | "LOCKING" | "HELD" | "REFUNDING" | "REFUNDED" | "FORFEITING" | "FORFEITED" | "FAILED";
export type RefundReason = "GOOD_FAITH" | "TIMEOUT" | "NODE_EXPIRED";
export const JUNK_CATEGORIES = ["made_up_bug", "copied_report", "no_evidence", "spam"] as const;
export type JunkCategory = (typeof JUNK_CATEGORIES)[number];

export const OPEN_STATES: State[] = ["CREATED", "LOCKING", "HELD", "REFUNDING", "FORFEITING"];
const OPEN_SQL = OPEN_STATES.map((s) => `'${s}'`).join(",");

export interface Bond {
  id: number;
  programme_id: number;
  payment_hash: string;
  amount: number;
  state: State;
  refund_reason: RefundReason | null;
  junk_category: JunkCategory | null;
  revealed_secret: string | null;
  deadline_at: number | null;
  created_at: number;
  resolved_at: number | null;
}

export interface Programme {
  id: number;
  slug: string;
  name: string;
  bond_amount: number;
  window_seconds: number;
  is_demo: number;
}

export interface Health {
  checked_at: number;
  reporter_ok: number;
  fund_ok: number;
  connected: number;
  spendable: number;
}

export function getHealth(db: Db, now = Date.now()) {
  const row = db.prepare("SELECT * FROM health WHERE id = 1").get() as Health | undefined;
  const fresh = row !== undefined && now - row.checked_at < config.healthStaleMs;
  const online = fresh && row.reporter_ok === 1 && row.fund_ok === 1 && row.connected === 1;
  return { online, spendable: row?.spendable ?? 0 };
}

export const getBond = (db: Db, id: number) => db.prepare("SELECT * FROM bonds WHERE id = ?").get(id) as Bond | undefined;

/**
 * The only way a bond changes state. The WHERE clause makes it safe: if someone else
 * moved the bond first, this changes nothing and returns false.
 */
export function transition(
  db: Db,
  id: number,
  from: State,
  to: State,
  options: {
    nodeStatus?: string;
    set?: Partial<Pick<Bond, "refund_reason" | "junk_category" | "revealed_secret" | "deadline_at" | "resolved_at">>;
    /** Extra condition, e.g. "deadline not passed", checked in the same statement. */
    where?: { sql: string; params: unknown[] };
    now?: number;
  } = {},
): boolean {
  const now = options.now ?? Date.now();
  const set = Object.entries(options.set ?? {});
  const columns = ["state = ?", ...set.map(([column]) => `${column} = ?`)].join(", ");
  return db.transaction(() => {
    const result = db
      .prepare(`UPDATE bonds SET ${columns} WHERE id = ? AND state = ? ${options.where ? `AND ${options.where.sql}` : ""}`)
      .run(to, ...set.map(([, value]) => value), id, from, ...(options.where?.params ?? []));
    if (result.changes !== 1) return false;
    db.prepare("INSERT INTO events (bond_id, from_state, to_state, node_status, created_at) VALUES (?,?,?,?,?)")
      .run(id, from, to, options.nodeStatus ?? null, now);
    return true;
  })();
}

/** Reserves one unused hash and records the reporter's wish to lock. The worker does the rest. */
export function createBond(db: Db, slug: string, now = Date.now()) {
  return db
    .transaction(() => {
      const programme = db.prepare("SELECT * FROM programmes WHERE slug = ?").get(slug) as Programme | undefined;
      if (!programme) throw new ApiError(404, "No programme with that link.");
      const reason = whyNotAccepting(db, programme, now);
      if (reason) throw new ApiError(reason.status, reason.message);

      const hash = db
        .prepare("SELECT id, payment_hash FROM hashes WHERE programme_id = ? AND used_at IS NULL ORDER BY id LIMIT 1")
        .get(programme.id) as { id: number; payment_hash: string };
      db.prepare("UPDATE hashes SET used_at = ? WHERE id = ?").run(now, hash.id);

      const token = newToken();
      const inserted = db
        .prepare(
          `INSERT INTO bonds (programme_id, payment_hash, receipt_code_hash, reporter_token_hash, amount, state, created_at)
           VALUES (?,?,?,?,?,'CREATED',?)`,
        )
        .run(programme.id, hash.payment_hash, receiptCodeHash(receiptCodeFor(token)), sha256(token), programme.bond_amount, now);
      db.prepare("INSERT INTO events (bond_id, to_state, created_at) VALUES (?, 'CREATED', ?)")
        .run(inserted.lastInsertRowid, now);
      return { token, id: Number(inserted.lastInsertRowid) };
    })
    .immediate();
}

export function whyNotAccepting(db: Db, programme: Programme, now = Date.now()) {
  const health = getHealth(db, now);
  if (!health.online) {
    return { status: 503, message: "The payment node is offline, so bonds can't be locked right now. Try again shortly." };
  }
  const one = (sql: string, ...params: unknown[]) => (db.prepare(sql).get(...params) as { n: number }).n;
  if (one("SELECT COUNT(*) n FROM hashes WHERE programme_id = ? AND used_at IS NULL", programme.id) === 0) {
    return { status: 409, message: "This programme can't accept bonds right now." };
  }
  if (
    one(`SELECT COUNT(*) n FROM bonds WHERE programme_id = ? AND state IN (${OPEN_SQL})`, programme.id) >= config.maxActivePerProgramme ||
    one(`SELECT COUNT(*) n FROM bonds WHERE state IN (${OPEN_SQL})`) >= config.maxActiveTotal
  ) {
    return { status: 429, message: "Too many bonds are waiting for a decision. Try again after one is resolved." };
  }
  // Bonds not yet on the node are not in its balance, so subtract them here.
  const notYetHeld = one("SELECT COALESCE(SUM(amount), 0) n FROM bonds WHERE state IN ('CREATED','LOCKING')");
  if (health.spendable - notYetHeld - programme.bond_amount < config.minSpendable) {
    return { status: 503, message: "The demo wallet is running low, so new bonds are paused." };
  }
  return null;
}

type Decision = { kind: "good_faith" } | { kind: "junk"; category: JunkCategory; secret: string };

/**
 * Records a programme's decision. A decision and the timeout can never both win: both are
 * single UPDATEs on a HELD bond, one requiring the deadline not passed, the other passed.
 * Repeating the same decision is harmless.
 */
export function decide(db: Db, programmeId: number, bondId: number, decision: Decision, now = Date.now()): Bond {
  const bond = getBond(db, bondId);
  if (!bond || bond.programme_id !== programmeId) throw new ApiError(404, "No such bond.");

  const beforeDeadline = { sql: "deadline_at > ?", params: [now] };
  let moved: boolean;
  if (decision.kind === "junk") {
    if (paymentHashOf(decision.secret) !== bond.payment_hash) {
      throw new ApiError(400, "That key does not match this bond. Nothing changed.");
    }
    moved = transition(db, bondId, "HELD", "FORFEITING", {
      set: { junk_category: decision.category, revealed_secret: decision.secret },
      where: beforeDeadline,
      now,
    });
  } else {
    moved = transition(db, bondId, "HELD", "REFUNDING", { set: { refund_reason: "GOOD_FAITH" }, where: beforeDeadline, now });
  }

  const after = getBond(db, bondId)!;
  if (moved) return after;
  const sameAsBefore =
    decision.kind === "junk"
      ? after.state === "FORFEITING" || after.state === "FORFEITED"
      : after.refund_reason === "GOOD_FAITH";
  if (sameAsBefore) return after;
  if (after.state === "HELD") throw new ApiError(409, "The deadline has passed. This bond is being refunded automatically.");
  throw new ApiError(409, "This bond was already resolved another way.");
}

/** Worker: anything still held past its deadline is refunded. Works with every browser closed. */
export function expireOverdue(db: Db, now = Date.now()) {
  const due = db.prepare("SELECT id FROM bonds WHERE state = 'HELD' AND deadline_at <= ?").all(now) as { id: number }[];
  for (const { id } of due) {
    transition(db, id, "HELD", "REFUNDING", {
      set: { refund_reason: "TIMEOUT" },
      where: { sql: "deadline_at <= ?", params: [now] },
      now,
    });
  }
}

export function openBonds(db: Db) {
  return db.prepare(`SELECT * FROM bonds WHERE state IN (${OPEN_SQL}) ORDER BY id`).all() as Bond[];
}
