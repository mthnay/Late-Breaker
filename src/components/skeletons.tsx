/** Placeholder while a detail page streams in. */
export function DetailSkeleton() {
  return (
    <div className="bg-carbon-950 pt-40 pb-20" aria-hidden>
      <div className="container-page">
        <div className="h-4 w-32 animate-pulse bg-white/[0.06]" />
        <div className="mt-8 h-20 w-3/4 animate-pulse bg-white/[0.06]" />
        <div className="mt-4 h-6 w-1/2 animate-pulse bg-white/[0.06]" />
        <div className="mt-14 aspect-[16/7] w-full animate-pulse bg-white/[0.04]" />
      </div>
    </div>
  );
}
