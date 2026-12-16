import { OPEN_STATES, type Programme } from "./bonds";
import { config } from "./config";
import type { Db } from "./db";
import { ApiError } from "./errors";
import { newToken, sha256 } from "./secrets";

export function createProgramme(db: Db, input: { name: string; demo: boolean; bondAmount?: number }, now = Date.now()) {
  const bondAmount = input.bondAmount ?? config.defaultBond;
  if (bondAmount <= 0 || bondAmount > config.maxBond) throw new ApiError(400, "Bond amount is out of range.");
  const adminToken = newToken();
  const slug = `${input.demo ? "demo" : "p"}-${newToken().slice(0, 10)}`;
  const windowSeconds = input.demo ? config.demoWindowSeconds : config.appWindowSeconds;
  db.prepare(
    `INSERT INTO programmes (slug, name, admin_token_hash, bond_amount, window_seconds, is_demo, created_at)
     VALUES (?,?,?,?,?,?,?)`,
  ).run(slug, input.name, sha256(adminToken), bondAmount, windowSeconds, +input.demo, now);
  return { slug, adminToken, bondAmount, windowSeconds };
}

export const programmeByAdminToken = (db: Db, token: string) =>
  db.prepare("SELECT * FROM programmes WHERE admin_token_hash = ?").get(sha256(token)) as Programme | undefined;

export const programmeBySlug = (db: Db, slug: string) =>
  db.prepare("SELECT * FROM programmes WHERE slug = ?").get(slug) as Programme | undefined;

export const unusedHashes = (db: Db, programmeId: number) =>
  (db.prepare("SELECT COUNT(*) n FROM hashes WHERE programme_id = ? AND used_at IS NULL").get(programmeId) as { n: number }).n;

/** The browser sends only hashes. A hash that was ever used is refused. */
export function addHashes(db: Db, programmeId: number, hashes: string[]) {
  return db.transaction(() => {
    if (unusedHashes(db, programmeId) + hashes.length > config.hashesPerBatch * 2) {
      throw new ApiError(409, "This programme already has enough unused secrets.");
    }
    const insert = db.prepare("INSERT OR IGNORE INTO hashes (programme_id, payment_hash) VALUES (?,?)");
    let added = 0;
    for (const hash of hashes) added += insert.run(programmeId, hash).changes;
    return added;
  })();
}

export function pendingBonds(db: Db, programmeId: number) {
  const states = OPEN_STATES.filter((s) => s !== "CREATED" && s !== "LOCKING");
  return db
    .prepare(
      `SELECT id, payment_hash AS paymentHash, amount, state, deadline_at AS deadlineAt FROM bonds
       WHERE programme_id = ? AND state IN (${states.map(() => "?").join(",")}) ORDER BY deadline_at`,
    )
    .all(programmeId, ...states);
}

export const resolvedBonds = (db: Db, programmeId: number) =>
  db
    .prepare(
      `SELECT id, state, refund_reason AS refundReason FROM bonds
       WHERE programme_id = ? AND state IN ('REFUNDED','FORFEITED') ORDER BY resolved_at DESC LIMIT 20`,
    )
    .all(programmeId);

const MIN_RESOLVED = 5;

export function stats(db: Db, programmeId: number) {
  const rows = db.prepare("SELECT state, COUNT(*) n FROM bonds WHERE programme_id = ? GROUP BY state").all(programmeId) as {
    state: string;
    n: number;
  }[];
  const count = (state: string) => rows.find((r) => r.state === state)?.n ?? 0;
  const refunded = count("REFUNDED");
  const forfeited = count("FORFEITED");
  const resolved = refunded + forfeited;
  if (resolved < MIN_RESOLVED) return { enoughData: false as const, minimum: MIN_RESOLVED };
  return { enoughData: true as const, resolved, refunded, forfeited, forfeitRate: forfeited / resolved };
}
