import { getHealth, type Bond } from "@/lib/bonds";
import { getDb } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { handle } from "@/lib/http";
import { receiptCodeFor, sha256 } from "@/lib/secrets";

export const dynamic = "force-dynamic";

export const GET = (_request: Request, context: { params: Promise<{ token: string }> }) =>
  handle(async () => {
    const { token } = await context.params;
    const db = getDb();
    const bond = db
      .prepare(
        `SELECT b.*, p.name, p.is_demo, p.slug FROM bonds b JOIN programmes p ON p.id = b.programme_id
         WHERE b.reporter_token_hash = ?`,
      )
      .get(sha256(token)) as (Bond & { name: string; is_demo: number; slug: string }) | undefined;
    if (!bond) throw new ApiError(404, "No bond with that link.");
    const hasReceipt = !["CREATED", "LOCKING", "FAILED"].includes(bond.state);
    return Response.json({
      programme: { name: bond.name, slug: bond.slug, isDemo: bond.is_demo === 1 },
      state: bond.state,
      amount: bond.amount,
      refundReason: bond.refund_reason,
      junkCategory: bond.state === "FORFEITED" ? bond.junk_category : null,
      receiptCode: hasReceipt ? receiptCodeFor(token) : null,
      deadlineAt: bond.deadline_at,
      paymentHash: bond.payment_hash,
      nodesOnline: getHealth(db).online,
      serverTime: Date.now(),
    });
  });
