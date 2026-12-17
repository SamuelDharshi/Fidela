import { getHealth, whyNotAccepting } from "@/lib/bonds";
import { getDb } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { handle } from "@/lib/http";
import { programmeBySlug } from "@/lib/programmes";

export const dynamic = "force-dynamic";

export const GET = (_request: Request, context: { params: Promise<{ slug: string }> }) =>
  handle(async () => {
    const db = getDb();
    const programme = programmeBySlug(db, (await context.params).slug);
    if (!programme) throw new ApiError(404, "No programme with that link.");
    return Response.json({
      name: programme.name,
      bondAmount: programme.bond_amount,
      windowSeconds: programme.window_seconds,
      isDemo: programme.is_demo === 1,
      nodesOnline: getHealth(db).online,
      // Spendable balance of the paying wallet, as last read from the payment node by the worker.
      walletBalance: getHealth(db).spendable,
      unavailable: whyNotAccepting(db, programme)?.message ?? null,
    });
  });
