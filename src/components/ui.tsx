"use client";

import { type ButtonHTMLAttributes, type ReactNode, useEffect, useState } from "react";

const buttonStyles = {
  primary: "bg-ink text-bg hover:bg-refunded hover:text-white",
  plain: "border border-line-strong bg-transparent text-ink hover:bg-bg-2",
  danger: "bg-forfeited text-white hover:bg-[#8f1217]",
  light: "bg-white text-black hover:bg-refunded hover:text-white",
};

export const buttonClass = (kind: keyof typeof buttonStyles = "primary") =>
  `inline-flex min-h-11 touch-manipulation items-center justify-center rounded-[3px] px-5 py-2 font-mono text-[13px] font-bold disabled:cursor-not-allowed disabled:opacity-60 ${buttonStyles[kind]}`;

export function Button({ kind, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: keyof typeof buttonStyles }) {
  return <button type="button" className={`${buttonClass(kind)} ${className}`} {...props} />;
}

export const Card = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <section className={`rounded-[3px] border border-line bg-surface p-5 sm:p-6 ${className}`}>{children}</section>
);

// Every status pairs a colour with an icon and words, so colour is never the only signal.
const tones = {
  info: { bar: "border-l-line-strong", chip: "bg-bg-2 text-ink", glyph: "i" },
  safe: { bar: "border-l-refunded", chip: "bg-refunded text-white", glyph: "✓" },
  warn: { bar: "border-l-held", chip: "bg-held text-white", glyph: "!" },
  bad: { bar: "border-l-forfeited", chip: "bg-forfeited text-white", glyph: "×" },
};

/** Errors are announced to screen readers at once; everything else politely. */
export const Notice = ({ tone = "info", children }: { tone?: keyof typeof tones; children: ReactNode }) => (
  <div role={tone === "bad" ? "alert" : "status"} className={`flex gap-3 rounded-[3px] border border-l-4 border-line bg-surface p-4 ${tones[tone].bar}`}>
    <span aria-hidden className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-[2px] font-mono text-xs font-bold ${tones[tone].chip}`}>
      {tones[tone].glyph}
    </span>
    <div className="min-w-0">{children}</div>
  </div>
);

const pills: Record<string, { word: string; cls: string; glyph: string }> = {
  HELD: { word: "Held", cls: "bg-held text-white", glyph: "●" },
  LOCKING: { word: "Locking", cls: "bg-bg-2 text-ink border border-line-strong", glyph: "…" },
  CREATED: { word: "Locking", cls: "bg-bg-2 text-ink border border-line-strong", glyph: "…" },
  REFUNDING: { word: "Refunding", cls: "bg-refunded text-white", glyph: "↩" },
  REFUNDED: { word: "Refunded", cls: "bg-refunded text-white", glyph: "↩" },
  FORFEITING: { word: "Forfeiting", cls: "bg-forfeited text-white", glyph: "×" },
  FORFEITED: { word: "Forfeited", cls: "bg-forfeited text-white", glyph: "×" },
  FAILED: { word: "Not locked", cls: "bg-bg-2 text-ink border border-line-strong", glyph: "×" },
};

/** A status as a word, an icon and a colour. Always a word and an icon, never colour alone. */
export function StatusPill({ state }: { state: string }) {
  const pill = pills[state] ?? pills.LOCKING!;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-[3px] px-2 py-0.5 font-mono text-[11px] font-bold tracking-[0.12em] uppercase ${pill.cls}`}>
      <span aria-hidden>{pill.glyph}</span>
      {pill.word}
    </span>
  );
}

export const Loading = ({ label = "Loading…" }: { label?: string }) => (
  <p role="status" className="flex items-center gap-2 text-muted">
    <span aria-hidden className="size-4 rounded-full border-2 border-line border-t-safe motion-safe:animate-spin" />
    {label}
  </p>
);

export const NodeOffline = () => (
  <Notice tone="warn">
    <strong>Payment node unreachable.</strong> What you see is the last status it confirmed. It will update when the node
    is back.
  </Notice>
);

export function CopyButton({ value, label = "Copy" }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      kind="plain"
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }}
    >
      <span aria-live="polite">{copied ? "Copied" : label}</span>
    </Button>
  );
}

export const ckb = (shannons: number) => `${shannons / 100_000_000} test CKB`;

export function duration(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000));
  const hours = Math.floor(s / 3600);
  const minutes = Math.floor((s % 3600) / 60);
  if (hours) return `${hours} h ${minutes} min`;
  return `${minutes}:${String(s % 60).padStart(2, "0")}`;
}

/** Counts down using the server's clock, so a wrong device clock doesn't mislead. */
export function Countdown({ deadlineAt, serverTime }: { deadlineAt: number; serverTime: number }) {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const start = Date.now();
    setElapsed(0);
    const timer = setInterval(() => setElapsed(Date.now() - start), 500);
    return () => clearInterval(timer);
  }, [serverTime]);
  const left = deadlineAt - serverTime - elapsed;
  return <span className="font-mono tabular-nums">{left > 0 ? duration(left) : "now"}</span>;
}

/** The top of an app page: a small label, then a big title. */
export function PageHead({ label, title, children }: { label: string; title: string; children?: ReactNode }) {
  return (
    <header className="fade-up space-y-3">
      <p className="label">{label}</p>
      <h1 className="text-[34px] leading-[1.05] font-bold tracking-[-0.02em] md:text-[56px]">{title}</h1>
      {children}
    </header>
  );
}

/** Programmes made with Get started are in judge mode. Older names are shown the same way. */
export const programmeName = (name: string) => name.replace(/^(demo|example) programme$/i, "Judge mode programme");
