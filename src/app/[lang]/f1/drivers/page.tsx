import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DriverReel } from "@/components/driver-reel";
import { F1Nav } from "@/components/f1";
import { EmptyState, PageHero } from "@/components/race";
import { SeriesNav } from "@/components/weekend";
import { alternatesFor, hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { getF1Notes, noteFor, withPhoto, type F1NoteRow } from "@/lib/f1-notes";
import { load, requestNow } from "@/lib/load";
import { cachedF1Grid } from "@/lib/live/f1-drivers";
import { cachedWikiPhotos } from "@/lib/live/wiki-photos";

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
    <Suspense fallback={<Skeleton lang={lang} dict={dict} />}>
      <Drivers lang={lang} dict={dict} />
    </Suspense>
  );
}

function Navs({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  return (
    <>
      <SeriesNav lang={lang} dict={dict} active="f1" />
      <F1Nav lang={lang} dict={dict} active="drivers" />
    </>
  );
}

async function Drivers({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const [grid, notes] = await Promise.all([load("f1:grid", cachedF1Grid, null), load("f1:notes", getF1Notes, new Map<string, F1NoteRow>())]);
  if (!grid || !grid.drivers.length) {
    return (
      <>
        <PageHero eyebrow="Formula 1" title={dict.f1.driversTitle} subtitle={dict.f1.driversSubtitle} />
        <Navs lang={lang} dict={dict} />
        <div className="container-page py-12">
          <EmptyState>{dict.live.unavailable}</EmptyState>
        </div>
      </>
    );
  }
  const photos = await load("f1:wiki-photos", () => cachedWikiPhotos(grid.drivers.map((d) => d.wikipedia ?? "")), {});
  const list = grid.drivers.map((driver) => ({ driver, note: withPhoto(noteFor(notes.get(driver.id), lang), photos[driver.wikipedia ?? ""]) }));
  return (
    <>
      <DriverReel list={list} season={grid.season} lang={lang} dict={dict} now={await requestNow()} nav={<Navs lang={lang} dict={dict} />} />
      <p className="container-page py-12 text-xs text-white/40">
        {dict.f1.sourceNote} {dict.live.disclaimer}
      </p>
    </>
  );
}

function Skeleton({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  return (
    <>
      <PageHero eyebrow="Formula 1" title={dict.f1.driversTitle} subtitle={dict.f1.loading} />
      <Navs lang={lang} dict={dict} />
      <div className="container-page grid gap-10 py-16 lg:grid-cols-[1.15fr_1fr]" aria-hidden>
        <div className="aspect-[5/4] animate-pulse bg-white/[0.04]" />
        <div className="space-y-4">
          <div className="h-10 w-2/3 animate-pulse bg-white/[0.04]" />
          <div className="h-24 animate-pulse bg-white/[0.04]" />
          <div className="h-40 animate-pulse bg-white/[0.04]" />
        </div>
      </div>
    </>
  );
}
