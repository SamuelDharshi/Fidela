/**
 * Stand-ins for the two fnn nodes, for tests only. The product never simulates a node.
 * Behaviour copies what the real nodes did in docs/evidence.md.
 */
import type { Nodes } from "@/lib/engine";
import { type InvoiceStatus, NodeUnavailable, type PaymentStatus, RpcError } from "@/lib/fiber/rpc";
import { paymentHashOf } from "@/lib/secrets";

export class FakeNetwork {
  invoices = new Map<string, InvoiceStatus>();
  payments = new Map<string, PaymentStatus>();
  sends = 0;
  connected = true;
  down = { reporter: false, fund: false };
  /** The next send_payment goes through, but the answer is lost. */
  loseSendReply = false;
  spendable = 900n * 100_000_000n;

  private up(node: "reporter" | "fund") {
    if (this.down[node]) throw new NodeUnavailable(`${node} node: no answer`);
  }

  /** What the real fund node does about 161 minutes before the hold limit. */
  nodeReleases(hash: string) {
    this.payments.set(hash, "Failed");
  }

  nodes: Nodes = {
    reporter: {
      info: async () => (this.up("reporter"), { version: "0.10.1", pubkey: "reporter" }),
      listPeers: async () => (this.up("reporter"), this.connected ? [{ pubkey: "fund" }] : []),
      connectPeer: async () => {
        this.connected = true;
      },
      listChannels: async () => [
        {
          channel_id: "c",
          state: { state_name: "ChannelReady" },
          local_balance: `0x${this.spendable.toString(16)}`,
          remote_balance: "0x0",
          offered_tlc_balance: "0x0",
          received_tlc_balance: "0x0",
          pending_tlcs: [],
        },
      ],
      findPayment: async (hash) => {
        this.up("reporter");
        const status = this.payments.get(hash);
        return status ? { payment_hash: hash, status } : null;
      },
      sendPayment: async (address) => {
        this.up("reporter");
        const hash = address.replace("inv:", "");
        this.sends++;
        this.payments.set(hash, "Inflight");
        this.invoices.set(hash, "Received");
        if (this.loseSendReply) {
          this.loseSendReply = false;
          throw new NodeUnavailable("send_payment: no answer from node");
        }
        return { payment_hash: hash, status: "Inflight" };
      },
    },
    fund: {
      info: async () => (this.up("fund"), { version: "0.10.1", pubkey: "fund" }),
      findInvoice: async (hash) => {
        this.up("fund");
        const status = this.invoices.get(hash);
        return status ? { invoice_address: `inv:${hash}`, status } : null;
      },
      newHoldInvoice: async ({ paymentHash }) => {
        this.up("fund");
        this.invoices.set(paymentHash, "Open");
        return { invoice_address: `inv:${paymentHash}` };
      },
      cancelInvoice: async (hash) => {
        this.up("fund");
        this.invoices.set(hash, "Cancelled");
        if (this.payments.has(hash)) this.payments.set(hash, "Failed");
        return { invoice_address: `inv:${hash}`, status: "Cancelled" };
      },
      settleInvoice: async (hash, secret) => {
        this.up("fund");
        if (paymentHashOf(secret) !== hash) throw new RpcError("settle_invoice: Hash mismatch");
        if (this.invoices.get(hash) !== "Received") throw new RpcError("settle_invoice: not Received");
        this.invoices.set(hash, "Paid");
        this.payments.set(hash, "Success");
        return null;
      },
    },
  };
}
