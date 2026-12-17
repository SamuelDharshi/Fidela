import type { Metadata } from "next";
import { Card, PageHead } from "@/components/ui";

export const metadata: Metadata = { title: "How it works" };

const sections: [string, string[]][] = [
  [
    "Steps",
    [
      "The reporter locks a small bond and gets a receipt code.",
      "They paste the code into the programme's own private report. Fidela never sees the bug.",
      "The programme chooses Good faith or Junk. No reply means an automatic refund.",
    ],
  ],
  [
    "What is real",
    [
      "Every lock, refund and forfeit is a real payment on the CKB testnet, between two Fiber nodes.",
      "Every status you see was read from those nodes.",
      "The programme's keys are made in its browser. Only their fingerprints reach our server.",
    ],
  ],
  [
    "Good to know",
    [
      "Test money only. It has no value.",
      "The reporter pays from a test wallet that Fidela controls, not from their own wallet.",
      "The two nodes are both run by us, joined directly, and funded from the reporter side.",
      "Judge mode: programmes made with Get started refund after 3 minutes instead of 48 hours, so you can watch it. Everything else is real.",
    ],
  ],
  [
    "What you have to trust",
    [
      "The programme alone decides what is junk. The public forfeit rate is the only check.",
      "Our fund node can refund a bond early.",
      "The fund for junk bonds is run by us, not by a charity.",
      "Fidela controls the test wallet.",
      "The fund node cannot take a bond without the programme's key.",
    ],
  ],
];

export default function HowItWorks() {
  return (
    <>
      <PageHead label="// Overview" title="How it works" />
      {sections.map(([title, items]) => (
        <Card key={title}>
          <h2 className="mb-3 text-3xl font-extrabold tracking-tight">{title}</h2>
          <ul className="list-disc space-y-1 pl-5">
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Card>
      ))}
    </>
  );
}
