import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { DemoBar } from "@/components/DemoBar";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Fidela: a refundable bond for bug reports", template: "%s · Fidela" },
  description: "A deposit you get back for being honest, not for being right.",
  // Reporter links are private, so never send them to another site.
  referrer: "same-origin",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  const link = "inline-flex min-h-11 items-center underline-offset-4 hover:underline";
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:p-3">
          Skip to content
        </a>
        <header className="border-b border-line bg-white">
          <nav aria-label="Main" className="mx-auto flex max-w-3xl items-center gap-4 px-4 py-1">
            <Link href="/" className={`${link} mr-auto text-lg font-bold text-safe`}>
              Fidela
            </Link>
            <Link href="/how-it-works" className={link}>
              How it works
            </Link>
            <Link href="/inbox" className={link}>
              Programme inbox
            </Link>
          </nav>
        </header>
        <DemoBar />
        <main id="main" className="mx-auto w-full max-w-3xl flex-1 space-y-6 px-4 py-8">
          {children}
        </main>
        <footer className="border-t border-line px-4 py-4 text-center text-sm text-muted">
          Runs on the CKB testnet. No real money.
        </footer>
      </body>
    </html>
  );
}
