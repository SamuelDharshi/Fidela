"use client";

import { useEffect, useRef } from "react";

export type RingState = "gather" | "held" | "refunded" | "forfeited" | "idle";
type Props =
  | { variant: "clouds"; className?: string }
  | { variant: "ring"; state: RingState; /** Share of the hold still left, 0 to 1. Only used while held. */ progress?: number; className?: string };

const hash = (n: number) => {
  let h = Math.imul(n + 1, 374761393);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const noise = (x: number, y: number) => {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const u = (x - xi) ** 2 * (3 - 2 * (x - xi));
  const v = (y - yi) ** 2 * (3 - 2 * (y - yi));
  const a = hash(xi * 73856 + yi * 19349);
  const b = hash((xi + 1) * 73856 + yi * 19349);
  const c = hash(xi * 73856 + (yi + 1) * 19349);
  const d = hash((xi + 1) * 73856 + (yi + 1) * 19349);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x: number, y: number) => noise(x, y) * 0.55 + noise(x * 2.1 + 5, y * 2.1 + 9) * 0.3 + noise(x * 4.3 + 11, y * 4.3 + 2) * 0.15;
const ease = (t: number) => 1 - (1 - t) ** 3;

const PARTICLES = 320;
const COLORS = { held: "#3fae3b", dim: "#2a4a33", white: "#f0f2f4", green: "#8ff0b4", red: "#ff6b70", grey: "#6b7079" };

/**
 * Halftone dots drawn on a canvas. `clouds` drifts slowly behind the page. `ring` is the bond:
 * dots gather into a ring, the ring holds and empties as time passes, then it opens (refund)
 * or breaks apart (forfeit). Capped at 30 fps, paused off screen, still when motion is reduced.
 */
export function Halftone(props: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef(props);
  live.current = props;
  const redraw = useRef<() => void>(undefined);

  useEffect(() => {
    const el = canvas.current!;
    const context = el.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let visible = true;
    let raf = 0;
    let last = 0;
    let width = 0;
    let height = 0;
    const started = performance.now();

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      width = el.clientWidth;
      height = el.clientHeight;
      el.width = Math.max(1, Math.round(width * ratio));
      el.height = Math.max(1, Math.round(height * ratio));
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      draw(reduce ? 2.5 : (performance.now() - started) / 1000);
    };

    const dot = (x: number, y: number, r: number) => {
      context.moveTo(x + r, y);
      context.arc(x, y, r, 0, Math.PI * 2);
    };

    const clouds = (t: number) => {
      const step = 10;
      context.fillStyle = "#1d2c21";
      context.beginPath();
      for (let y = step / 2; y < height; y += step) {
        for (let x = step / 2; x < width; x += step) {
          const v = fbm(x / 340 + t * 0.012, y / 340 - t * 0.008);
          const r = Math.max(0, (v - 0.46) * 9);
          if (r > 0.3) dot(x, y, Math.min(r, step * 0.42));
        }
      }
      context.fill();
    };

    const ring = (state: RingState, progress: number, t: number) => {
      const size = Math.min(width, height);
      const cx = width / 2;
      const cy = height / 2;
      const radius = size * 0.34;
      const dotSize = Math.max(1.6, size * 0.011);
      const grey = state === "idle";
      for (let i = 0; i < PARTICLES; i++) {
        const angle = (i / PARTICLES) * Math.PI * 2 - Math.PI / 2;
        const rx = cx + Math.cos(angle) * radius;
        const ry = cy + Math.sin(angle) * radius;
        const a = hash(i);
        const b = hash(i + 999);
        let x = rx;
        let y = ry;
        let color = COLORS.white;
        let r = dotSize;
        if (state === "gather") {
          // Scattered dots drift in and close into the ring, then start again.
          const p = ease(Math.min(1, ((t * 0.35 + a * 0.15) % 1.25) / 1));
          const sx = cx + (a - 0.5) * width * 1.6;
          const sy = cy + (b - 0.5) * height * 1.6;
          x = sx + (rx - sx) * p;
          y = sy + (ry - sy) * p;
          r = dotSize * (0.6 + 0.6 * p);
        } else if (state === "held") {
          const lit = i / PARTICLES < progress;
          color = lit ? COLORS.held : COLORS.dim;
          r = lit ? dotSize * (1.15 + 0.1 * Math.sin(t * 1.5 + a * 6)) : dotSize * 0.7;
        } else if (state === "refunded") {
          // The ring opens on the left and the dots flow back out through the gap.
          const phase = (t * 0.25 + a) % 1;
          const gap = Math.abs(Math.atan2(Math.sin(angle - Math.PI), Math.cos(angle - Math.PI)));
          const out = gap < 0.9;
          color = COLORS.green;
          if (out) {
            x = rx - phase * width * 0.6;
            y = ry + (b - 0.5) * 18 * phase;
            r = dotSize * (1 - phase * 0.6);
          } else r = dotSize * 0.95;
        } else if (state === "forfeited") {
          // The ring breaks apart and the dots scatter.
          const phase = (t * 0.22 + a * 0.2) % 1.6;
          const spread = Math.min(1, phase) * (30 + 120 * b);
          x = rx + Math.cos(angle + (b - 0.5)) * spread;
          y = ry + Math.sin(angle + (b - 0.5)) * spread;
          color = COLORS.red;
          r = dotSize * (1 - Math.min(1, phase) * 0.5);
        } else color = COLORS.grey;
        context.fillStyle = color;
        context.beginPath();
        dot(x, y, r);
        context.fill();
      }
      // A faint centre dot so the ring reads as one object.
      if (!grey && state !== "forfeited") {
        context.fillStyle = state === "held" ? COLORS.held : state === "refunded" ? COLORS.green : COLORS.white;
        context.beginPath();
        dot(cx, cy, dotSize * 1.6);
        context.fill();
      }
    };

    function draw(t: number) {
      context.clearRect(0, 0, width, height);
      const p = live.current;
      if (p.variant === "clouds") clouds(t);
      else ring(p.state, p.progress ?? 1, t);
    }

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const p = live.current;
      const interval = p.variant === "clouds" ? 110 : 33; // 30 fps for the ring
      if (!visible || document.hidden || now - last < interval) return;
      last = now;
      draw((now - started) / 1000);
    };

    redraw.current = () => draw(reduce ? 2.5 : (performance.now() - started) / 1000);
    resize();
    const resizer = new ResizeObserver(resize);
    resizer.observe(el);
    const watcher = new IntersectionObserver(([entry]) => (visible = entry?.isIntersecting ?? true));
    watcher.observe(el);
    if (!reduce) raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      resizer.disconnect();
      watcher.disconnect();
    };
  }, []);

  // Draw again at once when the state changes, so a still frame (reduced motion) follows the status.
  const stateKey = props.variant === "ring" ? `${props.state}-${Math.round((props.progress ?? 1) * 50)}` : "clouds";
  useEffect(() => redraw.current?.(), [stateKey]);

  return <canvas ref={canvas} aria-hidden className={`block ${props.className ?? "h-full w-full"}`} />;
}
