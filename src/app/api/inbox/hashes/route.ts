import { z } from "zod";
import { config } from "@/lib/config";
import { getDb } from "@/lib/db";
import { body, handle, rateLimit, requireProgramme } from "@/lib/http";
import { addHashes, unusedHashes } from "@/lib/programmes";

const schema = z.object({ hashes: z.array(z.string().regex(/^0x[0-9a-f]{64}$/)).min(1).max(config.hashesPerBatch) });

export const POST = (request: Request) =>
  handle(async () => {
    const { hashes } = await body(request, schema);
    rateLimit(request, "hashes", 30);
    const programme = requireProgramme(request);
    const added = addHashes(getDb(), programme.id, hashes);
    return Response.json({ added, unusedHashes: unusedHashes(getDb(), programme.id) });
  });
