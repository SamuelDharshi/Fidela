import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { Frame } from "@/components/Frame";
import { Halftone } from "@/components/Halftone";
import { Nav } from "@/components/Nav";
import { fontClasses } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Fidela: a refundable bond for bug reports", template: "%s · Fidela" },
  description: "A deposit you get back for being honest, not for being right.",
  // Reporter links are private, so never send them to another site.
  referrer: "same-origin",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#efebe3" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={fontClasses}>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:p-3">
          Skip to content
        </a>
        {/* A slow drift of light grey dots behind everything. Decorative. */}
        <Halftone variant="clouds" className="pointer-events-none fixed inset-0 -z-10 h-full w-full opacity-30" />
        <div aria-hidden className="scroll-progress" />
        <Nav />
        <Frame>{children}</Frame>
      </body>
    </html>
  );
}
