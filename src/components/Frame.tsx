"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** The landing page is full width with its large footer; app pages are one narrow column. */
export function Frame({ children }: { children: ReactNode }) {
  const landing = usePathname() === "/";
  return (
    <>
      <main id="main" className={landing ? "w-full flex-1" : "mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-8"}>
        {children}
      </main>
      <footer className={`border-t border-ink ${landing ? "bg-ink text-paper" : ""}`}>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-5 font-mono text-sm">
          <span>Testnet only. No real money.</span>
          <span className="flex items-center gap-2">
            Built on
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brands/nervos.png" alt="" width={22} height={22} className="rounded-sm bg-white" />
            Nervos CKB &amp; Fiber
          </span>
          {landing && (
            <Link href="/how-it-works" className="min-h-11 content-center underline">
              Read the docs
            </Link>
          )}
        </div>
        {landing && (
          <svg aria-hidden viewBox="0 0 1000 230" className="block w-full px-2">
            <text
              x="0"
              y="222"
              textLength="1000"
              lengthAdjust="spacingAndGlyphs"
              className="fill-paper/15 font-title font-extrabold"
              style={{ fontSize: 300 }}
            >
              FIDELA
            </text>
          </svg>
        )}
      </footer>
    </>
  );
}
