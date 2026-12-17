"use client";

import { useEffect, useRef } from "react";

type Variant = "smoke" | "rings" | "waves" | "bits";

// A 4x4 ordered-dither pattern: a cell turns on when the picture is brighter than its threshold.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const CELL = 4;

function hash(x: number, y: number) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function noise(x: number, y: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const u = (x - xi) ** 2 * (3 - 2 * (x - xi));
  const v = (y - yi) ** 2 * (3 - 2 * (y - yi));
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x: number, y: number) {
  let sum = 0;
  let amp = 0.5;
  for (let i = 0; i < 4; i++) {
    sum += amp * noise(x, y);
    x = x * 2 + 17;
    y = y * 2 + 9;
    amp /= 2;
  }
  return sum;
}
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** How bright the picture is at one spot (0 to 1), at time t in seconds. */
function field(variant: Variant, x: number, y: number, aspect: number, t: number) {
  switch (variant) {
    case "smoke":
      return fbm(x * 3 + t * 0.12, y * 3 - t * 0.08) * smooth(0.1, 0.8, x) * 1.5;
    case "rings": {
      const r = Math.hypot(x - 0.5, (y - 0.5) / aspect);
      return Math.pow(0.5 + 0.5 * Math.sin(r * 34 - t * 1.4), 5) * smooth(0.55, 0.15, r) + (r < 0.04 ? 0.7 : 0);
    }
    case "waves": {
      const width = 0.12 + 0.8 * Math.abs(Math.sin(x * Math.PI * 5 + t * 0.7));
      return Math.max(0, 1 - Math.abs(y - 0.5) / (width * 0.5 + 0.001)) * 1.1;
    }
    case "bits":
      return fbm(x * 7 + t * 0.25, y * 4 * aspect) > 0.52 ? 0.9 : 0.08 * hash(Math.floor(x * 60), Math.floor(y * 30));
  }
}

/** A grid of dots that drifts like smoke, rings, waves or static. Decorative only. */
export function Dither({ variant, tone = "dark", className = "" }: { variant: Variant; tone?: "dark" | "light"; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current!;
    const context = el.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const on = tone === "dark" ? [25, 230, 180, 255] : [11, 15, 18, 235];
    let visible = true;
    let raf = 0;
    let last = 0;

    const draw = (time: number) => {
      const w = el.width;
      const h = el.height;
      const image = context.createImageData(w, h);
      const aspect = w / h;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const bright = field(variant, x / w, y / h, aspect, time);
          if (bright > (BAYER[(y % 4) * 4 + (x % 4)]! + 0.5) / 16) image.data.set(on, (y * w + x) * 4);
        }
      }
      context.putImageData(image, 0, 0);
    };
    const resize = () => {
      el.width = Math.max(8, Math.ceil(el.clientWidth / CELL));
      el.height = Math.max(8, Math.ceil(el.clientHeight / CELL));
      draw(performance.now() / 1000);
    };
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || now - last < 70) return;
      last = now;
      draw(now / 1000);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    const watcher = new IntersectionObserver(([entry]) => (visible = entry?.isIntersecting ?? true));
    watcher.observe(el);
    if (!reduce) raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
      watcher.disconnect();
    };
  }, [variant, tone]);

  return <canvas ref={canvas} aria-hidden className={`block h-full w-full [image-rendering:pixelated] ${className}`} />;
}
