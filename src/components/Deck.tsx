"use client";

import Link from "next/link";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { Dither } from "./Dither";
import { Logo } from "./Logo";
import { StartDemo } from "./StartDemo";

/** Content that fades up one after another when its slide appears. `n` is its place in the order. */
const Step = ({ n, className = "", li = false, children }: { n: number; className?: string; li?: boolean; children: ReactNode }) => {
  const Tag = li ? "li" : "div";
  return (
    <Tag className={`step ${className}`} style={{ "--i": n } as React.CSSProperties}>
      {children}
    </Tag>
  );
};

const Title = ({ children }: { children: ReactNode }) => (
  <h2 className="max-w-5xl text-4xl leading-[0.98] font-extrabold tracking-[-0.04em] sm:text-6xl md:text-8xl">{children}</h2>
);

const Box = ({ x, y, w, h, title, sub, green = false }: { x: number; y: number; w: number; h: number; title: string; sub?: string; green?: boolean }) => (
  <g>
    <rect x={x} y={y} width={w} height={h} fill={green ? "#00643d" : "none"} stroke="#eef4ef" strokeOpacity={green ? 0 : 0.7} />
    <text x={x + w / 2} y={y + (sub ? h / 2 - 3 : h / 2 + 5)} textAnchor="middle" fill="#fff" fontSize="15" fontWeight="700">
      {title}
    </text>
    {sub && (
      <text x={x + w / 2} y={y + h / 2 + 16} textAnchor="middle" fill="#cfe0d4" fontSize="11">
        {sub}
      </text>
    )}
  </g>
);

const Line = ({ d, i }: { d: string; i: number }) => (
  <path d={d} className="draw" pathLength={1} style={{ "--i": i } as React.CSSProperties} fill="none" stroke="#8ee6b4" strokeWidth="2" />
);

function Architecture() {
  return (
    <svg viewBox="0 0 1100 470" role="img" aria-label="Architecture: browsers talk to the web app, which writes to a database. One worker reads the database and is the only thing that talks to the two Fiber nodes, which settle on the CKB testnet." className="mx-auto max-h-[46svh] w-full">
      <Line i={1} d="M230,70 C275,70 275,190 320,200" />
      <Line i={2} d="M230,350 C275,350 275,230 320,220" />
      <Line i={3} d="M420,260 L420,320" />
      <Line i={4} d="M610,230 C560,300 560,345 520,350" />
      <Line i={5} d="M810,190 C850,190 850,100 880,100" />
      <Line i={6} d="M810,230 C850,230 850,320 880,320" />
      <Line i={7} d="M975,130 L975,290" />
      <Line i={8} d="M975,350 L975,400" />
      <Box x={30} y={40} w={200} h={60} title="Reporter browser" sub="lock, receipt code" />
      <Box x={30} y={320} w={200} h={60} title="Programme browser" sub="decide, keeps its secrets" />
      <Box x={320} y={150} w={200} h={110} title="Web app" sub="records intent only" green />
      <Box x={320} y={320} w={200} h={60} title="SQLite" sub="bonds and events" />
      <Box x={610} y={150} w={200} h={110} title="Worker" sub="the only caller of the nodes" green />
      <Box x={880} y={70} w={190} h={60} title="Reporter node" sub="pays the bond" />
      <Box x={880} y={290} w={190} h={60} title="Fund node" sub="holds, cancels, settles" />
      <Box x={610} y={400} w={460} h={46} title="CKB testnet" />
    </svg>
  );
}

function Hold() {
  return (
    <div className="grid items-center gap-4 md:grid-cols-[1fr_auto_1fr]">
      <Step n={1} className="border border-line p-6">
        <p className="font-mono text-xs tracking-widest uppercase">Payment is</p>
        <p className="text-4xl font-extrabold">HELD</p>
        <p className="mt-2 text-muted">Locked on the way. Not spent.</p>
      </Step>
      <Step n={2} className="font-mono text-3xl max-md:text-center">
        →
      </Step>
      <div className="grid gap-4">
        <Step n={3} className="bg-forest p-5 text-white">
          <p className="text-2xl font-extrabold">Cancel → refund</p>
          <p className="text-sm text-white/80">Good faith, or no reply in 48 hours.</p>
        </Step>
        <Step n={4} className="bg-forest p-5 text-white">
          <p className="text-2xl font-extrabold">Settle with a secret → forfeit</p>
          <p className="text-sm text-white/80">Junk. Only the programme holds the secret.</p>
        </Step>
      </div>
    </div>
  );
}

