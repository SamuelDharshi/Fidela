import Link from "next/link";
import { Logo } from "./Logo";

/** A sticky 56px header: logo, three links, the network, one dark button. */
export function Nav() {
  const link = "label inline-flex min-h-11 items-center whitespace-nowrap hover:text-ink hover:underline underline-offset-4";
  return (
    <header className="sticky top-0 z-30 h-14 border-b border-line bg-bg">
      <nav aria-label="Main" className="mx-auto flex h-full max-w-[84rem] items-center gap-4 px-4 sm:gap-6 sm:px-7">
        <Link href="/" className="mr-auto inline-flex min-h-11 items-center" aria-label="Fidela, home">
          <Logo className="text-xl sm:text-2xl" />
        </Link>
        <Link href="/how-it-works" className={`${link} max-sm:hidden`}>
          How it works
        </Link>
        <Link href="/pitch" className={`${link} max-sm:hidden`}>
          Pitch
        </Link>
        <Link href="/stats" className={`${link} max-sm:hidden`}>
          Stats
        </Link>
        <Link href="/inbox" className={link}>
          Inbox
        </Link>
        <Link
          href="/#start"
          className="inline-flex min-h-11 items-center rounded-[3px] bg-ink px-3 font-mono text-[11px] font-bold tracking-[0.15em] whitespace-nowrap text-bg uppercase hover:bg-refunded hover:text-white sm:px-5"
        >
          <span className="sm:hidden">Try it</span>
          <span className="hidden sm:inline">Get started</span>
        </Link>
      </nav>
    </header>
  );
}
