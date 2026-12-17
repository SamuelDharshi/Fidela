import { z } from "zod";
import { getDb } from "@/lib/db";
import { body, handle, rateLimit, sessionCookie } from "@/lib/http";
import { createProgramme } from "@/lib/programmes";

/** A fresh demo programme for this visitor, so they hold its secrets themselves. */
export const POST = (request: Request) =>
  handle(async () => {
    await body(request, z.object({}).strict());
    rateLimit(request, "demo", 10, 60 * 60_000);
    const { adminToken, ...programme } = createProgramme(getDb(), { name: "Judge mode programme", demo: true });
    return Response.json(programme, { status: 201, headers: { "set-cookie": sessionCookie(adminToken) } });
  });
