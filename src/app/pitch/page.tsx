import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/components/Reveal";
import { StartDemo } from "@/components/StartDemo";
import { Wordmark } from "@/components/Wordmark";

export const metadata: Metadata = { title: "Pitch" };

const Slide = ({ n, label, dark = false, children }: { n: number; label: string; dark?: boolean; children: React.ReactNode }) => (
  <section
    aria-label={`Slide ${n}: ${label}`}
    className={`flex min-h-full snap-start flex-col justify-center border-b border-ink px-4 py-12 sm:px-7 ${dark ? "bg-ink text-paper" : ""}`}
  >
    <div className="mx-auto w-full max-w-[84rem]">
      <p className="mb-8 flex justify-between font-mono text-sm">
        <span>
          ({String(n).padStart(2, "0")}) {label}
        </span>
        <span>Fidela</span>
      </p>
      {children}
    </div>
  </section>
);

const Big = ({ children }: { children: React.ReactNode }) => (
  <h2 className="max-w-5xl text-5xl leading-[0.95] font-extrabold tracking-[-0.04em] md:text-8xl">{children}</h2>
);

const proof = [
  ["6 / 6", "payment scenarios passed on the CKB testnet: refund, forfeit, wrong secret refused, timer refund, restart, expiry"],
  ["19", "automated tests of the bond rules, run against stand-in nodes"],
  ["3", "endings played end to end in a real browser, at phone and desktop size, with an accessibility scan"],
];

export default function Pitch() {
  return (
    <div tabIndex={0} role="region" aria-label="Pitch deck. Scroll or use the arrow keys." className="h-[calc(100svh-3.5rem)] snap-y snap-mandatory overflow-y-auto scroll-smooth">
      <Slide n={1} label="Fidela">
        <Reveal>
          <p className="mb-6 max-w-3xl text-3xl leading-tight font-medium tracking-[-0.03em] md:text-5xl">
            A deposit you get back for being <em className="font-serif text-teal">honest</em>, not for being right.
          </p>
        </Reveal>
        <Wordmark />
      </Slide>

      <Slide n={2} label="The problem" dark>
        <Reveal>
          <Big>Free to report means free to spam.</Big>
        </Reveal>
        <Reveal delay={150}>
          <p className="mt-10 max-w-2xl text-2xl">
            Bug bounty teams read a lot of made-up, copied and empty reports. Punishing everyone with a fee scares off the honest ones.
          </p>
        </Reveal>
      </Slide>

      <Slide n={3} label="The idea">
        <Reveal>
          <Big>
            A small bond. <span className="font-serif font-normal text-teal italic">Locked,</span> not spent.
          </Big>
        </Reveal>
        <ol className="mt-12 grid gap-0 border border-ink md:grid-cols-3">
          {[
            ["Good faith", "The bond goes back, even if the bug is invalid."],
            ["Junk", "It goes to a separate fund, never to the programme. A reason is required."],
            ["No reply", "In 48 hours it is refunded automatically."],
          ].map(([name, text], i) => (
            <li key={name} className="border-b border-ink p-6 last:border-b-0 md:border-r md:border-b-0 md:last:border-r-0">
              <Reveal delay={i * 120}>
                <h3 className="text-4xl font-extrabold tracking-tight">{name}</h3>
                <p className="mt-3 text-lg">{text}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </Slide>

      <Slide n={4} label="How it works" dark>
        <Reveal>
          <Big>Lock. Report. Decide.</Big>
        </Reveal>
        <ol className="mt-12 grid gap-8 md:grid-cols-3">
          {[
            ["Lock", "The reporter locks 5 test CKB and gets a receipt code."],
            ["Report", "The code goes in the programme's own private report. Fidela never sees the bug."],
            ["Decide", "The programme picks Good faith or Junk. Silence refunds."],
          ].map(([name, text], i) => (
            <li key={name}>
              <Reveal delay={i * 150}>
                <p className="font-mono text-sm text-accent">0{i + 1}</p>
                <h3 className="text-4xl font-extrabold">{name}</h3>
                <p className="mt-2 text-lg opacity-85">{text}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </Slide>

      <Slide n={5} label="Built on Fiber">
        <Reveal>
          <Big>Every status comes from the payment network.</Big>
        </Reveal>
        <Reveal delay={150}>
          <p className="mt-10 max-w-3xl text-2xl">
            Fidela uses Fiber hold payments on CKB. The bond is held, then cancelled to refund or settled to forfeit. If a payment node is down, the screen says so. Nothing is simulated.
          </p>
        </Reveal>
      </Slide>

      <Slide n={6} label="What we ran" dark>
        <Reveal>
          <Big>Run, not just written.</Big>
        </Reveal>
        <ul className="mt-12 grid gap-8 md:grid-cols-3">
          {proof.map(([figure, text], i) => (
            <li key={figure} className="border-t border-paper pt-4">
              <Reveal delay={i * 150}>
                <p className="font-mono text-7xl font-extrabold text-accent tabular-nums">{figure}</p>
                <p className="mt-3 text-lg">{text}</p>
              </Reveal>
            </li>
          ))}
        </ul>
      </Slide>

      <Slide n={7} label="What you have to trust">
        <Reveal>
          <Big>Honest about the limits.</Big>
        </Reveal>
        <ul className="mt-10 grid max-w-4xl gap-3 text-xl">
          {[
            "Testnet only. Test money has no value.",
            "The programme alone decides what is junk. A public forfeit rate is the only check.",
            "Fidela runs both payment nodes and holds the test wallet.",
            "One test is not finished: we did not see the node release a held bond early. The 48-hour refund does not depend on it.",
          ].map((line, i) => (
            <li key={line} className="border border-ink p-4">
              <Reveal delay={i * 100}>{line}</Reveal>
            </li>
          ))}
        </ul>
      </Slide>

      <Slide n={8} label="Try it" dark>
        <Reveal>
          <Big>See all three endings in three minutes.</Big>
        </Reveal>
        <Reveal delay={200}>
          <div className="mt-10 flex flex-wrap items-start gap-4">
            <StartDemo kind="light" label="Try it now" />
            <Link href="/how-it-works" className="inline-flex min-h-11 items-center border border-paper px-5 font-mono text-sm font-bold hover:bg-paper hover:text-ink">
              Read how it works
            </Link>
          </div>
        </Reveal>
      </Slide>
    </div>
  );
}
