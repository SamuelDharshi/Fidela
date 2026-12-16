import { z } from "zod";

/**
 * Small typed client for the fnn v0.10.1 JSON-RPC methods Fidela uses.
 *
 * Two kinds of failure matter and must never be confused:
 * - RpcError: the node answered and said no. Nothing happened.
 * - NodeUnavailable: no answer (down, or timed out). The result is UNKNOWN, so the
 *   caller has to ask the node what happened before retrying.
 */
export class RpcError extends Error {}
export class NodeUnavailable extends Error {}

const invoiceStatus = z.enum(["Open", "Cancelled", "Expired", "Received", "Paid"]);
const paymentStatus = z.enum(["Created", "Inflight", "Success", "Failed"]);
export type InvoiceStatus = z.infer<typeof invoiceStatus>;
export type PaymentStatus = z.infer<typeof paymentStatus>;

const nodeInfo = z.object({ version: z.string(), pubkey: z.string() });
const invoice = z.object({ invoice_address: z.string(), status: invoiceStatus });
const payment = z.object({
  payment_hash: z.string(),
  status: paymentStatus,
  failed_error: z.string().nullish(),
});
const channels = z.object({
  channels: z.array(
    z.object({
      channel_id: z.string(),
      state: z.object({ state_name: z.string() }),
      local_balance: z.string(),
      remote_balance: z.string(),
      offered_tlc_balance: z.string(),
      received_tlc_balance: z.string(),
      pending_tlcs: z.array(z.unknown()),
    }),
  ),
});

export const hex = (value: number | bigint): string => `0x${value.toString(16)}`;

async function orNull<T>(request: Promise<T>, notFound: RegExp): Promise<T | null> {
  try {
    return await request;
  } catch (error) {
    if (error instanceof RpcError && notFound.test(error.message)) return null;
    throw error;
  }
}

export class FiberNode {
  constructor(
    private readonly url: string,
    private readonly timeoutMs = 15_000,
  ) {}

  private async call<T>(method: string, params: unknown[], schema: z.ZodType<T>): Promise<T> {
    let body: unknown;
    try {
      const response = await fetch(this.url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: 1, jsonrpc: "2.0", method, params }),
        signal: AbortSignal.timeout(this.timeoutMs),
      });
      body = await response.json();
    } catch (cause) {
      throw new NodeUnavailable(`${method}: no answer from node`, { cause });
    }
    const reply = z.object({ result: z.unknown().optional(), error: z.object({ message: z.string() }).optional() }).parse(body);
    if (reply.error) throw new RpcError(`${method}: ${reply.error.message}`);
    return schema.parse(reply.result);
  }

  /** `save` asks the node to remember the peer across restarts. */
  connectPeer(address: string) {
    return this.call("connect_peer", [{ address, save: true }], z.unknown());
  }

  async listPeers() {
    const schema = z.object({ peers: z.array(z.object({ pubkey: z.string() })) });
    return (await this.call("list_peers", [], schema)).peers;
  }

  info() {
    return this.call("node_info", [], nodeInfo);
  }

  /** Creates a hold invoice: we give the node the hash only, so it cannot take the money yet. */
  newHoldInvoice(input: { paymentHash: string; amountShannons: bigint; expirySeconds: number; finalExpiryMs: number }) {
    return this.call(
      "new_invoice",
      [
        {
          payment_hash: input.paymentHash,
          amount: hex(input.amountShannons),
          currency: "Fibt",
          hash_algorithm: "sha256",
          expiry: hex(input.expirySeconds),
          final_expiry_delta: hex(input.finalExpiryMs),
        },
      ],
      z.object({ invoice_address: z.string() }),
    );
  }

  sendPayment(invoiceAddress: string) {
    return this.call("send_payment", [{ invoice: invoiceAddress }], payment);
  }

  getPayment(paymentHash: string) {
    return this.call("get_payment", [{ payment_hash: paymentHash }], payment);
  }

  getInvoice(paymentHash: string) {
    return this.call("get_invoice", [{ payment_hash: paymentHash }], invoice);
  }

  /** null means the node has no such invoice. Any other failure is thrown. */
  findInvoice(paymentHash: string) {
    return orNull(this.getInvoice(paymentHash), /invoice not found/i);
  }

  /** null means this node never sent such a payment. */
  findPayment(paymentHash: string) {
    return orNull(this.getPayment(paymentHash), /payment session not found/i);
  }

  cancelInvoice(paymentHash: string) {
    return this.call("cancel_invoice", [{ payment_hash: paymentHash }], invoice);
  }

  settleInvoice(paymentHash: string, preimage: string) {
    return this.call(
      "settle_invoice",
      [{ payment_hash: paymentHash, payment_preimage: preimage }],
      z.unknown(),
    );
  }

  async listChannels() {
    return (await this.call("list_channels", [{}], channels)).channels;
  }
}
