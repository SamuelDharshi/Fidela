"use client";

import { type ReactNode, useEffect, useRef } from "react";

/** Slides its content up and fades it in the first time it scrolls into view. */
export function Reveal({ children, className = "", delay = 0, role }: { children: ReactNode; className?: string; delay?: number; role?: string }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = el.current!;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return void node.setAttribute("data-in", "");
    const watcher = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        node.setAttribute("data-in", "");
        watcher.disconnect();
      },
      { threshold: 0.15 },
    );
    watcher.observe(node);
    return () => watcher.disconnect();
  }, []);
  return (
    <div ref={el} role={role} className={`reveal ${className}`} style={{ transitionDelay: `${delay}ms` }}>
      {children}
    </div>
  );
}
