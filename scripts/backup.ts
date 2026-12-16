/**
 * Every 6 hours: a consistent copy of the app database and the (encrypted) wallet keys.
 * Node channel data is deliberately not copied: restoring an old channel state can lose funds.
 * Old copies are kept; the database is tiny.
 */
import Database from "better-sqlite3";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";

const dir = process.env.BACKUP_DIR ?? "backups";
const source = process.env.FIDELA_DB ?? "data/fidela.sqlite";

async function backup() {
  mkdirSync(`${dir}/keys`, { recursive: true });
  const name = `fidela-${new Date().toISOString().replace(/[:.]/g, "-")}.sqlite`;
  const db = new Database(source, { readonly: true });
  try {
    await db.backup(`${dir}/${name}`);
  } finally {
    db.close();
  }
  for (const node of ["reporter", "fund"]) {
    const key = `/keys/${node}/ckb/key`;
    const copy = `${dir}/keys/${node}.key`;
    if (existsSync(key) && !existsSync(copy)) copyFileSync(key, copy);
  }
  console.log(`backup written: ${name}`);
}

for (;;) {
  let wait = 6 * 60 * 60_000;
  try {
    await backup();
  } catch (error) {
    console.error(`backup failed: ${error instanceof Error ? error.message : error}`);
    wait = 60_000; // e.g. the database does not exist yet on first start
  }
  await sleep(wait);
}
