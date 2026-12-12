export default function Loading() {
  return (
    <div className="container-page py-16" aria-hidden>
      <div className="h-10 w-2/3 animate-pulse rounded-lg bg-slate-100" />
      <div className="mt-4 h-5 w-1/2 animate-pulse rounded-lg bg-slate-100" />
      <div className="mt-10 aspect-[16/10] w-full max-w-3xl animate-pulse rounded-2xl bg-slate-100" />
    </div>
  );
}
