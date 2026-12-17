"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { readDemo } from "@/components/demo";
import { JudgePanel } from "@/components/JudgePanel";
import { StartDemo } from "@/components/StartDemo";
import { Loading, PageHead } from "@/components/ui";

/** Sends you to the public numbers of the programme this browser knows, if there is one. */
export default function StatsIndex() {
  const router = useRouter();
  const [none, setNone] = useState(false);
  useEffect(() => {
    const demo = readDemo();
    if (demo) router.replace(`/stats/${demo.slug}`);
    else setNone(true);
  }, [router]);
  if (!none) return <Loading />;
  return (
    <>
      <PageHead label="// Stats" title="Public numbers" />
      <p>Every programme has its own public numbers. Start a programme to see yours.</p>
      <StartDemo />
      <Link href="/how-it-works" className="underline">
        How it works
      </Link>
      <JudgePanel />
    </>
  );
}
