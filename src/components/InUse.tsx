import { Reveal } from "./Reveal";

const cards = [
  {
    caption: "The bond, in three steps. Plain and fast.",
    body: (
      <div className="flex h-full flex-col justify-between bg-accent p-4 text-ink">
        <p className="font-flex text-5xl leading-[0.9] font-black" style={{ fontWeight: 900, fontStretch: "60%" }}>
          BOND
          <br />
          5 CKB
        </p>
        <ul className="border-t-2 border-ink font-flex text-sm font-extrabold uppercase">
          {["Lock it", "Paste the code", "Programme decides", "Back to you"].map((line) => (
            <li key={line} className="border-b-2 border-ink py-1.5">
              {line}
            </li>
          ))}
        </ul>
      </div>
    ),
  },
  {
    caption: "The receipt code. One line to paste in the report.",
    body: (
      <div className="flex h-full flex-col justify-between border border-ink p-4">
        <p className="border-b-2 border-ink pb-2 font-flex text-3xl font-black tracking-tight">RECEIPT</p>
        <p className="font-mono text-lg font-bold break-all">FDL-7K2Q-9XMA-41</p>
        <p className="font-serif text-3xl leading-none italic">Paste this in your report.</p>
        <p className="border-t border-ink pt-2 font-mono text-xs">We never see the bug.</p>
      </div>
    ),
  },
  {
    caption: "Good faith. The bond comes back.",
    body: (
      <div className="relative h-full border border-ink p-5">
        <div className="flex h-full flex-col justify-between bg-ink p-4 text-paper">
          <p className="font-flex text-5xl leading-[0.9] font-black" style={{ fontWeight: 800, fontStretch: "80%" }}>
            Back
            <br />
            to you
          </p>
          <p className="font-serif text-3xl leading-none text-accent italic">Refunded.</p>
          <p className="font-mono text-xs">Locked, not spent. 5 CKB.</p>
        </div>
      </div>
    ),
  },
  {
    caption: "The programme inbox. Two buttons, no guessing.",
    body: (
      <div className="h-full bg-accent p-5">
        <div className="flex h-full flex-col gap-3 bg-ink p-4 text-paper">
          <p className="text-2xl font-extrabold">Inbox</p>
          <p className="font-serif text-3xl leading-none italic">2 waiting</p>
          <div className="mt-auto space-y-2 font-mono text-xs">
            {[
              ["Good faith", "w-full"],
              ["Junk", "w-1/3"],
              ["No reply", "w-2/3"],
            ].map(([label, width]) => (
              <div key={label} className="flex items-center gap-2">
                <span className="w-16">{label}</span>
                <span className={`h-1.5 bg-accent ${width}`} />
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
  },
  {
    caption: "Junk. The bond goes to a separate fund.",
    body: (
      <div className="flex h-full flex-col justify-center border border-ink p-0">
        <div className="bg-accent px-4 pt-4">
          <div className="bg-ink p-4 text-paper">
            <p className="font-flex text-4xl leading-[0.9] font-black" style={{ fontWeight: 900, fontStretch: "70%" }}>
              Forfeited
            </p>
            <p className="mt-2 inline-block bg-accent px-2 font-mono text-sm font-bold text-ink">Junk</p>
            <p className="mt-3 font-mono text-xs">To a separate fund. Never the programme.</p>
          </div>
        </div>
        <p className="p-4 font-serif text-2xl leading-none italic">A reason is always given.</p>
      </div>
    ),
  },
];

export function InUse() {
  return (
    <section aria-labelledby="in-use" className="mx-auto max-w-[84rem] px-4 pb-24 sm:px-7 md:pb-36">
      <div className="mb-12 grid gap-8 md:grid-cols-[19rem_1fr_20rem]">
        <p className="font-mono text-sm">(04) In use</p>
        <Reveal>
          <h2 id="in-use" className="stretch-title text-5xl leading-[0.95] font-extrabold tracking-[-0.04em] md:text-7xl">
            One bond,
            <br />
            five screens
          </h2>
        </Reveal>
        <p className="self-end text-muted">What a reporter and a programme see. No photos. The words do the work.</p>
      </div>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card, i) => (
          <li key={card.caption} className={`drift ${i % 2 ? "drift-slow" : ""}`}>
            <Reveal delay={i * 90}>
              <div className="lift aspect-[3/4] overflow-hidden">{card.body}</div>
              <p className="mt-3 font-mono text-xs">{card.caption}</p>
            </Reveal>
          </li>
        ))}
      </ul>
    </section>
  );
}
