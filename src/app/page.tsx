import Link from "next/link";
import { StartDemo } from "@/components/StartDemo";
import { Card } from "@/components/ui";

const endings = [
  ["Good faith", "The bond comes back, even if the bug turns out to be invalid."],
  ["Junk", "The bond goes to a separate fund. Never to the programme."],
  ["No reply in 48 hours", "The bond is refunded automatically."],
];

export default function Home() {
  return (
    <>
      <div className="space-y-4">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          A deposit you get back for being honest, not for being right.
        </h1>
        <p className="text-lg text-muted">
          Fidela lets a bug bounty programme ask first-time reporters for a small refundable bond, so junk reports cost
          something and honest ones don&apos;t.
        </p>
        <StartDemo />
        <p className="text-sm text-muted">About 5 minutes. No account, wallet or money needed.</p>
      </div>
      <Card>
        <h2 className="mb-3 text-xl font-bold">Three endings</h2>
        <dl className="space-y-3">
          {endings.map(([title, text]) => (
            <div key={title}>
              <dt className="font-semibold">{title}</dt>
              <dd className="text-muted">{text}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4">
          <Link href="/how-it-works" className="underline">
            What is real, what is demo, and what you have to trust
          </Link>
        </p>
      </Card>
    </>
  );
}
