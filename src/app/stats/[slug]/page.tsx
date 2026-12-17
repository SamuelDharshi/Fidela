"use client";

import { useParams } from "next/navigation";
import { usePoll } from "@/components/api";
import { JudgePanel } from "@/components/JudgePanel";
import { Card, Loading, Notice, PageHead, programmeName } from "@/components/ui";

type Stats = { name: string } & (
  | { enoughData: false; minimum: number }
  | { enoughData: true; resolved: number; refunded: number; forfeited: number; forfeitRate: number }
);

export default function StatsPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data, error } = usePoll<Stats>(`/api/stats/${slug}`, 10_000);
  if (!data) return error ? <Notice tone="bad">{error.message}</Notice> : <Loading />;
  return (
    <>
      <PageHead label="// Public numbers" title="Stats">
        <p className="text-xl">{programmeName(data.name)}. No report details are ever shown.</p>
      </PageHead>
      {!data.enoughData ? (
        <Card>
          <h2 className="text-2xl font-extrabold tracking-tight">Not enough data</h2>
          <p className="text-muted">A forfeit rate appears after {data.minimum} resolved bonds.</p>
        </Card>
      ) : (
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ["Forfeit rate", `${Math.round(data.forfeitRate * 100)}%`],
            ["Resolved", data.resolved],
            ["Refunded", data.refunded],
            ["Forfeited", data.forfeited],
          ].map(([label, value]) => (
            <div key={label} className=" border border-line-strong p-4">
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="font-mono text-5xl font-extrabold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="text-muted">A high forfeit rate can mean a programme marks honest reports as junk.</p>
      <JudgePanel />
    </>
  );
}
