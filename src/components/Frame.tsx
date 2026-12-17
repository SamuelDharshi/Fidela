"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** The landing page is full width; app pages share its grid, with one content column. */
export function Frame({ children }: { children: ReactNode }) {
  const path = usePathname();
  const landing = path === "/" || path === "/pitch";
  // The pitch is a full-screen deck: no footer under it.
  const deck = path === "/pitch";
  return (
    <>
      <main id="main" className="w-full flex-1">
        {landing ? children : (
          <div className="mx-auto max-w-5xl space-y-8 px-4 py-10 sm:px-7 md:py-16">{children}</div>
        )}
      </main>
      {!deck && (
      <footer className="border-t border-line bg-dark text-dark-ink">
        <div className="mx-auto flex max-w-[84rem] flex-wrap items-center justify-between gap-3 px-4 py-5 font-mono text-sm sm:px-7">
          <span>Fidela</span>
          <span className="flex items-center gap-2">
            Built on
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brands/nervos.png" alt="" width={22} height={22} className="bg-white" />
            Nervos CKB &amp; Fiber
          </span>
          <Link href="/how-it-works" className="min-h-11 content-center underline">
            Read the docs
          </Link>
        </div>
        <svg aria-hidden viewBox="0 0 1000 230" className="block w-full px-2">
          <text x="0" y="222" textLength="1000" lengthAdjust="spacingAndGlyphs" className="fill-white/15 font-title font-extrabold" style={{ fontSize: 300 }}>
            FIDELA
          </text>
        </svg>
      </footer>
      )}
    </>
  );
}
