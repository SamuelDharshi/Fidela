import { About } from "@/components/About";
import { Dither } from "@/components/Dither";
import { Endings } from "@/components/Endings";
import { InUse } from "@/components/InUse";
import { Proof } from "@/components/Proof";
import { Manifesto } from "@/components/Manifesto";
import { Rules } from "@/components/Rules";
import { StartDemo } from "@/components/StartDemo";
import { Steps } from "@/components/Steps";

export default function Home() {
  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-line">
        {/* The dotted smoke fills the whole hero, behind the headline. Decorative. */}
        <div aria-hidden className="hero-art absolute inset-0 -z-10 opacity-70">
          <Dither variant="smoke" tone="light" />
        </div>
        <div className="hero-copy mx-auto flex min-h-[calc(100svh-3.5rem)] max-w-[84rem] flex-col justify-center gap-8 px-4 py-16 sm:px-7">
          {/* Two lines at a medium size. */}
          <h1 className="font-hero leading-[0.92] font-extrabold tracking-[-0.035em] text-ink uppercase">
            <span className="block text-[clamp(44px,9.5vw,8.5rem)]">Honesty</span>
            <span className="block text-[clamp(44px,9.5vw,8.5rem)] whitespace-nowrap">pays back</span>
          </h1>
          <p className="max-w-xl text-base leading-relaxed md:text-lg">
            A small refundable bond on bug reports. Good faith is refunded even if the bug is wrong, junk goes to a separate fund, and silence
            refunds on its own.
          </p>
          <div id="start" className="flex scroll-mt-24 flex-wrap items-start gap-4">
            <StartDemo />
            <a
              href="#endings"
              className="inline-flex min-h-11 items-center gap-2 rounded-[3px] border border-line-strong px-5 font-mono text-xs tracking-[0.06em] hover:bg-ink hover:text-bg"
            >
              <span aria-hidden className="text-teal">
                ◇
              </span>
              one bond · three endings ↗
            </a>
          </div>
          <p className="flex items-center gap-3 font-mono text-xs tracking-[0.14em] text-muted uppercase">
            {"// Built on"}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brands/nervos.png" alt="" width={24} height={24} className="bg-white" />
            Nervos CKB &amp; Fiber
          </p>
          <p className="mt-4 font-mono text-xs tracking-[0.14em] text-muted uppercase">↓ Scroll to the evidence</p>
        </div>
      </section>

      <Proof />
      <Steps />
      <Manifesto />
      <Endings />
      <Rules />
      <InUse />
      <About />
    </>
  );
}
