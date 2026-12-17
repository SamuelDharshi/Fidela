import { getHealth } from "@/lib/bonds";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

/**
 * Read-only numbers for anyone checking that Fidela is really running.
 * Only counts, amounts and short hashes. No tokens, receipt codes, secrets or report details.
 */
export function GET() {
  const db = getDb();
  const now = Date.now();
  const one = (sql: string) => db.prepare(sql).get() as Record<string, number>;
  const health = db.prepare("SELECT * FROM health WHERE id = 1").get() as
    | { checked_at: number; reporter_ok: number; fund_ok: number; connected: number; spendable: number }
    | undefined;
  const byState = db.prepare("SELECT state, COUNT(*) n, COALESCE(SUM(amount),0) amount FROM bonds GROUP BY state").all() as {
    state: string;
    n: number;
    amount: number;
  }[];
  const lease = db.prepare("SELECT expires_at FROM worker_lease WHERE id = 1").get() as { expires_at: number } | undefined;
  const recent = db
    .prepare(
      `SELECT b.id, b.state, b.amount, b.created_at, b.resolved_at, b.payment_hash, p.is_demo
       FROM bonds b JOIN programmes p ON p.id = b.programme_id ORDER BY b.id DESC LIMIT 10`,
    )
    .all() as { id: number; state: string; amount: number; created_at: number; resolved_at: number | null; payment_hash: string }[];
  const events = db
    .prepare(
      `SELECT e.id, e.bond_id, e.from_state, e.to_state, e.node_status, e.created_at
       FROM events e ORDER BY e.id DESC LIMIT 14`,
    )
    .all() as { id: number; bond_id: number; from_state: string | null; to_state: string; node_status: string | null; created_at: number }[];
  return Response.json({
    now,
    online: getHealth(db, now).online,
    health: health && {
      checkedAt: health.checked_at,
      reporter: health.reporter_ok === 1,
      fund: health.fund_ok === 1,
      connected: health.connected === 1,
      spendable: health.spendable,
    },
    workerActive: lease !== undefined && lease.expires_at > now,
    programmes: one("SELECT COUNT(*) n FROM programmes").n,
    bonds: one("SELECT COUNT(*) n FROM bonds").n,
    byState,
    recent: recent.map((b) => ({ ...b, payment_hash: `${b.payment_hash.slice(0, 10)}…${b.payment_hash.slice(-6)}`, is_demo: undefined })),
    events,
  });
}
