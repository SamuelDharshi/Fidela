/**
 * The only code that asks the nodes to move money. Each tick it looks at what the database
 * says someone wants, reads what the nodes say actually happened, and takes one step.
 * Because it always reads before acting, a restart or a timed-out call is safe.
 */
import { type Bond, expireOverdue, getBond, openBonds, transition } from "./bonds";
import { config } from "./config";
import type { Db } from "./db";
import { type FiberNode, NodeUnavailable, RpcError } from "./fiber/rpc";

export interface Nodes {
  reporter: Pick<FiberNode, "info" | "listPeers" | "connectPeer" | "listChannels" | "findPayment" | "sendPayment">;
  fund: Pick<FiberNode, "info" | "findInvoice" | "newHoldInvoice" | "cancelInvoice" | "settleInvoice">;
}

type Log = (message: string) => void;

export async function checkHealth(db: Db, { reporter, fund }: Nodes, log: Log, now = Date.now()) {
  const [r, f] = await Promise.allSettled([reporter.info(), fund.info()]);
  let connected = false;
  let spendable = 0;
  if (r.status === "fulfilled" && f.status === "fulfilled") {
    try {
      const isPeer = async () => (await reporter.listPeers()).some((p) => p.pubkey === f.value.pubkey);
      connected = await isPeer();
      if (!connected) {
        // The nodes do not reconnect by themselves after a restart.
        log("nodes are not connected; calling connect_peer");
        await reporter.connectPeer(config.fundP2p);
        connected = await isPeer();
      }
      for (const channel of await reporter.listChannels()) {
        if (channel.state.state_name !== "ChannelReady") continue;
        spendable += Number(BigInt(channel.local_balance) - BigInt(channel.offered_tlc_balance));
      }
    } catch (error) {
      log(`health check: ${describe(error)}`);
    }
  }
  db.prepare(
    `INSERT INTO health (id, checked_at, reporter_ok, fund_ok, connected, spendable) VALUES (1,?,?,?,?,?)
     ON CONFLICT (id) DO UPDATE SET checked_at = excluded.checked_at, reporter_ok = excluded.reporter_ok,
       fund_ok = excluded.fund_ok, connected = excluded.connected, spendable = excluded.spendable`,
  ).run(now, +(r.status === "fulfilled"), +(f.status === "fulfilled"), +connected, spendable);
}

export async function advance(db: Db, nodes: Nodes, bond: Bond, log: Log, now = Date.now()): Promise<void> {
  const hash = bond.payment_hash;
  // If either node does not answer, this throws and the bond stays exactly as it is.
  const [invoice, payment] = await Promise.all([nodes.fund.findInvoice(hash), nodes.reporter.findPayment(hash)]);
  const seen = `invoice=${invoice?.status ?? "none"} payment=${payment?.status ?? "none"}`;
  const move = (to: Bond["state"], set: Parameters<typeof transition>[4] = {}) => {
    if (transition(db, bond.id, bond.state, to, { nodeStatus: seen, now, ...set })) {
      log(`bond ${bond.id}: ${bond.state} -> ${to} (${seen})`);
    }
  };
  const resolved = { set: { resolved_at: now } };

  switch (bond.state) {
    case "CREATED": {
      // Written down before touching a node, so a crash from here on is recoverable.
      move("LOCKING");
      return advance(db, nodes, getBond(db, bond.id)!, log, now);
    }
    case "LOCKING": {
      if (invoice?.status === "Received" && payment) {
        const window = db.prepare("SELECT window_seconds s FROM programmes WHERE id = ?").get(bond.programme_id) as { s: number };
        return move("HELD", { set: { deadline_at: now + window.s * 1000 } });
      }
      const dead = payment?.status === "Failed" || invoice?.status === "Cancelled" || invoice?.status === "Expired";
      const tooSlow = now - bond.created_at > config.lockTimeoutMs;
      if (dead || tooSlow) {
        if (invoice?.status === "Open" || invoice?.status === "Received") return void (await nodes.fund.cancelInvoice(hash));
        // Only call it failed once the money cannot still be in flight.
        if (!payment || payment.status === "Failed") move("FAILED", resolved);
        return;
      }
      if (!invoice) {
        await nodes.fund.newHoldInvoice({
          paymentHash: hash,
          amountShannons: BigInt(bond.amount),
          expirySeconds: config.invoiceExpirySeconds,
          finalExpiryMs: config.finalExpiryMs,
        });
        return;
      }
      if (!payment && invoice.status === "Open") {
        try {
          await nodes.reporter.sendPayment(invoice.invoice_address);
        } catch (error) {
          if (!(error instanceof RpcError)) throw error;
          log(`bond ${bond.id}: the node refused the payment: ${error.message}`);
          await nodes.fund.cancelInvoice(hash);
          move("FAILED", resolved);
        }
      }
      return;
    }
    case "HELD": {
      // The node can release a held payment by itself. The invoice may still say Received,
      // so the payer's payment status is what tells us.
      if (payment?.status === "Failed" || invoice?.status === "Cancelled") {
        move("REFUNDING", { set: { refund_reason: "NODE_EXPIRED" } });
      }
      return;
    }
    case "REFUNDING": {
      const cancellable = invoice?.status === "Open" || invoice?.status === "Received";
      if (payment?.status === "Failed") {
        // Money is back. Tidy up the invoice if the node still lets us.
        if (cancellable) await nodes.fund.cancelInvoice(hash).catch(ignoreRefusal);
        return move("REFUNDED", resolved);
      }
      if (cancellable) await nodes.fund.cancelInvoice(hash);
      return;
    }
    case "FORFEITING": {
      if (invoice?.status === "Paid" && payment?.status === "Success") return move("FORFEITED", resolved);
      // Released before we could settle: the reporter has the money, so never say forfeited.
      if (payment?.status === "Failed") return move("REFUNDING", { set: { refund_reason: "NODE_EXPIRED" } });
      if (invoice?.status === "Received") await nodes.fund.settleInvoice(hash, bond.revealed_secret!);
      return;
    }
  }
}

function ignoreRefusal(error: unknown) {
  if (!(error instanceof RpcError)) throw error;
}

const describe = (error: unknown) =>
  error instanceof NodeUnavailable || error instanceof RpcError ? error.message : String(error);

const LEASE_MS = 90_000;

/** Takes or renews the single worker slot. False means another worker is alive. */
export function holdLease(db: Db, owner: string, now = Date.now()): boolean {
  return (
    db
      .prepare(
        `INSERT INTO worker_lease (id, owner, expires_at) VALUES (1, ?, ?)
         ON CONFLICT (id) DO UPDATE SET owner = excluded.owner, expires_at = excluded.expires_at
         WHERE worker_lease.owner = excluded.owner OR worker_lease.expires_at <= ?`,
      )
      .run(owner, now + LEASE_MS, now).changes === 1
  );
}

export const releaseLease = (db: Db, owner: string) => db.prepare("DELETE FROM worker_lease WHERE owner = ?").run(owner);

/** One pass: health, deadlines, then one step for every unfinished bond. */
export async function tick(db: Db, nodes: Nodes, log: Log = () => {}, now = Date.now()) {
  await checkHealth(db, nodes, log, now);
  expireOverdue(db, now);
  for (const bond of openBonds(db)) {
    try {
      await advance(db, nodes, bond, log, now);
    } catch (error) {
      // Unknown result or refusal: leave the bond alone and look again next tick.
      log(`bond ${bond.id} (${bond.state}): ${describe(error)}`);
    }
  }
}