const slides: { label: string; body: ReactNode; green?: boolean }[] = [
  {
    label: "Use case",
    body: (
      <>
        <Step n={0}>
          <Title>The use case: a first report from a stranger.</Title>
        </Step>
        <div className="mt-8 grid max-w-6xl gap-4 md:grid-cols-3">
          <Step n={1} className="border border-line p-5">
            <p className="font-mono text-xs tracking-widest uppercase">Who it is for</p>
            <p className="mt-2 text-xl font-bold">Bug bounty programmes and the people who report to them.</p>
            <p className="mt-2 text-muted">Programmes drown in reports. Honest first-timers want a fair hearing.</p>
          </Step>
          <Step n={2} className="border border-line p-5">
            <p className="font-mono text-xs tracking-widest uppercase">The moment</p>
            <p className="mt-2 text-xl font-bold">Someone new sends a report. Real or junk?</p>
            <p className="mt-2 text-muted">Today you read all of it, or ignore it and risk missing a real bug.</p>
          </Step>
          <Step n={3} className="bg-forest p-5 text-white">
            <p className="font-mono text-xs tracking-widest uppercase">With Fidela</p>
            <p className="mt-2 text-xl font-bold">The reporter locks 5 CKB and pastes a receipt code.</p>
            <p className="mt-2 text-white/80">The programme sees a held bond and can open the report first.</p>
          </Step>
        </div>
        <ol className="mt-6 grid max-w-6xl gap-3 font-mono text-sm md:grid-cols-3">
          {[
            ["Honest, even if wrong", "Good faith: the bond is refunded."],
            ["Junk", "A reason is given. The bond goes to a separate fund, never to the programme."],
            ["No reply", "Refunded automatically after 48 hours."],
          ].map(([head, text], i) => (
            <Step li key={head} n={i + 4} className="border-l-4 border-white pl-4">
              <span className="block font-bold">{head}</span>
              {text}
            </Step>
          ))}
        </ol>
      </>
    ),
    green: true,
  },
  {
    label: "Problem: spam",
    green: true,
    body: (
      <>
        <Step n={0}>
          <p className="font-mono text-sm tracking-widest uppercase">Problem 1 of 3</p>
        </Step>
        <Step n={1}>
          <Title>Free to report means free to spam.</Title>
        </Step>
        <Step n={2}>
          <p className="mt-10 max-w-3xl border-l-4 border-white pl-5 text-2xl">Programmes read a lot of made-up, copied and empty reports, and every one costs real time.</p>
        </Step>
      </>
    ),
  },
  {
    label: "Problem: fees",
    green: false,
    body: (
      <>
        <Step n={0}>
          <p className="font-mono text-sm tracking-widest uppercase">Problem 2 of 3</p>
        </Step>
        <Step n={1}>
          <Title>A fee punishes honest first-timers too.</Title>
        </Step>
        <Step n={2}>
          <p className="mt-10 max-w-3xl border-l-4 border-white pl-5 text-2xl">Anything that stops the spammer also stops the person who found a real bug.</p>
        </Step>
      </>
    ),
  },
  {
    label: "Problem: no signal",
    green: true,
    body: (
      <>
        <Step n={0}>
          <p className="font-mono text-sm tracking-widest uppercase">Problem 3 of 3</p>
        </Step>
        <Step n={1}>
          <Title>No way to tell them apart before reading.</Title>
        </Step>
        <Step n={2}>
          <p className="mt-10 max-w-3xl border-l-4 border-white pl-5 text-2xl">By the time you know a report is junk, you have already spent the time.</p>
        </Step>
      </>
    ),
  },
  {
    label: "The solution",
    body: (
      <>
        <Step n={0}>
          <Title>A deposit, not a fee.</Title>
        </Step>
        <Step n={1}>
          <p className="mt-8 max-w-3xl text-xl">
            A first-time reporter locks a small bond (5 test CKB). It is <strong>locked, not spent</strong>. The programme decides what happens to it.
          </p>
        </Step>
        <ul className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            ["Good faith", "Refunded, even if the bug is invalid."],
            ["Junk", "To a separate fund. Never the programme."],
            ["No reply", "Refunded automatically after 48 hours."],
          ].map(([name, text], i) => (
            <Step li key={name} n={i + 2} className="border border-line p-5">
              <p className="text-3xl font-extrabold">{name}</p>
              <p className="mt-2 text-muted">{text}</p>
            </Step>
          ))}
        </ul>
      </>
    ),
  },
  {
    label: "Fidela",
    green: true,
    body: (
      <>
        <Step n={0}>
          <div className="flex items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="" width={72} height={72} className="rounded-2xl" />
            <Logo className="text-4xl" />
          </div>
        </Step>
        <Step n={1}>
          <h1 className="mt-8 text-5xl leading-[0.92] font-extrabold tracking-[-0.04em] uppercase sm:text-7xl md:text-[8rem]">
            Honesty
            <br />
            pays back.
          </h1>
        </Step>
        <Step n={2}>
          <p className="mt-8 max-w-2xl text-xl">A deposit you get back for being honest, not for being right.</p>
        </Step>
      </>
    ),
  },
  {
    label: "What it is",
    body: (
      <>
        <Step n={0}>
          <Title>A small bond that stays locked, never spent.</Title>
        </Step>
        <ul className="mt-10 grid max-w-4xl gap-3 text-xl">
          {[
            "A first-time reporter locks a small refundable bond (5 CKB) and gets a receipt code.",
            "They paste the code into the programme's own private report. Fidela never sees the bug.",
            "The programme chooses: good faith is refunded, junk goes to a separate fund, silence refunds on its own.",
            "Built on the Fiber Network on Nervos CKB. Every status comes from the payment network.",
          ].map((line, i) => (
            <Step li key={line} n={i + 1} className="border-l-4 border-white pl-4">
              {line}
            </Step>
          ))}
        </ul>
      </>
    ),
  },
  {
    label: "How it works",
    green: true,
    body: (
      <>
        <Step n={0}>
          <Title>Lock. Report. Decide.</Title>
        </Step>
        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {(
            [
              ["01 Lock", "The reporter locks the bond and gets a receipt code.", "rings"],
              ["02 Report", "The code goes in the programme's own private report. Fidela never sees the bug.", "bits"],
              ["03 Decide", "Good faith refunds. Junk forfeits. Silence refunds.", "waves"],
            ] as const
          ).map(([name, text, art], i) => (
            <Step li key={name} n={i + 1} className="border border-white/30 p-4">
              <div className="mb-4 h-32 overflow-hidden rounded-[3px] bg-black/40">
                <Dither variant={art} />
              </div>
              <p className="font-mono text-sm">{name}</p>
              <p className="mt-2 text-xl">{text}</p>
            </Step>
          ))}
        </ol>
      </>
    ),
  },
  {
    label: "Architecture",
    green: true,
    body: (
      <>
        <Step n={0}>
          <h2 className="mb-2 text-3xl font-extrabold tracking-tight md:text-5xl">One worker moves the money.</h2>
        </Step>
        <Step n={1}>
          <Architecture />
        </Step>
        <Step n={9}>
          <p className="mt-1 max-w-4xl font-mono text-xs text-white/80">
            The web app only records intent. The worker reads the node first, then acts. The nodes sit on a private network and are never exposed to the internet.
          </p>
        </Step>
      </>
    ),
  },
  {
    label: "Why Fiber",
    green: true,
    body: (
      <>
        <Step n={0}>
          <Title>A hold is a bond.</Title>
        </Step>
        <div className="mt-10">
          <Hold />
        </div>
        <Step n={5}>
          <p className="mt-8 max-w-3xl text-lg">A Fiber hold invoice locks a payment without completing it. The receiver then cancels it or settles it. No card, no chargeback, no account per programme.</p>
        </Step>
      </>
    ),
  },
  {
    label: "What we ran",
    body: (
      <>
        <Step n={0}>
          <Title>Run, not just written.</Title>
        </Step>
        <ul className="mt-10 grid gap-8 md:grid-cols-3">
          {[
            ["6 / 6", "payment scenarios passed on CKB testnet"],
            ["19", "tests of the bond rules"],
            ["3", "endings played end to end, phone and desktop, with an accessibility scan"],
          ].map(([figure, text], i) => (
            <Step li key={figure} n={i + 1} className="border-t border-line pt-4">
              <p className="font-mono text-6xl font-extrabold text-teal md:text-7xl">{figure}</p>
              <p className="mt-3 text-lg">{text}</p>
            </Step>
          ))}
        </ul>
      </>
    ),
  },
  {
    label: "What we learned",
    body: (
      <>
        <Step n={0}>
          <Title>Holds need one status and one deadline.</Title>
        </Step>
        <ul className="mt-10 grid max-w-4xl gap-3 text-lg">
          {[
            "A hold is spread over an invoice, a payment and a channel. Their statuses and clocks disagree.",
            "A 16-hour hold was still held at 18 hours. We could not find out why from the node.",
            "Our proposal: one hold object, one enforced deadline, push events. Details in FEEDBACK.md.",
          ].map((line, i) => (
            <Step li key={line} n={i + 1} className="border-l-4 border-teal pl-4">
              {line}
            </Step>
          ))}
        </ul>
      </>
    ),
  },
  {
    label: "Try it",
    green: true,
    body: (
      <>
        <Step n={0}>
          <Title>See all three endings in three minutes.</Title>
        </Step>
        <Step n={1}>
          <div className="mt-10 flex flex-wrap items-start gap-4">
            <StartDemo kind="light" label="Try it now" />
            <Link href="/how-it-works" className="inline-flex min-h-11 items-center border border-white px-5 font-mono text-sm font-bold hover:bg-white hover:text-black">
              Read how it works
            </Link>
          </div>
        </Step>
      </>
    ),
  },
];

