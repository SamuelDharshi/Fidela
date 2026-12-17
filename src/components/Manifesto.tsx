"use client";

import { useEffect, useRef } from "react";

// Words between stars are the red italic ones.
const TEXT =
  "A bug report should cost nothing when it is *honest*. So each bond is a small deposit that stays *locked*, never spent. Good faith gets it *back*, even if the bug turns out to be wrong. Junk loses it to a separate fund, and silence *refunds*. No dead weight. Just a deposit with a *pulse*.";

const words = TEXT.split(" ").map((word) => ({ word: word.replaceAll("*", ""), accent: word.includes("*") }));

/** Big text on black that lights up word by word as you scroll through it. */
export function Manifesto() {
  const block = useRef<HTMLParagraphElement>(null);
  const spans = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const draw = () => {
      frame = 0;
      const box = block.current!.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, (window.innerHeight * 0.8 - box.top) / (box.height + window.innerHeight * 0.1)));
      spans.current.forEach((span, i) => {
        if (!span) return;
        const lit = Math.min(1, Math.max(0, progress * (words.length + 6) - i));
        // Red words stay full strength so they always read clearly.
        if (!words[i]?.accent) span.style.opacity = String(0.42 + 0.58 * lit);
      });
    };
    const schedule = () => (frame ||= requestAnimationFrame(draw));
    draw();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);

  return (
    <section aria-labelledby="manifesto" className="bg-ink text-paper">
      <div className="mx-auto grid max-w-[84rem] gap-8 px-4 py-24 sm:px-7 md:grid-cols-[19rem_1fr] md:py-36">
        <p id="manifesto" className="font-mono text-sm">
          (01) Manifesto
        </p>
        <p ref={block} className="text-[2.1rem] leading-[1.08] font-medium tracking-[-0.035em] md:text-[3.6rem]">
          {words.map(({ word, accent }, i) => (
            <span
              key={i}
              ref={(node) => {
                spans.current[i] = node;
              }}
              className={accent ? "font-serif text-[1.12em] font-normal tracking-normal text-accent italic" : ""}
            >
              {word}{" "}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
