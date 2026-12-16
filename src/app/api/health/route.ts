import { getHealth } from "@/lib/bonds";
import { getDb } from "@/lib/db";

export const dynamic = "force-dynamic";

export function GET() {
  const { online } = getHealth(getDb());
  return Response.json({ online }, { status: online ? 200 : 503 });
}
