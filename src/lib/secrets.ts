import { createHash, createHmac, randomBytes } from "node:crypto";

export const newToken = () => randomBytes(16).toString("hex"); // 128 bits
export const sha256 = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");

/** Payment hash of a secret: SHA-256 of its raw 32 bytes, exactly what the node checks. */
export const paymentHashOf = (secretHex: string) => `0x${sha256(Buffer.from(secretHex.replace(/^0x/, ""), "hex"))}`;

/**
 * The receipt code is derived from the reporter's private link, so we can show it again
 * without ever storing it. The database keeps only its hash.
 */
export function receiptCodeFor(reporterToken: string): string {
  const digest = createHmac("sha256", reporterToken).update("receipt").digest("hex").slice(0, 32);
  return `FDL-${digest.match(/.{8}/g)!.join("-")}`;
}

export const receiptCodeHash = (code: string) =>
  sha256(code.toLowerCase().replace(/^\s*fdl/, "").replace(/[^0-9a-f]/g, ""));
