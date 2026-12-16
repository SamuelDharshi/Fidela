import { getHealth } from "@/lib/bonds";
import { getDb } from "@/lib/db";
import { handle, requireProgramme } from "@/lib/http";
import { pendingBonds, resolvedBonds, unusedHashes } from "@/lib/programmes";

export const dynamic = "force-dynamic";

export const GET = (request: Request) =>
  handle(() => {
    const db = getDb();
    const programme = requireProgramme(request);
    return Response.json({
      slug: programme.slug,
      name: programme.name,
      isDemo: programme.is_demo === 1,
      bondAmount: programme.bond_amount,
      unusedHashes: unusedHashes(db, programme.id),
      pending: pendingBonds(db, programme.id),
      resolved: resolvedBonds(db, programme.id),
      nodesOnline: getHealth(db).online,
      serverTime: Date.now(),
    });
  });
