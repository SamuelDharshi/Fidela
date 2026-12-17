"use client";

import { useId, useState } from "react";
import { StartDemo } from "./StartDemo";

const outcomes = [
  { id: "good", label: "Good faith", note: "Refunded, even if the bug is invalid." },
  { id: "junk", label: "Junk", note: "Forfeited to a separate fund." },
  { id: "silence", label: "No reply", note: "Refunded automatically." },
] as const;

type Outcome = (typeof outcomes)[number]["id"];

/** A small calculator for the rules. An illustration only: no payment happens here. */
export function Rules() {
  const [bond, setBond] = useState(5);
  const [outcome, setOutcome] = useState<Outcome>("good");
  const sliderId = useId();
  const back = outcome === "junk" ? 0 : bond;
  const fund = outcome === "junk" ? bond : 0;

  return (
    <section aria-labelledby="rules" className="mx-auto max-w-6xl px-4 py-24">
      <div className="grid gap-10 md:grid-cols-[14rem_1fr]">
        <p className="font-mono text-sm">(03) Try the rules</p>
        <div>
          <h2 id="rules" className="mb-12 text-5xl font-extrabold tracking-tight md:text-7xl">
            Pick a bond. Pick an ending.
          </h2>

          <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
            <div className="space-y-8">
              <div>
                <div className="flex items-baseline justify-between">
                  <label htmlFor={sliderId} className="font-title text-2xl font-bold">
                    Bond size
                  </label>
                  <span className="font-mono text-2xl font-bold">{bond} CKB</span>
                </div>
                <input
                  id={sliderId}
                  type="range"
                  min={1}
                  max={10}
                  value={bond}
                  onChange={(e) => setBond(Number(e.target.value))}
                  aria-valuetext={`${bond} CKB`}
                  className="mt-3 h-11 w-full cursor-pointer accent-accent"
                />
              </div>

              <fieldset>
                <legend className="mb-3 font-title text-2xl font-bold">What the programme does</legend>
                <div className="border border-ink">
                  {outcomes.map((item) => (
                    <label
                      key={item.id}
                      className={`flex min-h-16 cursor-pointer items-center gap-4 border-b border-ink px-4 py-3 last:border-b-0 ${
                        outcome === item.id ? "bg-ink text-paper" : "hover:bg-ink/10"
                      }`}
                    >
                      <input
                        type="radio"
                        name="outcome"
                        value={item.id}
                        checked={outcome === item.id}
                        onChange={() => setOutcome(item.id)}
                        className="size-5 accent-accent"
                      />
                      <span>
                        <span className="block font-title text-xl font-bold">{item.label}</span>
                        <span className="block text-sm opacity-80">{item.note}</span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>

            <div className="flex flex-col gap-4 bg-ink p-6 text-paper">
              <p className="font-mono text-sm">Reporter gets back</p>
              <p
                aria-live="polite"
                className={`font-mono text-7xl leading-none font-bold tabular-nums ${back > 0 ? "text-accent" : "text-paper/40"}`}
              >
                {back}
              </p>
              <dl className="mt-2 space-y-2 border-t border-paper/30 pt-4 font-mono text-sm">
                <div className="flex justify-between">
                  <dt>Programme gets</dt>
                  <dd>0 CKB</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Separate fund gets</dt>
                  <dd>{fund} CKB</dd>
                </div>
              </dl>
              <p className="mt-auto text-sm text-paper/70">An illustration of the rules. No payment happens here.</p>
              <StartDemo label="Start the demo" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
