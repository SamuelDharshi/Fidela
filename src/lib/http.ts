import { z } from "zod";
import type { Programme } from "./bonds";
import { getDb } from "./db";
import { ApiError } from "./errors";
import { programmeByAdminToken } from "./programmes";

export const COOKIE = "fidela_admin";

/** Turns thrown errors into JSON. Unexpected errors never leak details. */
export async function handle(work: () => Promise<Response> | Response): Promise<Response> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof ApiError) return Response.json({ error: error.message }, { status: error.status });
    if (error instanceof z.ZodError) return Response.json({ error: "That request wasn't valid." }, { status: 400 });
    console.error("unexpected API error", error instanceof Error ? error.message : "unknown");
    return Response.json({ error: "Something went wrong on our side." }, { status: 500 });
  }
}

/** CSRF protection for every state-changing request: JSON only, and only from our own pages. */
export async function body<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host || new URL(origin).host !== host) throw new ApiError(403, "Request blocked.");
  if (!request.headers.get("content-type")?.startsWith("application/json")) throw new ApiError(415, "Send JSON.");
  return schema.parse(await request.json().catch(() => null));
}

export function sessionCookie(token: string) {
  return `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${60 * 60 * 24 * 7}`;
}

export function requireProgramme(request: Request): Programme {
  const match = new RegExp(`(?:^|;\\s*)${COOKIE}=([0-9a-f]{32})`).exec(request.headers.get("cookie") ?? "");
  const programme = match && programmeByAdminToken(getDb(), match[1]!);
  if (!programme) throw new ApiError(401, "Sign in to your programme first.");
  return programme;
}

const windows = new Map<string, { count: number; resetAt: number }>();

/** Per-IP limit, kept in memory (one web process). The proxy sets the last x-forwarded-for entry. */
export function rateLimit(request: Request, action: string, max: number, perMs = 10 * 60_000, now = Date.now()) {
  const ip = request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() || "local";
  const key = `${action}:${ip}`;
  const current = windows.get(key);
  if (!current || current.resetAt <= now) {
    if (windows.size > 10_000) windows.clear();
    windows.set(key, { count: 1, resetAt: now + perMs });
  } else if (++current.count > max) {
    throw new ApiError(429, "Too many requests. Wait a few minutes and try again.");
  }
}

export const resetRateLimits = () => windows.clear();
