"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { api, usePoll } from "@/components/api";
import { readDemo, writeDemo } from "@/components/demo";
import { Button, Card, ckb, DemoLabel, duration, Loading, Notice, PageHead } from "@/components/ui";

interface Page {
  name: string;
  bondAmount: number;
  windowSeconds: number;
  isDemo: boolean;
  nodesOnline: boolean;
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
        {data.isDemo && <DemoLabel />}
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
      <Notice tone="warn">Demo wallet: Fidela controls these test funds.</Notice>
      {data.unavailable && <Notice tone="warn">{data.unavailable}</Notice>}
      {failure && failure !== data.unavailable && <Notice tone="bad">{failure}</Notice>}
      <Button className="w-full sm:w-auto" disabled={busy || data.unavailable !== null} onClick={lock}>
        {busy ? "Locking…" : "Lock bond"}
      </Button>
    </>
  );
}
