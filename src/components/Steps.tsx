import { Dither } from "./Dither";
import { Reveal } from "./Reveal";

const steps = [
  { n: "01", tag: "Lock", variant: "rings", title: "Locked, not spent.", text: "The reporter locks a small bond. It is held on the payment network and nobody can spend it. A receipt code comes back." },
  { n: "02", tag: "Report", variant: "bits", title: "The code rides with the report.", text: "It goes in the programme's own private report. Fidela never sees the bug, only that a bond exists." },
  { n: "03", tag: "Decide", variant: "waves", title: "Good faith, junk, or silence.", text: "The programme picks. Honest reports are refunded even if the bug is wrong. No reply in 48 hours refunds too." },
] as const;

export function Steps() {
  return (
    <section aria-labelledby="steps" id="how" className="mx-auto max-w-[84rem] px-4 py-24 sm:px-7 md:py-32">
      <p className="mb-4 font-mono text-xs tracking-[0.14em] text-muted uppercase">{"// How the bond works"}</p>
      <Reveal>
        <h2 id="steps" className="stretch-title mb-12 max-w-4xl text-5xl leading-[1] font-extrabold tracking-[-0.04em] md:text-7xl">
          Honest by design,
          <br />
          never by opinion.
        </h2>
      </Reveal>
      <ol className="scan grid border border-line md:grid-cols-3">
        {steps.map((step, i) => (
          <li key={step.n} className="border-b border-line p-6 last:border-b-0 md:border-r md:border-b-0 md:last:border-r-0">
            <Reveal delay={i * 120}>
              <div className="mb-5 flex justify-between font-mono text-xs tracking-[0.14em] text-muted uppercase">
                <span className="font-pixel text-lg">{step.n}</span>
                <span>{step.tag}</span>
              </div>
              <div className="mb-5 h-44 overflow-hidden rounded-[3px] bg-ink">
                <Dither variant={step.variant} />
              </div>
              <h3 className="mb-3 text-2xl font-extrabold tracking-tight">{step.title}</h3>
              <p className="text-sm leading-relaxed text-muted">{step.text}</p>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}
