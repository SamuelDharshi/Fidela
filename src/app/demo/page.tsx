"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { usePoll } from "@/components/api";
import { type Demo, doneEndings, ENDINGS, type InboxData, readDemo, writeDemo } from "@/components/demo";
import { StartDemo } from "@/components/StartDemo";
import { buttonClass, Card, DemoLabel, Loading, Notice } from "@/components/ui";

export default function DemoPage() {
  const [demo, setDemo] = useState<Demo | null | undefined>(undefined);
  useEffect(() => {
    const read = () => setDemo(readDemo());
    read();
    window.addEventListener("fidela.demo", read);
    return () => window.removeEventListener("fidela.demo", read);
  }, []);
  const { data, error } = usePoll<InboxData>(demo ? "/api/inbox" : null);

  if (demo === undefined) return <Loading />;
  if (!demo || error?.status === 401 || (data && data.slug !== demo.slug)) {
    return (
      <Card>
        <h1 className="mb-3 text-2xl font-bold">Try the demo</h1>
        <p className="mb-4">You&apos;ll play both the reporter and the programme.</p>
        <StartDemo label="Start a demo" />
      </Card>
    );
  }
  const done = data ? doneEndings(data) : new Set<string>();
  return (
    <>
      <div className="space-y-2">
        <DemoLabel />
        <h1 className="text-2xl font-bold">Your demo programme is ready</h1>
        <p>
          You play both sides: the <strong>reporter</strong> who locks a bond, and the <strong>programme</strong> that
          decides. The keys for your demo stay in this browser.
        </p>
      </div>
      {error && <Notice tone="bad">{error.message}</Notice>}
      <ol className="space-y-3">
        {ENDINGS.map((ending, i) => (
          <li key={ending.id}>
            <Card>
              <h2 className="text-lg font-bold">
                {i + 1}. {ending.title} {done.has(ending.id) && <span className="text-safe">✓ Done</span>}
              </h2>
              <p className="text-muted">{ending.how}</p>
            </Card>
          </li>
        ))}
      </ol>
      <div className="flex flex-wrap gap-3">
        <Link href={`/p/${demo.slug}`} className={buttonClass()}>
          Open the reporter page
        </Link>
        <Link href="/inbox" className={buttonClass("plain")}>
          Open the programme inbox
        </Link>
        <button type="button" className="min-h-11 underline" onClick={() => writeDemo(null)}>
          End demo
        </button>
      </div>
    </>
  );
}
