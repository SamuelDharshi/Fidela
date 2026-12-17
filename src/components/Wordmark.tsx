"use client";

import { useEffect, useRef } from "react";

const LETTERS = "FIDELA".split("");

/**
 * The big name, with a ruler above it. Each letter stretches and thickens near the pointer (or,
 * with no pointer, follows how far you have scrolled), because the font has weight and width axes.
 * The row always fills the full width. Still when you prefer reduced motion.
 */
export function Wordmark() {
  const wrap = useRef<HTMLDivElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const tick = useRef<HTMLSpanElement>(null);
  const spans = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const box = wrap.current!;
    const line = row.current!;
    const mark = tick.current!;
    const letters = spans.current as HTMLSpanElement[];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const now = LETTERS.map(() => ({ wght: 800, wdth: 45 }));
    let pointer: number | null = null;
    let raf = 0;

    const set = (i: number) => {
      letters[i]!.style.fontVariationSettings = `"wght" ${Math.round(now[i]!.wght)}`;
      letters[i]!.style.fontStretch = `${Math.round(now[i]!.wdth)}%`;
    };

    // Size the row so the resting (narrow, bold) word fits its box, with a ceiling on the height.
    const fit = () => {
      now.forEach((n) => ((n.wght = 800), (n.wdth = 45)));
      letters.forEach((_, i) => set(i));
      line.style.transform = "none";
      line.style.fontSize = "100px";
      line.style.fontSize = `${Math.min(480, (100 * box.clientWidth) / line.offsetWidth)}px`;
      line.style.height = `${parseFloat(line.style.fontSize) * 0.72}px`;
    };

    const draw = () => {
      raf = 0;
      const width = box.clientWidth;
      const x = pointer ?? width * (0.5 + 0.45 * Math.sin(window.scrollY / 260));
      let moving = false;
      let nearest = 0;
      let best = Infinity;
      letters.forEach((el, i) => {
        const centre = (el.offsetLeft + el.offsetWidth / 2) * (width / line.offsetWidth);
        const gap = Math.abs(x - centre);
        if (gap < best) [best, nearest] = [gap, i];
        const near = Math.exp(-Math.pow(gap / width / 0.16, 2));
        const goalWght = 260 + 640 * near;
        const goalWdth = 30 + 121 * near;
        now[i]!.wght += (goalWght - now[i]!.wght) * 0.2;
        now[i]!.wdth += (goalWdth - now[i]!.wdth) * 0.2;
        if (Math.abs(goalWght - now[i]!.wght) > 1 || Math.abs(goalWdth - now[i]!.wdth) > 1) moving = true;
        set(i);
      });
      line.style.transform = `scaleX(${width / line.offsetWidth})`;
      mark.style.transform = `translateX(${Math.min(width - 3, Math.max(0, x))}px)`;
      const readout = document.getElementById("axis-readout");
      if (readout) readout.textContent = `${LETTERS[nearest]!} wght ${Math.round(now[nearest]!.wght)} wdth ${Math.round(now[nearest]!.wdth)}`;
      if (moving) raf = requestAnimationFrame(draw);
    };
    const schedule = () => (raf ||= requestAnimationFrame(draw));
    const refit = () => {
      fit();
      if (!reduce) schedule();
    };

    refit();
    document.fonts?.ready.then(refit);
    const observer = new ResizeObserver(refit);
    observer.observe(box);
    if (reduce) return () => observer.disconnect();

    const move = (e: PointerEvent) => {
      pointer = e.clientX - box.getBoundingClientRect().left;
      schedule();
    };
    const leave = () => {
      pointer = null;
      schedule();
    };
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerleave", leave);
    window.addEventListener("scroll", schedule, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerleave", leave);
      window.removeEventListener("scroll", schedule);
    };
  }, []);

  return (
    <div ref={wrap} role="img" aria-label="Fidela" className="relative w-full select-none">
      <div className="relative h-3 border-b border-ink bg-[repeating-linear-gradient(90deg,var(--color-ink)_0_1px,transparent_1px_calc(100%/24))]">
        <span ref={tick} className="absolute bottom-0 left-0 block h-5 w-[3px] bg-accent" />
      </div>
      <div className="overflow-hidden pt-5">
        <div ref={row} aria-hidden className="relative inline-flex origin-left font-flex leading-none whitespace-nowrap">
          {LETTERS.map((letter, i) => (
            <span
              key={i}
              ref={(node) => {
                spans.current[i] = node;
              }}
              className="inline-block"
            >
              {letter}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
