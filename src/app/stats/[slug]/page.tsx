"use client";

import { useParams } from "next/navigation";
import { usePoll } from "@/components/api";
import { Card, Loading, Notice } from "@/components/ui";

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
      <div>
        <h1 className="text-2xl font-bold">Public numbers</h1>
        <p className="text-muted">{data.name}. No report details are ever shown.</p>
      </div>
      {!data.enoughData ? (
        <Card>
          <h2 className="text-lg font-bold">Not enough data</h2>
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
            <div key={label} className="rounded-sm border border-line bg-white/50 p-4">
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="text-2xl font-bold">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="text-muted">A high forfeit rate can mean a programme marks honest reports as junk.</p>
    </>
  );
}
