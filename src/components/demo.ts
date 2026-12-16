"use client";

import { makeKeys } from "@/lib/client/keys";
import { api } from "./api";

/** What this browser remembers about its demo. */
export interface Demo {
  slug: string;
  lastBond?: string;
  /** The last bond whose final result the visitor has actually looked at. */
  seenBond?: string;
}

const KEY = "fidela.demo";

export function readDemo(): Demo | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null") as Demo | null;
  } catch {
    return null;
  }
}

export function writeDemo(demo: Demo | null) {
  if (demo) localStorage.setItem(KEY, JSON.stringify(demo));
  else localStorage.removeItem(KEY);
  window.dispatchEvent(new Event(KEY));
}

export async function startDemo() {
  const { slug } = await api<{ slug: string }>("/api/demo", {});
  const hashes = await makeKeys(slug, 20);
  await api("/api/inbox/hashes", { hashes });
  writeDemo({ slug });
}

export const ENDINGS = [
  { id: "GOOD_FAITH", title: "Good faith", how: "Lock a bond, paste its receipt into the inbox, choose Good faith. The money comes back." },
  { id: "JUNK", title: "Junk", how: "Lock another bond, then choose Junk in the inbox. The bond goes to a separate fund." },
  { id: "TIMEOUT", title: "No reply", how: "Lock a third bond and do nothing. After 3 minutes it is refunded automatically." },
] as const;

export interface InboxData {
  slug: string;
  name: string;
  isDemo: boolean;
  bondAmount: number;
  unusedHashes: number;
  pending: { id: number; paymentHash: string; amount: number; state: string; deadlineAt: number }[];
  resolved: { id: number; state: string; refundReason: string | null }[];
  nodesOnline: boolean;
  serverTime: number;
}

export const doneEndings = (inbox: InboxData) =>
  new Set(
    inbox.resolved.map((b) => (b.state === "FORFEITED" ? "JUNK" : b.refundReason === "TIMEOUT" ? "TIMEOUT" : b.refundReason)),
  );
