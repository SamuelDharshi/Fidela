import { About } from "@/components/About";
import { Dither } from "@/components/Dither";
import { Endings } from "@/components/Endings";
import { InUse } from "@/components/InUse";
import { Manifesto } from "@/components/Manifesto";
import { Rules } from "@/components/Rules";
import { StartDemo } from "@/components/StartDemo";
import { Steps } from "@/components/Steps";

export default function Home() {
  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-line">
        {/* The dotted smoke on the right: decorative, fades out toward the text. */}
        <div aria-hidden className="absolute inset-y-0 right-0 -z-10 w-full opacity-60 md:w-[62%] md:opacity-100 [mask-image:linear-gradient(90deg,transparent,black_40%)]">
          <Dither variant="smoke" tone="light" />
        </div>
        <div className="mx-auto flex min-h-[calc(100svh-3.5rem)] max-w-[84rem] flex-col justify-center gap-8 px-4 py-16 sm:px-7">
          <h1 className="text-[2.7rem] leading-[0.92] font-extrabold tracking-[-0.045em] uppercase sm:text-7xl md:text-[8rem]">
            Be honest.
            <br />
            Get it back
            <span aria-hidden className="ml-1 inline-block h-[0.78em] w-[0.07em] bg-ink align-baseline motion-safe:animate-pulse" />
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-muted md:text-lg">
            A small refundable bond on bug reports. Good faith is refunded even if the bug is wrong, junk goes to a separate fund, and silence
            refunds on its own.
          </p>
          <div id="start" className="flex scroll-mt-24 flex-wrap items-start gap-4">
            <StartDemo />
            <a
              href="#endings"
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-ink px-5 font-mono text-xs tracking-[0.06em] hover:bg-ink hover:text-paper"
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

      <Steps />
      <Manifesto />
      <Endings />
      <Rules />
      <InUse />
      <About />
    </>
  );
}
