import { About } from "@/components/About";
import { Band } from "@/components/Band";
import { Endings } from "@/components/Endings";
import { InUse } from "@/components/InUse";
import { Manifesto } from "@/components/Manifesto";
import { Rules } from "@/components/Rules";
import { StartDemo } from "@/components/StartDemo";
import { Wordmark } from "@/components/Wordmark";

export default function Home() {
  return (
    <>
      <section className="mx-auto max-w-[84rem] px-4 sm:px-7">
        <div className="flex justify-between gap-4 border-b border-ink py-3 font-mono text-xs sm:text-sm">
          <span>Refundable bonds for bug reports</span>
          <span aria-hidden id="axis-readout" className="hidden sm:block" />
          <span>Bond 5 CKB / Fee 0</span>
        </div>
        <div className="flex flex-wrap items-start justify-between gap-6 pt-6 pb-4">
          <h1 className="max-w-3xl text-[2.6rem] leading-[1.02] font-medium tracking-[-0.04em] md:text-[3.4rem]">
            A deposit you get back for being <em className="font-serif text-[1.1em] font-normal text-accent">honest</em>, not for being right.
          </h1>
          <div id="start" className="scroll-mt-24">
            <StartDemo />
          </div>
        </div>
        <p className="mb-3 text-right font-mono text-sm">Scroll ↓</p>
        <Wordmark />
        <div className="h-8" />
      </section>

      <Band />
      <Manifesto />
      <Endings />
      <Rules />
      <InUse />
      <About />
    </>
  );
}
