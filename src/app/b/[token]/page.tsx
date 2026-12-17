"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect } from "react";
import { usePoll } from "@/components/api";
import { readDemo, writeDemo } from "@/components/demo";
import { buttonClass, Card, ckb, CopyButton, Countdown, DemoLabel, Loading, NodeOffline, Notice } from "@/components/ui";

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

export default function BondPage() {
  const { token } = useParams<{ token: string }>();
  const { data: bond, error } = usePoll<Bond>(`/api/b/${token}`, 1500);
  const finished = bond !== undefined && ["REFUNDED", "FORFEITED", "FAILED"].includes(bond.state);
  useEffect(() => {
    const demo = readDemo();
    if (finished && demo?.lastBond === token && demo.seenBond !== token) writeDemo({ ...demo, seenBond: token });
  }, [finished, token]);
  if (!bond) return error ? <Notice tone="bad">{error.message}</Notice> : <Loading />;
  const status = headline(bond);

  return (
    <>
      {bond.programme.isDemo && <DemoLabel />}
      {error && <Notice tone="bad">{error.message}</Notice>}
      {!bond.nodesOnline && <NodeOffline />}
      <Notice tone={status.tone}>
        <h1 className="text-5xl leading-none font-extrabold tracking-[-0.04em] md:text-7xl">{status.title}</h1>
        <p className="mt-3 text-xl">{status.text}</p>
        {bond.state === "HELD" && bond.deadlineAt && (
          <p className="mt-2 font-semibold">
            Automatic refund in <Countdown deadlineAt={bond.deadlineAt} serverTime={bond.serverTime} />
          </p>
        )}
      </Notice>

      {bond.receiptCode && !finished && (
        <Card>
          <h2 className="mb-3 text-2xl font-extrabold tracking-tight">Your receipt code</h2>
          <p className="mb-3 bg-ink p-3 font-mono text-xl font-bold break-all text-paper">{bond.receiptCode}</p>
          <CopyButton value={bond.receiptCode} label="Copy receipt code" />
          {bond.state === "HELD" && (
            <p className="mt-3 text-muted">
              Paste it into {bond.programme.name}&apos;s own private report, next to your bug details. Keep this page&apos;s
              link private: it is how you come back.
            </p>
          )}
        </Card>
      )}

      {bond.state === "FAILED" && (
        <Link href={`/p/${bond.programme.slug}`} className={buttonClass()}>
          Back to the programme page
        </Link>
      )}

      <details className=" border border-ink p-4">
        <summary className="min-h-8 cursor-pointer font-semibold">Technical details</summary>
        <dl className="mt-2 space-y-2 text-sm">
          <dt className="font-semibold">Payment hash</dt>
          <dd className="font-mono break-all">{bond.paymentHash}</dd>
          <dt className="font-semibold">State</dt>
          <dd className="font-mono">{bond.state}</dd>
          <dt className="font-semibold">How the hold works</dt>
          <dd>A Fiber hold invoice: the payment is held in a payment channel until it is cancelled or settled.</dd>
        </dl>
      </details>
    </>
  );
}
