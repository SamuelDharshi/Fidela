"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { api, usePoll } from "@/components/api";
import { readDemo, writeDemo } from "@/components/demo";
import { Button, ckb, duration, Loading, Notice, programmeName } from "@/components/ui";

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

  const rules = [
    ["Good faith", "You get it back, even if the bug is invalid."],
    ["Junk", "Made-up, copied, no evidence or spam: it goes to a separate fund, never to the programme."],
    ["No reply", `Nobody answers within ${window}: it is refunded automatically.`],
  ];

  return (
    <div className="mx-auto max-w-xl space-y-8">
      {data.isDemo && <Notice>Judge mode: this programme was made with Get started, so the automatic refund takes 3 minutes instead of 48 hours and you can watch it happen. Everything else is real.</Notice>}
      <header className="fade-up space-y-2">
        <p className="label">{`// ${programmeName(data.name)} asks for a refundable bond`}</p>
        <h1 className="font-mono text-[56px] leading-none font-bold tracking-[-0.03em] md:text-[88px]">{ckb(data.bondAmount)}</h1>
        <p className="text-lg">Locked, not spent. You pay no fee.</p>
      </header>

      <section aria-labelledby="rules">
        <h2 id="rules" className="label mb-3">
          {"// What happens to it"}
        </h2>
        <ul className="ledger">
          {rules.map(([name, text]) => (
            <li key={name} className="p-4">
              <p className="text-xl font-bold tracking-[-0.01em]">{name}</p>
              <p className="text-muted">{text}</p>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-muted">
          The programme alone decides what is junk. Never type bug details into Fidela.{" "}
          <Link href="/how-it-works" className="underline">
            Trust limits
          </Link>
        </p>
      </section>

      <section aria-labelledby="wallet">
        <h2 id="wallet" className="label mb-3">
          {"// Wallet"}
        </h2>
        <dl className="ledger sm:grid-cols-3">
          <div className="p-4">
            <dt className="label">Balance</dt>
            <dd className="font-mono text-xl font-bold tabular-nums">{data.nodesOnline ? ckb(data.walletBalance) : "Unknown"}</dd>
          </div>
          <div className="p-4">
            <dt className="label">This bond</dt>
            <dd className="font-mono text-xl font-bold tabular-nums">- {ckb(data.bondAmount)}</dd>
          </div>
          <div className="p-4">
            <dt className="label">Left after</dt>
            <dd className="font-mono text-xl font-bold tabular-nums">{data.nodesOnline ? ckb(Math.max(0, data.walletBalance - data.bondAmount)) : "Unknown"}</dd>
          </div>
        </dl>
        <p className="mt-3 text-sm text-muted">Test money only. {data.nodesOnline ? "Balance read from the payment node." : "The payment node is unreachable."}</p>
      </section>

      {data.unavailable && <Notice tone="warn">{data.unavailable}</Notice>}
      {failure && failure !== data.unavailable && <Notice tone="bad">{failure}</Notice>}
      <Button className="w-full" disabled={busy || data.unavailable !== null} onClick={lock}>
        {busy ? "Locking…" : "Lock bond"}
      </Button>
    </div>
  );
}
