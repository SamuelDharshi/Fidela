import { z } from "zod";
import { getDb } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { body, handle, rateLimit, requireProgramme } from "@/lib/http";
import { receiptCodeHash } from "@/lib/secrets";

export const POST = (request: Request) =>
  handle(async () => {
    const { code } = await body(request, z.object({ code: z.string().min(8).max(80) }));
    rateLimit(request, "check", 60);
    const programme = requireProgramme(request);
    // A code only counts once the node has confirmed the money is held.
    const bond = getDb()
      .prepare(
        `SELECT id, payment_hash AS paymentHash, amount, state, refund_reason AS refundReason,
                deadline_at AS deadlineAt FROM bonds
         WHERE receipt_code_hash = ? AND programme_id = ? AND state NOT IN ('CREATED','LOCKING','FAILED')`,
      )
      .get(receiptCodeHash(code), programme.id);
    if (!bond) throw new ApiError(404, "No held bond has that receipt code for your programme.");
    return Response.json({ bond, serverTime: Date.now() });
  });
