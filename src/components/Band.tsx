"use client";

import { useEffect, useRef } from "react";

const words = "LOCKED, NOT SPENT • GOOD FAITH GETS IT BACK • ".repeat(4);

/** A band of type that slides only while you scroll, so nothing moves on its own. */
export function Band() {
  const line = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const move = () => (line.current!.style.transform = `translateX(${-(window.scrollY % 4000) * 0.4}px)`);
    move();
    window.addEventListener("scroll", move, { passive: true });
    return () => window.removeEventListener("scroll", move);
  }, []);
  return (
    <div aria-hidden className="overflow-hidden border-y border-ink bg-accent py-3">
      <p ref={line} className="font-title text-4xl font-extrabold whitespace-nowrap md:text-6xl">
        {words}
      </p>
    </div>
  );
}
