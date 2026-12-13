import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DriverGrid, F1Nav } from "@/components/f1";
import { EmptyState, PageHero } from "@/components/race";
import { SeriesNav } from "@/components/weekend";
import { alternatesFor, hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { load, requestNow } from "@/lib/load";
import { cachedF1Grid } from "@/lib/live/f1-drivers";

export async function generateMetadata({ params }: PageProps<"/[lang]/f1/drivers">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return { title: dict.f1.driversTitle, description: dict.f1.driversSubtitle, alternates: alternatesFor(lang, "/f1/drivers") };
}

export default async function F1DriversPage({ params }: PageProps<"/[lang]/f1/drivers">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <>
      <PageHero eyebrow="Formula 1" title={dict.f1.driversTitle} subtitle={dict.f1.driversSubtitle} />
      <SeriesNav lang={lang} dict={dict} active="f1" />
      <F1Nav lang={lang} dict={dict} active="drivers" />
      <div className="container-page py-12">
        <Suspense fallback={<GridSkeleton />}>
          <Grid lang={lang} dict={dict} />
        </Suspense>
        <p className="mt-10 max-w-3xl text-xs text-white/40">
          {dict.f1.sourceNote} {dict.live.disclaimer}
        </p>
      </div>
    </>
  );
}

async function Grid({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const grid = await load("f1:grid", cachedF1Grid, null);
  if (!grid || !grid.drivers.length) return <EmptyState>{dict.live.unavailable}</EmptyState>;
  return (
    <>
      <p className="eyebrow mb-6">
        {grid.season} {dict.live.season}
      </p>
      <DriverGrid drivers={grid.drivers} lang={lang} dict={dict} now={await requestNow()} />
    </>
  );
}

function GridSkeleton() {
  return (
    <div className="grid gap-px sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-hidden>
      {Array.from({ length: 12 }, (_, i) => (
        <div key={i} className="h-52 animate-pulse bg-white/[0.04]" />
      ))}
    </div>
  );
}
