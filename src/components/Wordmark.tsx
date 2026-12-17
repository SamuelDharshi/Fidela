"use client";

import { useEffect, useRef } from "react";

const LETTERS = "FIDELA".split("");

/**
 * The big name. Each letter's weight and width shift as you scroll, because the title font is a
 * variable font. Still when you prefer reduced motion.
 */
export function Wordmark({ className = "fill-ink", y = 268 }: { className?: string; y?: number }) {
  const spans = useRef<(SVGTSpanElement | null)[]>([]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const draw = () => {
      frame = 0;
      const progress = Math.min(1.5, window.scrollY / (window.innerHeight * 0.8));
      spans.current.forEach((span, i) => {
        if (!span) return;
        const wave = 0.5 + 0.5 * Math.sin(progress * Math.PI * 2 + i * 1.1);
        span.style.fontVariationSettings = `"wght" ${Math.round(300 + 500 * wave)}, "wdth" ${Math.round(75 + 25 * wave)}`;
      });
    };
    const onScroll = () => (frame ||= requestAnimationFrame(draw));
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <svg aria-hidden viewBox="0 0 1000 280" className="block w-full">
      <text
        x="0"
        y={y}
        textLength="1000"
        lengthAdjust="spacingAndGlyphs"
        className={`${className} font-title`}
        style={{ fontSize: 350, fontWeight: 800 }}
      >
        {LETTERS.map((letter, i) => (
          <tspan
            key={i}
            ref={(node) => {
              spans.current[i] = node;
            }}
          >
            {letter}
          </tspan>
        ))}
      </text>
    </svg>
  );
}
