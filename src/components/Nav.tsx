import Link from "next/link";
import { Logo } from "./Logo";

/** A full-width bar that stays at the top: logo, plain links, the network, one dark button. */
export function Nav() {
  const link = "inline-flex min-h-11 items-center whitespace-nowrap font-mono text-xs tracking-[0.12em] uppercase underline-offset-4 hover:underline";
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur">
      <nav aria-label="Main" className="mx-auto flex max-w-[84rem] items-center gap-3 px-4 sm:gap-6 sm:px-7">
        <Link href="/" className="mr-auto inline-flex min-h-14 items-center" aria-label="Fidela, home">
          <Logo className="text-xl sm:text-2xl" />
        </Link>
        <Link href="/how-it-works" className={`${link} max-sm:hidden`}>
          How it works
        </Link>
        <Link href="/pitch" className={`${link} max-sm:hidden`}>
          Pitch
        </Link>
        <Link href="/inbox" className={link}>
          Inbox
        </Link>
        <span className="hidden border border-ink px-2 py-1 font-mono text-[0.7rem] font-bold tracking-[0.12em] uppercase md:inline-block">Testnet</span>
        <Link
          href="/#start"
          className="inline-flex min-h-11 items-center whitespace-nowrap bg-ink px-3 font-mono text-xs font-bold tracking-[0.08em] text-paper uppercase hover:bg-accent hover:text-ink sm:px-5"
        >
          <span className="sm:hidden">Try it</span>
          <span className="hidden sm:inline">Try the demo</span>
        </Link>
      </nav>
    </header>
  );
}
