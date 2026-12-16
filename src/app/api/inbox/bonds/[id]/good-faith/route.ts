import { z } from "zod";
import { decide } from "@/lib/bonds";
import { getDb } from "@/lib/db";
import { body, handle, requireProgramme } from "@/lib/http";

export const POST = (request: Request, context: { params: Promise<{ id: string }> }) =>
  handle(async () => {
    await body(request, z.object({}).strict());
    const programme = requireProgramme(request);
    const id = z.coerce.number().int().positive().parse((await context.params).id);
    const bond = decide(getDb(), programme.id, id, { kind: "good_faith" });
    return Response.json({ state: bond.state }, { status: 202 });
  });
