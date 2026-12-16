"use client";

import { type ButtonHTMLAttributes, type ReactNode, useEffect, useState } from "react";

const buttonStyles = {
  primary: "bg-safe text-white hover:bg-ink",
  plain: "border border-ink/40 bg-white text-ink hover:border-ink",
  danger: "bg-bad text-white hover:bg-ink",
};

export const buttonClass = (kind: keyof typeof buttonStyles = "primary") =>
  `inline-flex min-h-11 items-center justify-center rounded-lg px-4 py-2 text-base font-semibold disabled:cursor-not-allowed disabled:opacity-60 ${buttonStyles[kind]}`;

export function Button({ kind, className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: keyof typeof buttonStyles }) {
  return <button type="button" className={`${buttonClass(kind)} ${className}`} {...props} />;
}

export const Card = ({ children, className = "" }: { children: ReactNode; className?: string }) => (
  <section className={`rounded-xl border border-line bg-white p-5 sm:p-6 ${className}`}>{children}</section>
);

const tones = {
  info: "border-line bg-white",
  safe: "border-safe/40 bg-safe-soft text-safe",
  warn: "border-warn/40 bg-warn-soft text-warn",
  bad: "border-bad/40 bg-bad-soft text-bad",
};

/** Errors are announced to screen readers at once; everything else politely. */
export const Notice = ({ tone = "info", children }: { tone?: keyof typeof tones; children: ReactNode }) => (
  <div role={tone === "bad" ? "alert" : "status"} className={`rounded-lg border p-3 ${tones[tone]}`}>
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
  <span className="inline-block rounded-full border border-warn/40 bg-warn-soft px-3 py-0.5 text-sm font-semibold text-warn">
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
