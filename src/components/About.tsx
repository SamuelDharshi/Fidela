import { Reveal } from "./Reveal";

export function About() {
  return (
    <section aria-labelledby="about" className="border-t border-ink">
      <div className="mx-auto grid max-w-[84rem] gap-8 px-4 py-24 sm:px-7 md:grid-cols-[19rem_1fr] md:py-36">
        <p className="font-mono text-sm">(05) About</p>
        <div>
          <Reveal>
            <h2 id="about" className="stretch-title max-w-4xl text-5xl leading-[0.95] font-extrabold tracking-[-0.04em] md:text-8xl">
              A bond you can test with your own hands.
            </h2>
          </Reveal>
          <Reveal delay={150}>
            <p className="mt-10 max-w-2xl text-xl">
              This runs on a test network, so no real money moves. The demo makes three real test payments: one refunded, one forfeited, one
              refunded by silence. Every status you see comes from the payment network, never from a guess.
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
