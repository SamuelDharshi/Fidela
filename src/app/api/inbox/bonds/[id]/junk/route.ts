import { z } from "zod";
import { decide, JUNK_CATEGORIES } from "@/lib/bonds";
import { getDb } from "@/lib/db";
import { body, handle, requireProgramme } from "@/lib/http";

const schema = z.object({ category: z.enum(JUNK_CATEGORIES), secret: z.string().regex(/^0x[0-9a-f]{64}$/) });

export const POST = (request: Request, context: { params: Promise<{ id: string }> }) =>
  handle(async () => {
    const { category, secret } = await body(request, schema);
    const programme = requireProgramme(request);
    const id = z.coerce.number().int().positive().parse((await context.params).id);
    const bond = decide(getDb(), programme.id, id, { kind: "junk", category, secret });
    return Response.json({ state: bond.state }, { status: 202 });
  });
