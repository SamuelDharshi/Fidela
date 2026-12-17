"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/** Over the top of a page it is just links. Once you scroll it becomes a floating bar. */
export function Nav() {
  const [floating, setFloating] = useState(false);
  useEffect(() => {
    const update = () => setFloating(window.scrollY > 24);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);
  const link = "inline-flex min-h-11 items-center font-mono text-sm underline-offset-4 hover:underline";

  return (
    <header className="sticky top-0 z-30 px-3 pt-2 sm:px-6">
      <nav
        aria-label="Main"
        className={`mx-auto flex max-w-6xl items-center gap-4 rounded-md border px-3 py-1 transition-[background-color,border-color,box-shadow] ${
          floating ? "border-ink bg-paper/80 shadow-[0_6px_24px_-12px_#0006] backdrop-blur-md" : "border-transparent"
        }`}
      >
        <Link href="/" className="mr-auto inline-flex min-h-11 items-center gap-2 font-title text-xl font-extrabold">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="" width={26} height={26} />
          Fidela
        </Link>
        <Link href="/how-it-works" className={link}>
          How it works
        </Link>
        <Link href="/inbox" className={link}>
          Inbox
        </Link>
      </nav>
    </header>
  );
}
