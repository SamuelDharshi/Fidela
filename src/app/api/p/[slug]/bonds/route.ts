import { z } from "zod";
import { createBond } from "@/lib/bonds";
import { getDb } from "@/lib/db";
import { body, handle, rateLimit } from "@/lib/http";

export const POST = (request: Request, context: { params: Promise<{ slug: string }> }) =>
  handle(async () => {
    await body(request, z.object({}).strict());
    rateLimit(request, "lock", 10);
    const { token } = createBond(getDb(), (await context.params).slug);
    return Response.json({ token }, { status: 201 });
  });
