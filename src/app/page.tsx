import { Band } from "@/components/Band";
import { Block } from "@/components/Block";
import { StartDemo } from "@/components/StartDemo";

const icon = { width: 40, height: 40, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6 };

const steps = [
  {
    title: "Lock",
    text: "The reporter locks a small bond and gets a receipt code.",
    icon: (
      <svg {...icon} aria-hidden>
        <path d="M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v3" />
      </svg>
    ),
  },
  {
    title: "Report",
    text: "The code goes in the programme's own private report. We never see the bug.",
    icon: (
      <svg {...icon} aria-hidden>
        <path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5" />
      </svg>
    ),
  },
  {
    title: "Decide",
    text: "Good faith refunds. Junk forfeits. Silence refunds.",
    icon: (
      <svg {...icon} aria-hidden>
        <path d="M4 12l5 5L20 6M4 20h16" />
      </svg>
    ),
  },
];

export default function Home() {
  return (
    <>
      <section className="mx-auto flex min-h-[calc(100svh-4rem)] max-w-6xl flex-col justify-between gap-8 px-4 pt-6">
        <div className="flex flex-wrap justify-between gap-2 border-b border-ink pb-3 font-mono text-sm">
          <span>Refundable bonds for bug reports</span>
          <span>Bond 5 CKB · Reporter fee 0</span>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h1 className="max-w-3xl font-serif! text-5xl leading-[0.98] font-normal md:text-7xl">
            A deposit you get back for being <em className="text-bad">honest</em>, not for being right.
          </h1>
          <StartDemo />
        </div>
        <div>
          <div
            aria-hidden
            className="h-3 border-b border-ink bg-[repeating-linear-gradient(90deg,var(--color-ink)_0_1px,transparent_1px_64px)]"
          />
          <svg aria-hidden viewBox="0 0 1000 280" className="block w-full">
            <text
              x="0"
              y="268"
              textLength="1000"
              lengthAdjust="spacingAndGlyphs"
              className="fill-ink font-title font-extrabold"
              style={{ fontSize: 350 }}
            >
              FIDELA
            </text>
          </svg>
        </div>
      </section>

      <Band />
      <Block />

      <section aria-labelledby="steps" className="mx-auto max-w-6xl px-4 py-24">
        <p className="mb-3 font-mono text-sm">(02) How it works</p>
        <h2 id="steps" className="mb-12 text-5xl font-extrabold tracking-tight md:text-7xl">
          Junk costs. Honesty doesn&apos;t.
        </h2>
        <ol className="grid gap-6 md:grid-cols-3">
          {steps.map((step, i) => (
            <li key={step.title} className="rise">
              <div className="lift flex h-full flex-col gap-4 rounded-sm border border-ink bg-paper p-6">
                <div className="flex items-start justify-between">
                  <span className="bg-accent p-2">{step.icon}</span>
                  <span className="font-mono text-sm">0{i + 1}</span>
                </div>
                <h3 className="text-3xl font-bold">{step.title}</h3>
                <p className="text-muted">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </>
  );
}
