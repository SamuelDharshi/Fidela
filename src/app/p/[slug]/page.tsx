"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { api, usePoll } from "@/components/api";
import { readDemo, writeDemo } from "@/components/demo";
import { Button, Card, ckb, duration, Loading, Notice, PageHead } from "@/components/ui";

interface Page {
  name: string;
  bondAmount: number;
  windowSeconds: number;
  isDemo: boolean;
  nodesOnline: boolean;
  walletBalance: number;
  unavailable: string | null;
}

export default function ReporterPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { data, error } = usePoll<Page>(`/api/p/${slug}`, 4000);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState("");

  if (!data) return error ? <Notice tone="bad">{error.message}</Notice> : <Loading />;
  const window = data.isDemo ? `${duration(data.windowSeconds * 1000).replace(":00", "")} minutes` : `${data.windowSeconds / 3600} hours`;

  async function lock() {
    setBusy(true);
    setFailure("");
    try {
      const { token } = await api<{ token: string }>(`/api/p/${slug}/bonds`, {});
      const demo = readDemo();
      if (demo?.slug === slug) writeDemo({ ...demo, lastBond: token });
      router.push(`/b/${token}`);
    } catch (e) {
      setFailure((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <>
      <PageHead label="(Reporter) Bond" title={ckb(data.bondAmount)}>
        <p className="font-mono text-sm">{data.name} asks first-time reporters for a refundable bond</p>
        <p className="text-xl">Locked, not spent. You pay no fee.</p>
      </PageHead>
      <Card>
        <h2 className="mb-3 text-2xl font-extrabold tracking-tight">What happens to it</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>Reported in good faith: you get it back, even if the bug is invalid.</li>
          <li>Junk (made-up, copied, no evidence or spam): it goes to a separate fund, never to the programme.</li>
          <li>No reply within {window}: it is refunded automatically.</li>
        </ul>
        <p className="mt-3 text-sm text-muted">
          The programme alone decides what is junk. Never type bug details into Fidela.{" "}
          <Link href="/how-it-works" className="underline">
            Trust limits
          </Link>
        </p>
      </Card>
      <section aria-labelledby="wallet" className="border border-ink">
        <div className="flex items-center justify-between border-b border-ink px-5 py-3">
          <h2 id="wallet" className="font-mono text-sm font-bold">
            Test wallet
          </h2>
          <span className="font-mono text-xs">{data.nodesOnline ? "Connected to the payment node" : "Payment node unreachable"}</span>
        </div>
        <dl className="grid divide-ink font-mono sm:grid-cols-3 sm:divide-x">
          <div className="p-5">
            <dt className="text-xs">Balance</dt>
            <dd className="text-2xl font-extrabold tabular-nums">{data.nodesOnline ? ckb(data.walletBalance) : "Unknown"}</dd>
          </div>
          <div className="p-5">
            <dt className="text-xs">This bond</dt>
            <dd className="text-2xl font-extrabold tabular-nums">- {ckb(data.bondAmount)}</dd>
          </div>
          <div className="p-5">
            <dt className="text-xs">Locked, not spent</dt>
            <dd className="text-2xl font-extrabold tabular-nums">{data.nodesOnline ? ckb(Math.max(0, data.walletBalance - data.bondAmount)) : "Unknown"}</dd>
          </div>
        </dl>
        <p className="border-t border-ink px-5 py-3 text-sm">Test money only.</p>
      </section>
      {data.unavailable && <Notice tone="warn">{data.unavailable}</Notice>}
      {failure && failure !== data.unavailable && <Notice tone="bad">{failure}</Notice>}
      <Button className="w-full sm:w-auto" disabled={busy || data.unavailable !== null} onClick={lock}>
        {busy ? "Locking…" : "Lock bond"}
      </Button>
    </>
  );
}
