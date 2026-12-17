import { Reveal } from "./Reveal";

const endings = [
  {
    word: "Refund",
    wordClass: "font-title text-accent endings-stretch",
    name: "Good faith",
    text: "The programme says the report was honest. The bond goes back, even if the bug is invalid.",
    tags: ["5 CKB back", "Even if invalid"],
    dark: true,
  },
  {
    word: "Forfeit",
    wordClass: "font-title",
    name: "Junk",
    text: "The programme marks it junk and picks a reason. The bond goes to a separate fund, never to the programme.",
    tags: ["Reason required", "Separate fund"],
    dark: false,
  },
  {
    word: "Silence",
    wordClass: "font-mono font-extrabold",
    name: "No reply",
    text: "Nobody answers in 48 hours. The bond comes back by itself, so the reporter is never stuck.",
    tags: ["48 hours", "Automatic"],
    dark: false,
  },
];

export function Endings() {
  return (
    <section aria-labelledby="endings-title" id="endings" className="mx-auto max-w-[84rem] px-4 py-24 sm:px-7 md:py-36">
      <div className="mb-12 grid gap-8 md:grid-cols-[19rem_1fr]">
        <p className="font-mono text-sm">(02) Three endings</p>
        <Reveal>
          <h2 id="endings-title" className="text-4xl leading-[1] font-bold tracking-[-0.02em] md:text-6xl">
            One bond.
            <br />
            Three ways out.
          </h2>
        </Reveal>
      </div>
      <ol className="grid border border-line-strong md:grid-cols-3">
        {endings.map((e, i) => (
          <li key={e.name} className="border-b border-line-strong last:border-b-0 md:border-r md:border-b-0 md:last:border-r-0">
            <Reveal delay={i * 120} className="h-full">
              <div className={`flex h-full min-h-[34rem] flex-col justify-between p-6 ${e.dark ? "bg-dark text-dark-ink" : ""}`}>
                <p aria-hidden className={`${e.wordClass} text-6xl leading-none font-extrabold md:text-6xl`}>
                  {e.word}
                </p>
                <div>
                  <h3 className="mb-3 text-3xl font-extrabold">{e.name}</h3>
                  <p className="max-w-[22rem] border-b border-current pb-5 text-lg opacity-90">{e.text}</p>
                  <ul className="mt-5 flex flex-wrap gap-2">
                    {e.tags.map((tag) => (
                      <li key={tag} className="border border-current px-2 py-0.5 font-mono text-xs font-bold">
                        {tag}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </Reveal>
          </li>
        ))}
      </ol>
    </section>
  );
}
