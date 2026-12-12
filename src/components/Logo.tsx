/** Wordmark: slanted stripes + condensed italic name. */
export default function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 40 28" className="h-7 w-10" aria-hidden>
        <path d="M10 0h10L10 28H0z" fill="var(--color-brand-600)" />
        <path d="M24 0h7L21 28h-7z" fill="var(--color-white)" />
        <path d="M35 0h5L30 28h-5z" fill="var(--color-white)" opacity=".45" />
      </svg>
      <span className="display text-2xl leading-none text-white">
        Late<span className="text-brand-500">Breaker</span>
      </span>
    </span>
  );
}
