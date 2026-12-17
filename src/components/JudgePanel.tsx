"use client";

import { usePoll } from "@/components/api";
import { StatusPill } from "@/components/ui";

type Judge = {
  now: number;
  online: boolean;
  health?: { checkedAt: number; reporter: boolean; fund: boolean; connected: boolean; spendable: number };
  workerActive: boolean;
  programmes: number;
  bonds: number;
  byState: { state: string; n: number; amount: number }[];
  recent: { id: number; state: string; amount: number; created_at: number; resolved_at: number | null; payment_hash: string }[];
  events: { id: number; bond_id: number; from_state: string | null; to_state: string; node_status: string | null; created_at: number }[];
};

const CKB = 100_000_000;
const time = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
const ago = (now: number, ms: number) => {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  return s < 60 ? `${s}s ago` : s < 3600 ? `${Math.floor(s / 60)} min ago` : `${Math.floor(s / 3600)} h ago`;
};

/** A live look at the running system for judges. Every number is read from the database and the payment nodes. */
export function JudgePanel() {
  const { data } = usePoll<Judge>("/api/judge", 4000);
  if (!data) return null;
  const count = (...states: string[]) => data.byState.filter((s) => states.includes(s.state)).reduce((a, s) => a + s.n, 0);
  const sum = (...states: string[]) => data.byState.filter((s) => states.includes(s.state)).reduce((a, s) => a + s.amount, 0);
  const checks: [string, boolean, string][] = [
    ["Payment nodes", data.online, data.online ? "Both nodes answer and are connected" : "A node is offline. Bonds pause."],
    ["Worker", data.workerActive, data.workerActive ? "Holds the lease, the only thing that moves money" : "Not running"],
    ["Channel", !!data.health?.connected, data.health?.connected ? "Reporter and fund are connected" : "Not connected"],
  ];
  const tiles: [string, string | number, string][] = [
    ["Bonds locked", count("HELD", "REFUNDING", "REFUNDED", "FORFEITING", "FORFEITED"), "reached the node as a held payment"],
    ["Refunded", count("REFUNDED"), `${sum("REFUNDED") / CKB} test CKB returned`],
    ["Forfeited", count("FORFEITED"), `${sum("FORFEITED") / CKB} test CKB to the fund`],
    ["Held now", count("HELD"), `${sum("HELD") / CKB} test CKB locked, not spent`],
  ];
  return (
    <section aria-labelledby="judge-title" className="space-y-6 border-t border-line-strong pt-10">
      <div className="space-y-2">
        <p className="label">// For judges</p>
        <h2 id="judge-title" className="text-3xl font-bold tracking-tight md:text-5xl">Live system status</h2>
        <p className="max-w-2xl text-muted">
          Updated every few seconds from the running app and the two payment nodes on CKB testnet. Nothing here is typed in by hand.
        </p>
      </div>

      <ul className="grid gap-3 md:grid-cols-3">
        {checks.map(([name, ok, note]) => (
          <li key={name} className="flex items-start gap-3 border border-line-strong p-4">
            <span aria-hidden className={`mt-1 inline-block h-3 w-3 shrink-0 rounded-full ${ok ? "bg-safe" : "bg-bad"}`} />
            <div>
              <p className="font-bold">
                {name}: {ok ? "Online" : "Down"}
              </p>
              <p className="text-sm text-muted">{note}</p>
            </div>
          </li>
        ))}
      </ul>

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map(([label, value, note]) => (
          <div key={label} className="border border-line-strong bg-surface p-4">
            <dt className="text-sm text-muted">{label}</dt>
            <dd>
              <span className="block font-mono text-5xl font-extrabold tabular-nums">{value}</span>
              <span className="mt-1 block text-xs text-muted">{note}</span>
            </dd>
          </div>
        ))}
      </dl>
      <p className="font-mono text-sm text-muted">
        {data.programmes} programmes · {data.bonds} bonds in total
        {data.health ? ` · test wallet balance ${Math.floor(data.health.spendable / CKB)} CKB · node checked ${ago(data.now, data.health.checkedAt)}` : ""}
      </p>

      <div className="space-y-3">
        <h3 className="text-xl font-bold">Latest bonds</h3>
        <div className="overflow-x-auto border border-line-strong" tabIndex={0} role="region" aria-label="Latest bonds">
          <table className="w-full min-w-[34rem] text-left font-mono text-sm">
            <thead className="bg-bg-2 text-xs tracking-[0.12em] text-muted uppercase">
              <tr>
                <th className="p-3">Bond</th>
                <th className="p-3">Payment hash</th>
                <th className="p-3">Amount</th>
                <th className="p-3">Locked</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.recent.length === 0 ? (
                <tr>
                  <td className="p-3 text-muted" colSpan={5}>No bonds yet. Press Get started to lock one.</td>
                </tr>
              ) : (
                data.recent.map((b) => (
                  <tr key={b.id} className="border-t border-line">
                    <td className="p-3">#{b.id}</td>
                    <td className="p-3">{b.payment_hash}</td>
                    <td className="p-3">{b.amount / CKB} CKB</td>
                    <td className="p-3">{time(b.created_at)}</td>
                    <td className="p-3"><StatusPill state={b.state} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="text-xl font-bold">What the node reported</h3>
        <ol className="space-y-1 border border-line-strong p-4 font-mono text-sm">
          {data.events.length === 0 ? (
            <li className="text-muted">Nothing yet.</li>
          ) : (
            data.events.map((e) => (
              <li key={e.id} className="flex flex-wrap gap-x-3">
                <span className="text-muted">{time(e.created_at)}</span>
                <span>bond #{e.bond_id}</span>
                <span>
                  {e.from_state ?? "start"} → {e.to_state}
                </span>
                {e.node_status && <span className="text-muted">node says {e.node_status}</span>}
              </li>
            ))
          )}
        </ol>
      </div>

      <p className="text-sm text-muted">
        Check it yourself: the channel was opened by one real testnet transaction (block 23,408,487). The proof and the steps are in the{" "}
        <a className="underline" href="https://github.com/SamuelDharshi/Fidela/blob/main/docs/judge-steps.md" target="_blank" rel="noreferrer">judge steps</a>.
      </p>
    </section>
  );
}
