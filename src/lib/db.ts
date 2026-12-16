import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { config } from "./config";

export type Db = Database.Database;

/** No bug details and no emails: there is deliberately no column to put them in. */
const SCHEMA = `
CREATE TABLE IF NOT EXISTS programmes (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  admin_token_hash TEXT NOT NULL UNIQUE,
  bond_amount INTEGER NOT NULL,
  window_seconds INTEGER NOT NULL,
  is_demo INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS hashes (
  id INTEGER PRIMARY KEY,
  programme_id INTEGER NOT NULL REFERENCES programmes(id),
  payment_hash TEXT NOT NULL UNIQUE,
  used_at INTEGER
);
CREATE TABLE IF NOT EXISTS bonds (
  id INTEGER PRIMARY KEY,
  programme_id INTEGER NOT NULL REFERENCES programmes(id),
  payment_hash TEXT NOT NULL UNIQUE,
  receipt_code_hash TEXT NOT NULL UNIQUE,
  reporter_token_hash TEXT NOT NULL UNIQUE,
  amount INTEGER NOT NULL,
  state TEXT NOT NULL,
  refund_reason TEXT,
  junk_category TEXT,
  -- Only filled when the programme reveals it to forfeit, so a restarted worker can still settle.
  revealed_secret TEXT,
  deadline_at INTEGER,
  created_at INTEGER NOT NULL,
  resolved_at INTEGER
);
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY,
  bond_id INTEGER NOT NULL REFERENCES bonds(id),
  from_state TEXT,
  to_state TEXT NOT NULL,
  node_status TEXT,
  created_at INTEGER NOT NULL
);
-- Only one worker may move money at a time.
CREATE TABLE IF NOT EXISTS worker_lease (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  owner TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS health (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  checked_at INTEGER NOT NULL,
  reporter_ok INTEGER NOT NULL,
  fund_ok INTEGER NOT NULL,
  connected INTEGER NOT NULL,
  spendable INTEGER NOT NULL
);
`;

let db: Db | undefined;

export function getDb(): Db {
  if (!db) {
    const path = config.dbPath();
    if (path !== ":memory:") mkdirSync(dirname(path), { recursive: true });
    db = new Database(path);
    db.pragma("journal_mode = WAL");
    db.pragma("busy_timeout = 5000");
    db.pragma("foreign_keys = ON");
    db.exec(SCHEMA);
  }
  return db;
}

export function closeDb() {
  db?.close();
  db = undefined;
}
