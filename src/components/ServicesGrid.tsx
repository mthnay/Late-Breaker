import { connection } from "next/server";
import type { Locale } from "@/i18n/config";
import { getActiveServices, type PublicService } from "@/lib/services";
import ServiceCard from "./ServiceCard";

const gridClass = "grid gap-5 sm:grid-cols-2 lg:grid-cols-3";

/** Services from the database. Render inside <Suspense fallback={<ServicesSkeleton />}>. */
export default async function ServicesGrid({
  lang,
  detailed = false,
  emptyText,
}: {
  lang: Locale;
  detailed?: boolean;
  emptyText: string;
}) {
  // Outside the try: during the build this intentionally stops prerendering here.
  await connection();
  let services: PublicService[];
  try {
    services = await getActiveServices(lang);
  } catch (err) {
    console.error("[services] could not load services", err);
    services = [];
  }

  if (services.length === 0) {
    return <p className="rounded-2xl border border-dashed border-slate-300 p-8 text-center text-slate-500">{emptyText}</p>;
  }

  return (
    <div className={gridClass}>
      {services.map((s) => (
        <ServiceCard key={s.slug} service={s} detailed={detailed} />
      ))}
    </div>
  );
}

export function ServicesSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className={gridClass} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-slate-50" />
      ))}
    </div>
  );
}
