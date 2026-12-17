import Link from "next/link";

/** A full-width bar that stays at the top: logo on the left, plain links, one dark button. */
export function Nav() {
  const link = "inline-flex min-h-11 items-center whitespace-nowrap font-mono text-xs underline-offset-4 hover:underline sm:text-sm";
  return (
    <header className="sticky top-0 z-30 border-b border-ink bg-paper">
      <nav aria-label="Main" className="mx-auto flex max-w-[84rem] items-center gap-3 px-4 sm:gap-6 sm:px-7">
        <Link href="/" className="mr-auto inline-flex min-h-14 items-center gap-2 font-flex text-2xl font-black tracking-tight">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="" width={28} height={28} />
          Fidela
        </Link>
        <Link href="/how-it-works" className={`${link} hidden sm:inline-flex`}>
          How it works
        </Link>
        <Link href="/inbox" className={link}>
          Inbox
        </Link>
        <Link
          href="/#start"
          className="inline-flex min-h-11 items-center whitespace-nowrap bg-ink px-3 font-mono text-xs font-bold text-paper hover:bg-accent hover:text-ink sm:px-5 sm:text-sm"
        >
          Try the demo
        </Link>
      </nav>
    </header>
  );
}
