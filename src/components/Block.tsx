"use client";

import { useEffect, useRef, useState } from "react";

const faces = [
  { title: "Locked", tag: "5 CKB", text: "Held, not spent.", tone: "bg-paper text-ink" },
  { title: "Good faith", tag: "Refunded", text: "Even if the bug is invalid.", tone: "bg-safe text-paper" },
  { title: "Junk", tag: "Forfeited", text: "To a separate fund, never the programme.", tone: "bg-accent text-ink" },
  { title: "No reply", tag: "48 h", text: "Refunded automatically.", tone: "bg-ink text-paper border-paper!" },
];

/** A real 3D block that turns as you scroll: one bond, and the three ways it can end. */
export function Block() {
  const section = useRef<HTMLElement>(null);
  const cube = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const draw = () => {
      frame = 0;
      const box = section.current!.getBoundingClientRect();
      const progress = Math.min(1, Math.max(0, -box.top / (box.height - window.innerHeight)));
      const turn = progress * (faces.length - 1);
      cube.current!.style.transform = `translateZ(calc(var(--size) / -2)) rotateX(-14deg) rotateY(${-90 * turn - 24}deg)`;
      setActive(Math.round(turn));
    };
    const onScroll = () => (frame ||= requestAnimationFrame(draw));
    draw();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <section ref={section} aria-labelledby="endings" className="bg-ink text-paper motion-safe:h-[320vh]">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-center gap-10 px-4 py-20 motion-safe:sticky motion-safe:top-0 motion-safe:h-screen md:flex-row md:justify-between">
        <div className="md:w-1/2">
          <p className="mb-3 font-mono text-sm">(02) One bond</p>
          <h2 id="endings" className="text-5xl font-extrabold tracking-tight md:text-7xl">
            Three endings.
          </h2>
          <ol className="mt-8">
            {faces.slice(1).map((face, i) => (
              <li
                key={face.title}
                className={`border-t border-paper/30 py-3 transition-colors ${active === i + 1 ? "text-accent" : ""}`}
              >
                <span className="font-title text-2xl font-bold">{face.title}</span>
                <span className="block text-paper/80">{face.text}</span>
              </li>
            ))}
          </ol>
        </div>

        {/* Decorative: the list beside it says the same thing. */}
        <div aria-hidden className="scene motion-reduce:hidden md:mr-16">
          <div ref={cube} className="cube" style={{ transform: "translateZ(calc(var(--size) / -2)) rotateX(-14deg) rotateY(-24deg)" }}>
            {faces.map((face, i) => (
              <div
                key={face.title}
                className={`face ${face.tone}`}
                style={{ transform: `rotateY(${90 * i}deg) translateZ(calc(var(--size) / 2))` }}
              >
                <span className="font-mono text-sm">{face.tag}</span>
                <span className="font-serif text-6xl italic leading-none">{face.title}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
