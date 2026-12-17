"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { usePoll } from "@/components/api";
import { readDemo, writeDemo } from "@/components/demo";
import { Halftone, type RingState } from "@/components/Halftone";
import { buttonClass, ckb, CopyButton, Countdown, Loading, NodeOffline, Notice, StatusPill, programmeName } from "@/components/ui";

interface Bond {
  programme: { name: string; slug: string; isDemo: boolean };
  state: string;
  amount: number;
  refundReason: string | null;
  junkCategory: string | null;
  receiptCode: string | null;
  deadlineAt: number | null;
  paymentHash: string;
  nodesOnline: boolean;
  serverTime: number;
}

const refundText: Record<string, string> = {
  GOOD_FAITH: "The programme marked your report as made in good faith.",
  TIMEOUT: "Nobody replied in time, so the refund was automatic.",
  NODE_EXPIRED: "The hold reached its time limit, so the payment node returned it.",
};

function headline(bond: Bond): { tone: "info" | "safe" | "warn" | "bad"; title: string; text: string } {
  switch (bond.state) {
    case "CREATED":
    case "LOCKING":
      return { tone: "info", title: "Locking your bond…", text: "Waiting for the payment node to confirm. This takes a few seconds." };
    case "HELD":
      return { tone: "safe", title: "Locked, not spent", text: `${ckb(bond.amount)} is held until the programme decides.` };
    case "REFUNDING":
      return { tone: "info", title: "Refund in progress", text: "Waiting for the payment node to confirm." };
    case "REFUNDED":
      return { tone: "safe", title: "Refunded", text: `${ckb(bond.amount)} is back. ${refundText[bond.refundReason ?? ""] ?? ""}` };
    case "FORFEITING":
      return { tone: "warn", title: "Marked as junk", text: "Waiting for the payment node to confirm." };
    case "FORFEITED":
      return {
        tone: "bad",
        title: "Forfeited",
        text: `The programme marked this as junk (${bond.junkCategory?.replace(/_/g, " ").replace("made up", "made-up")}). The bond went to the separate fund, not to the programme.`,
      };
    default:
      return { tone: "bad", title: "Bond not locked", text: "The payment didn't complete and no money moved. Go back and try again." };
  }
}

const RING: Record<string, RingState> = {
  CREATED: "gather",
  LOCKING: "gather",
  HELD: "held",
  REFUNDING: "refunded",
  REFUNDED: "refunded",
  FORFEITING: "forfeited",
  FORFEITED: "forfeited",
  FAILED: "idle",
};

/** The share of the hold that is left, from the server's clock and the programme's window. */
function useShareLeft(bond: Bond | undefined, windowSeconds: number | undefined) {
  const start = useRef(0);
  const [, tick] = useState(0);
  useEffect(() => {
    start.current = Date.now();
    const timer = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(timer);
  }, [bond?.serverTime]);
  if (!bond || bond.state !== "HELD" || !bond.deadlineAt || !windowSeconds) return 1;
  const left = bond.deadlineAt - bond.serverTime - (Date.now() - start.current);
  return Math.min(1, Math.max(0, left / (windowSeconds * 1000)));
}

export default function BondPage() {
  const { token } = useParams<{ token: string }>();
  const { data: bond, error } = usePoll<Bond>(`/api/b/${token}`, 1500);
  const { data: programme } = usePoll<{ windowSeconds: number }>(bond ? `/api/p/${bond.programme.slug}` : null, 30_000);
  const share = useShareLeft(bond, programme?.windowSeconds);
  const finished = bond !== undefined && ["REFUNDED", "FORFEITED", "FAILED"].includes(bond.state);
  useEffect(() => {
    const demo = readDemo();
    if (finished && demo?.lastBond === token && demo.seenBond !== token) writeDemo({ ...demo, seenBond: token });
  }, [finished, token]);
  if (!bond) return error ? <Notice tone="bad">{error.message}</Notice> : <Loading />;
  const status = headline(bond);
  // With the node unreachable the ring goes still and grey: we only show what it last confirmed.
  const ring: RingState = bond.nodesOnline ? (RING[bond.state] ?? "idle") : "idle";

  return (
    <div className="mx-auto max-w-xl space-y-6">
      {error && <Notice tone="bad">{error.message}</Notice>}
      {!bond.nodesOnline && <NodeOffline />}
      {bond.programme.isDemo && !bond.state.startsWith("REFUND") && <Notice>Judge mode: the automatic refund runs on a 3 minute timer instead of 48 hours.</Notice>}

      <section aria-label="Bond status" className="fade-up overflow-hidden rounded-[3px] bg-dark text-dark-ink">
        <div className="flex items-center justify-between px-5 pt-5">
          <span className="label text-dark-ink/70">{"// Bond status"}</span>
          <StatusPill state={bond.state} />
        </div>
        <Halftone variant="ring" state={ring} progress={share} className="mx-auto my-2 aspect-square w-full max-w-sm" />
        <div aria-live="polite" className="px-5 pb-6">
          <h1 className="text-[34px] leading-[1.05] font-bold tracking-[-0.02em] md:text-[48px]">{status.title}</h1>
          <p className="mt-2 text-dark-ink/85">{status.text}</p>
          {bond.state === "HELD" && bond.deadlineAt && (
            <p className="mt-4 font-mono text-sm">
              Automatic refund in <Countdown deadlineAt={bond.deadlineAt} serverTime={bond.serverTime} />
            </p>
          )}
        </div>
      </section>

      {bond.receiptCode && !finished && (
        <section aria-labelledby="receipt">
          <h2 id="receipt" className="label mb-3">
            {"// Your receipt code"}
          </h2>
          <p className="rounded-[3px] border border-line-strong bg-surface p-4 font-mono text-lg font-bold break-all md:text-2xl">{bond.receiptCode}</p>
          <div className="mt-3">
            <CopyButton value={bond.receiptCode} label="Copy receipt code" />
          </div>
          {bond.state === "HELD" && (
            <p className="mt-3 text-muted">
              Paste it into {programmeName(bond.programme.name)}&apos;s own private report, next to your bug details. Keep this page&apos;s link private: it is how
              you come back.
            </p>
          )}
        </section>
      )}

      {bond.state === "FAILED" && (
        <Link href={`/p/${bond.programme.slug}`} className={buttonClass()}>
          Back to the programme page
        </Link>
      )}

      <details className="rounded-[3px] border border-line bg-surface p-4">
        <summary className="min-h-8 cursor-pointer font-bold">Technical details</summary>
        <dl className="mt-2 space-y-2 text-sm">
          <dt className="label">Payment hash</dt>
          <dd className="font-mono break-all">{bond.paymentHash}</dd>
          <dt className="label">State</dt>
          <dd className="font-mono">{bond.state}</dd>
          <dt className="label">How the hold works</dt>
          <dd>A Fiber hold invoice: the payment is held in a payment channel until it is cancelled or settled.</dd>
        </dl>
      </details>
    </div>
  );
}
