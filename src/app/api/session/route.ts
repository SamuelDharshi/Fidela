import { z } from "zod";
import { getDb } from "@/lib/db";
import { ApiError } from "@/lib/errors";
import { body, handle, rateLimit, sessionCookie } from "@/lib/http";
import { programmeByAdminToken } from "@/lib/programmes";

export const POST = (request: Request) =>
  handle(async () => {
    const { adminToken } = await body(request, z.object({ adminToken: z.string().regex(/^[0-9a-f]{32}$/) }));
    rateLimit(request, "login", 20);
    const programme = programmeByAdminToken(getDb(), adminToken);
    if (!programme) throw new ApiError(401, "That admin key wasn't recognised.");
    return Response.json({ slug: programme.slug }, { headers: { "set-cookie": sessionCookie(adminToken) } });
  });
