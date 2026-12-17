"use client";

import { type ButtonHTMLAttributes, type ReactNode, useEffect, useState } from "react";

const buttonStyles = {
  primary: "bg-ink text-paper hover:bg-accent hover:text-ink",
  plain: "border border-ink bg-transparent text-ink hover:bg-ink hover:text-paper",
  danger: "bg-bad text-white hover:bg-ink",
  light: "bg-paper text-ink hover:bg-accent",
};

export const buttonClass = (kind: keyof typeof buttonStyles = "primary") =>
  `inline-flex min-h-11 touch-manipulation items-center justify-center px-5 py-2 font-mono text-sm font-bold disabled:cursor-not-allowed disabled:opacity-60 ${buttonStyles[kind]}`;

export function Button({ kind, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: keyof typeof buttonStyles }) {
  return <button type="button" className={`${buttonClass(kind)} ${className}`} {...props} />;
}

export const Card = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <section className={`border border-ink p-5 sm:p-6 ${className}`}>{children}</section>
);

// A thick bar on the left carries the tone; the words say the same thing, so colour is never the only signal.
const tones = {
  info: "border-ink border-l-[10px]",
  safe: "border-ink border-l-[10px] border-l-safe bg-safe-soft text-safe",
  warn: "border-ink border-l-[10px] border-l-warn bg-warn-soft text-warn",
  bad: "border-ink border-l-[10px] border-l-bad bg-bad-soft text-bad",
};

/** Errors are announced to screen readers at once; everything else politely. */
export const Notice = ({ tone = "info", children }: { tone?: keyof typeof tones; children: ReactNode }) => (
  <div role={tone === "bad" ? "alert" : "status"} className={`border p-4 ${tones[tone]}`}>
    {children}
  </div>
);

export const Loading = ({ label = "Loading…" }: { label?: string }) => (
  <p role="status" className="flex items-center gap-2 text-muted">
    <span aria-hidden className="size-4 rounded-full border-2 border-line border-t-safe motion-safe:animate-spin" />
    {label}
  </p>
);

export const DemoLabel = () => (
  <span className="inline-block border border-ink bg-accent px-2 py-0.5 font-mono text-xs font-bold text-ink">
    Shortened for demo
  </span>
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

/** The top of an app page: a small mono label on the left, a big title on the right. */
export function PageHead({ label, title, children }: { label: string; title: string; children?: ReactNode }) {
  return (
    <header className="grid gap-4 md:-ml-[19rem] md:grid-cols-[19rem_1fr] md:gap-0">
      <p className="font-mono text-sm md:pt-3">{label}</p>
      <div className="space-y-3">
        <h1 className="text-5xl leading-[0.95] font-extrabold tracking-[-0.04em] md:text-7xl">{title}</h1>
        {children}
      </div>
    </header>
  );
}
