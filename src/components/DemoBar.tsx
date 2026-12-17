"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { usePoll } from "./api";
import { type Demo, doneEndings, ENDINGS, type InboxData, readDemo } from "./demo";

/** A guide that stays at the top while a visitor tries the demo: always says the next step. */
export function DemoBar() {
  const [demo, setDemo] = useState<Demo | null>(null);
  const path = usePathname();
  useEffect(() => {
    const read = () => setDemo(readDemo());
    read();
    window.addEventListener("fidela.demo", read);
    return () => window.removeEventListener("fidela.demo", read);
  }, [path]);
  const { data } = usePoll<InboxData>(demo ? "/api/inbox" : null);
  if (!demo || !data || data.slug !== demo.slug || path === "/demo") return null;

  const done = doneEndings(data);
  const next = ENDINGS.find((e) => !done.has(e.id));
  const held = data.pending.some((b) => b.state === "HELD");
  let step = { text: `Lock a bond for “${next?.title}”.`, href: `/p/${demo.slug}`, action: "Go to the reporter page" };
  // Don't skip past the moment the reporter learns the outcome.
  const unseen = demo.lastBond !== undefined && demo.lastBond !== demo.seenBond && data.pending.length === 0;
  if (unseen && path !== `/b/${demo.lastBond}`) {
    step = { text: "Decided. Now see what the reporter sees.", href: `/b/${demo.lastBond}`, action: "See the result" };
  } else if (!next) step = { text: "You've seen all three endings.", href: `/stats/${demo.slug}`, action: "See the public numbers" };
  else if (data.pending.length > 0) {
    const onBond = path.startsWith("/b/");
    if (next.id === "TIMEOUT") step = { text: "Do nothing and watch the countdown.", href: `/b/${demo.lastBond}`, action: "Watch the bond" };
    else if (!held) step = { text: "Waiting for the payment node…", href: `/b/${demo.lastBond}`, action: "Watch the bond" };
    else if (path === "/inbox") step = { text: `Choose “${next.title}” on the pending bond.`, href: "", action: "" };
    else step = { text: onBond ? "Copy the receipt code, then open the inbox." : "Now act as the programme.", href: "/inbox", action: "Open the inbox" };
  }

  return (
    <aside aria-label="Demo guide" className="border-b border-ink bg-ink text-paper">
      <div className="mx-auto flex max-w-[84rem] flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2 font-mono text-sm sm:px-7">
        <Link href="/demo" className="font-bold underline">
          {ENDINGS.length - ENDINGS.filter((e) => !done.has(e.id)).length}/{ENDINGS.length} endings
        </Link>
        <span aria-live="polite">{step.text}</span>
        {step.href && step.href !== path && (
          <Link href={step.href} className="ml-auto inline-flex min-h-9 items-center font-bold underline">
            {step.action} →
          </Link>
        )}
      </div>
    </aside>
  );
}
