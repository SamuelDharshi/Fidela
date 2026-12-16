/** All tunable limits in one place. A public demo must not be able to drain the wallet. */
const env = (name: string, fallback: string) => process.env[name] ?? fallback;
const CKB = 100_000_000;

export const config = {
  dbPath: () => env("FIDELA_DB", "data/fidela.sqlite"),
  reporterRpc: env("REPORTER_RPC", "http://127.0.0.1:8227"),
  fundRpc: env("FUND_RPC", "http://127.0.0.1:8237"),
  fundP2p: env("FUND_P2P", "/ip4/127.0.0.1/tcp/8238"),

  defaultBond: 5 * CKB,
  maxBond: 10 * CKB,
  appWindowSeconds: 48 * 60 * 60,
  demoWindowSeconds: 3 * 60,
  /** Protocol limit on the node, deliberately longer than the app window. */
  invoiceExpirySeconds: 52 * 60 * 60,
  finalExpiryMs: 52 * 60 * 60 * 1000,

  maxActivePerProgramme: 5,
  maxActiveTotal: 50,
  /** New locks stop when the demo wallet could drop below this. */
  minSpendable: 50 * CKB,
  hashesPerBatch: 20,
  lockTimeoutMs: 60_000,
  /** The worker writes a heartbeat; older than this means statuses may be stale. */
  healthStaleMs: 10_000,
};
