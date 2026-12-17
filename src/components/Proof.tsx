import { Dither } from "./Dither";
import { Reveal } from "./Reveal";
import { StartDemo } from "./StartDemo";

const TX = "0x4047c3e41802db5b75d142ea1f3151481068660c102fa3d161a17692053adad9";

const facts = [
  { big: "6 / 6", text: "payment scenarios passed on the CKB testnet: refund, forfeit, wrong secret refused, timer refund, restart then refund, invoice expiry.", variant: "rings" },
  { big: "3 / 3", text: "endings played end to end, through the API and in a real browser: good faith, junk and no reply.", variant: "waves" },
  { big: "19", text: "backend tests: double clicks, a decision racing the timer, a wrong secret, a node offline, a lost reply, a restart.", variant: "bits" },
  { big: "1", text: "on-chain transaction opened the channel that holds every bond. Block 23,408,487, open to anyone on the explorer.", variant: "smoke" },
] as const;

/** Real, checkable results, straight under the headline. */
export function Proof() {
  return (
    <section aria-labelledby="proof" className="border-t border-line py-20 md:py-28">
      <div className="mx-auto max-w-[84rem] px-4 sm:px-7">
        <p className="label mb-3">{"// Proof"}</p>
        <Reveal>
          <h2 id="proof" className="max-w-4xl text-4xl leading-[1] font-bold tracking-[-0.02em] md:text-6xl">
            Real payments.
            <br />
            Checkable on chain.
          </h2>
        </Reveal>
        <ul className="scan mt-10 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {facts.map((fact, i) => (
            <li key={fact.big} className="bg-surface">
              <Reveal delay={i * 100}>
                <div className="relative h-28 overflow-hidden bg-dark">
                  <Dither variant={fact.variant} />
                  <p className="absolute bottom-2 left-4 rounded-[2px] bg-dark/80 px-2 font-pixel text-5xl font-bold text-dark-ink">{fact.big}</p>
                </div>
                <p className="p-5 text-sm leading-relaxed">{fact.text}</p>
              </Reveal>
            </li>
          ))}
        </ul>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <StartDemo label="See all three endings" />
          <a
            href={`https://pudge.explorer.nervos.org/transaction/${TX}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center gap-2 rounded-[3px] border border-line-strong px-5 font-mono text-[13px] font-bold hover:bg-ink hover:text-bg"
          >
            Open the channel transaction ↗
          </a>
          <a
            href="https://github.com/SamuelDharshi/Fidela/blob/main/docs/evidence.md"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center rounded-[3px] px-2 font-mono text-[13px] underline underline-offset-4"
          >
            Read the evidence
          </a>
        </div>
      </div>
    </section>
  );
}
