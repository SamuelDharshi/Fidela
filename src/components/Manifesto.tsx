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
        if (!words[i]?.accent) span.style.opacity = String(0.62 + 0.38 * lit);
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
    <section aria-labelledby="manifesto" className="bg-dark text-dark-ink">
      <div className="mx-auto grid max-w-[84rem] gap-8 px-4 py-20 sm:px-7 md:grid-cols-[19rem_1fr] md:py-28">
        <p id="manifesto" className="label text-dark-ink/80!">
          {"// Manifesto"}
        </p>
        <p ref={block} className="max-w-3xl text-[1.35rem] leading-[1.3] font-medium tracking-[-0.015em] md:text-[2rem]">
          {words.map(({ word, accent }, i) => (
            <span
              key={i}
              ref={(node) => {
                spans.current[i] = node;
              }}
              className={accent ? "rounded-[2px] bg-held px-1 text-white" : ""}
            >
              {word}{" "}
            </span>
          ))}
        </p>
      </div>
    </section>
  );
}
