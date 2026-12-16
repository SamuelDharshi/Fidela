import { getDb } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { handle } from "@/lib/http";
import { programmeBySlug, stats } from "@/lib/programmes";

export const dynamic = "force-dynamic";

export const GET = (_request: Request, context: { params: Promise<{ slug: string }> }) =>
  handle(async () => {
    const programme = programmeBySlug(getDb(), (await context.params).slug);
    if (!programme) throw new ApiError(404, "No programme with that link.");
    return Response.json({ name: programme.name, ...stats(getDb(), programme.id) });
  });
