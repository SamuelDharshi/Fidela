"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Reveal } from "./Reveal";
import { StartDemo } from "./StartDemo";

const sizes = [1, 3, 5, 10];
const outcomes = [
  { id: "good", label: "Good faith", note: "Refunded, even if the bug is invalid." },
  { id: "junk", label: "Junk", note: "Forfeited to a separate fund, never the programme." },
  { id: "silence", label: "No reply", note: "Nobody answers in 48 hours. Refunded automatically." },
] as const;
type Outcome = (typeof outcomes)[number]["id"];

/** A big number that counts to its new value. Jumps straight there when motion is reduced. */
function Counter({ value }: { value: number }) {
  const [shown, setShown] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setShown(value);
    const start = performance.now();
    const origin = from.current;
    let frame = requestAnimationFrame(function step(time) {
      const t = Math.min(1, (time - start) / 450);
      const now = origin + (value - origin) * (1 - Math.pow(1 - t, 3));
      from.current = now;
      setShown(now);
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return <>{Math.round(shown)}</>;
}

const Heading = ({ n, children }: { n: number; children: string }) => (
  <h3 className="mb-4 flex items-center gap-3 text-2xl font-extrabold tracking-tight">
    <span className="grid size-7 place-items-center border border-line-strong font-mono text-xs font-bold">{n}</span>
    {children}
  </h3>
);

const Box = ({ on }: { on: boolean }) => (
  <span aria-hidden className={`grid size-5 shrink-0 place-items-center border ${on ? "border-held bg-held text-white" : "border-line-strong bg-bg"}`}>
    {on && (
      <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.4">
        <path d="M2 6.5l2.5 2.5L10 3" />
      </svg>
    )}
  </span>
);

/** A small calculator for the rules. An illustration only: no payment happens here. */
export function Rules() {
  const [bond, setBond] = useState(5);
  const [outcome, setOutcome] = useState<Outcome>("good");
  const group = useId();
  const back = outcome === "junk" ? 0 : bond;
  const fund = outcome === "junk" ? bond : 0;

  return (
    <section aria-labelledby="rules" id="rules" className="mx-auto max-w-[84rem] px-4 pb-24 sm:px-7 md:pb-36">
      <div className="mb-12 grid gap-8 md:grid-cols-[19rem_1fr]">
        <p className="font-mono text-sm">(03) Try the rules</p>
        <Reveal>
          <h2 id="rules" className="text-4xl leading-[1] font-bold tracking-[-0.02em] md:text-6xl">
            Pick a bond.
            <br />
            Pick an ending.
          </h2>
        </Reveal>
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[1fr_24rem]">
        <div className="space-y-12">
          <Reveal>
            <fieldset>
              <legend className="mb-4">
                <Heading n={1}>Pick your bond</Heading>
              </legend>
              <div className="grid grid-cols-2 border border-line-strong sm:grid-cols-4">
                {sizes.map((size) => (
                  <label
                    key={size}
                    className={`flex min-h-16 cursor-pointer items-center gap-3 border-line-strong px-4 font-mono font-bold transition-colors not-last:border-r has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${
                      bond === size ? "bg-dark text-dark-ink" : "hover:bg-ink/10"
                    }`}
                  >
                    <input type="radio" name={`${group}-size`} className="sr-only" checked={bond === size} onChange={() => setBond(size)} />
                    <Box on={bond === size} />
                    {size} CKB
                  </label>
                ))}
              </div>
            </fieldset>
          </Reveal>

          <Reveal>
            <fieldset>
              <legend className="mb-4">
                <Heading n={2}>Choose what the programme does</Heading>
              </legend>
              <div className="border border-line-strong">
                {outcomes.map((item) => (
                  <label
                    key={item.id}
                    className={`flex min-h-20 cursor-pointer items-center gap-4 border-b border-line-strong px-4 py-3 transition-colors last:border-b-0 has-[:focus-visible]:outline-3 has-[:focus-visible]:-outline-offset-3 has-[:focus-visible]:outline-accent ${
                      outcome === item.id ? "bg-dark text-dark-ink" : "hover:bg-ink/10"
                    }`}
                  >
                    <input type="radio" name={`${group}-outcome`} className="sr-only" checked={outcome === item.id} onChange={() => setOutcome(item.id)} />
                    <Box on={outcome === item.id} />
                    <span className="grow">
                      <span className="block text-2xl font-bold tracking-tight">{item.label}</span>
                      <span className="block text-sm opacity-85">{item.note}</span>
                    </span>
                    <span className="font-mono font-bold">{item.id === "junk" ? "0" : bond} back</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </Reveal>
        </div>

        <Reveal delay={150}>
          <div className="flex flex-col gap-3 border border-line-strong bg-dark p-6 text-dark-ink">
            <p className="font-mono text-xs">Reporter gets back (CKB)</p>
            <p aria-live="polite" className={`font-mono text-[7rem] leading-[0.95] font-extrabold tabular-nums ${back > 0 ? "text-accent" : "text-dark-ink/60"}`}>
              <Counter value={back} />
            </p>
            <dl className="mb-3 space-y-1 border-t border-paper/30 pt-4 font-mono text-sm">
              <div className="flex justify-between">
                <dt>Programme gets</dt>
                <dd>0 CKB</dd>
              </div>
              <div className="flex justify-between">
                <dt>Separate fund gets</dt>
                <dd>{fund} CKB</dd>
              </div>
            </dl>
            <StartDemo kind="light" label="Get started" />
            <Link
              href="/how-it-works"
              className="inline-flex min-h-11 items-center justify-center border border-dark-ink px-5 font-mono text-sm font-bold hover:bg-dark-ink hover:text-dark"
            >
              Read how it works
            </Link>
            <p className="font-mono text-xs text-dark-ink/75">An illustration of the rules. No payment happens here.</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