/** A slide deck: arrow keys, swipe, dots and fullscreen. Each slide animates in. */
export function Deck() {
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const root = useRef<HTMLDivElement>(null);
  const touch = useRef<number | null>(null);

  const go = useCallback((to: number) => {
    setIndex((now) => {
      const next = Math.min(slides.length - 1, Math.max(0, to));
      if (next !== now) setDir(next > now ? 1 : -1);
      return next;
    });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;
      if (["ArrowRight", "ArrowDown", "PageDown", " "].includes(e.key)) (e.preventDefault(), go(index + 1));
      else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(e.key)) (e.preventDefault(), go(index - 1));
      else if (e.key === "Home") go(0);
      else if (e.key === "End") go(slides.length - 1);
      else if (e.key === "f" || e.key === "F") toggleFullscreen();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, go]);

  function toggleFullscreen() {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void root.current?.requestFullscreen?.();
  }

  const slide = slides[index]!;
  return (
    <div
      ref={root}
      role="region"
      aria-roledescription="carousel"
      aria-label="Pitch deck"
      onTouchStart={(e) => (touch.current = e.touches[0]?.clientX ?? null)}
      onTouchEnd={(e) => {
        const start = touch.current;
        const end = e.changedTouches[0]?.clientX;
        if (start !== null && end !== undefined && Math.abs(end - start) > 50) go(index + (end < start ? 1 : -1));
        touch.current = null;
      }}
      className="relative flex h-[calc(100svh-3.5rem)] min-h-[34rem] flex-col overflow-hidden bg-paper"
    >
      <div
        key={index}
        role="group"
        aria-roledescription="slide"
        aria-label={`${index + 1} of ${slides.length}: ${slide.label}`}
        tabIndex={0}
        className={`deck-slide ${dir === 1 ? "deck-from-right" : "deck-from-left"} relative isolate flex flex-1 flex-col justify-center overflow-y-auto px-4 py-10 sm:px-10 ${slide.green ? "bg-forest text-white" : ""}`}
      >
        {/* The same green dotted art as the landing page, fading in from the right. Decorative. */}
        {!["Architecture", "What we ran", "Why Fiber"].includes(slide.label) && (
          <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 -z-10 w-[55%] opacity-60 [mask-image:linear-gradient(90deg,transparent,black_55%)]">
            <Dither variant={(["smoke", "waves", "rings", "bits"] as const)[index % 4]!} tone="light" />
          </div>
        )}
        <div className="mx-auto w-full max-w-[84rem]">
          <p className="mb-6 font-mono text-xs tracking-[0.14em] uppercase">
            ({String(index + 1).padStart(2, "0")}) {slide.label}
          </p>
          {slide.body}
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-line bg-paper px-4 py-2 sm:px-10">
        <button type="button" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous slide" className="min-h-11 min-w-11 border border-line font-mono disabled:opacity-30">
          ←
        </button>
        <div className="flex flex-wrap items-center justify-center gap-1">
          {slides.map((s, i) => (
            <button key={s.label} type="button" onClick={() => go(i)} aria-label={`Go to slide ${i + 1}: ${s.label}`} aria-current={i === index} className="grid size-6 place-items-center">
              <span className={`block h-2 transition-all ${i === index ? "w-6 bg-teal" : "w-2 bg-ink/40"}`} />
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={toggleFullscreen} className="hidden min-h-11 border border-line px-3 font-mono text-xs sm:block">
            Fullscreen (F)
          </button>
          <button type="button" onClick={() => go(index + 1)} disabled={index === slides.length - 1} aria-label="Next slide" className="min-h-11 min-w-11 border border-line font-mono disabled:opacity-30">
            →
          </button>
        </div>
      </div>
    </div>
  );
}
