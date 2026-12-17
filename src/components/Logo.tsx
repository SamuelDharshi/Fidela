/** The name in a pixel font: the first letters sit on an amber block. */
export function Logo({ className = "text-2xl" }: { className?: string }) {
  return (
    <span className={`font-pixel font-bold tracking-tight ${className}`}>
      <span className="rounded-[2px] bg-held px-1 text-white">FID</span>ELA
    </span>
  );
}
