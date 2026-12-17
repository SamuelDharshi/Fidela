/** The name in a pixel font, with the first letters lit. */
export function Logo({ className = "text-2xl" }: { className?: string }) {
  return (
    <span className={`font-pixel font-bold tracking-tight ${className}`}>
      <span className="bg-accent px-1">FID</span>ELA<span aria-hidden>_</span>
    </span>
  );
}
