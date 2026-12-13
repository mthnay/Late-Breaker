import { AdSlot } from "@/components/ads";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Attribution, Headlines, LastRace, LiveSection, NextRaceCard, RaceGrid, SeasonOverCard, SeriesTabs, StandingsTable, nextRace } from "@/components/live";
import { F1Nav } from "@/components/f1";
import { OnThisDayBox } from "@/components/on-this-day";
import { EmptyState, PageHero } from "@/components/race";
import { SeriesNav } from "@/components/weekend";
import { TimeZoneSwitch } from "@/components/weekend-client";
import { alternatesFor, hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { getHeadlines, getLiveSeries, type LiveSeriesId } from "@/lib/live";
import { getDriverFaces } from "@/lib/driver-faces";
import { MOTO_ENABLED } from "@/lib/features";

export async function generateMetadata({ params }: PageProps<"/[lang]/f1">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return { title: dict.live.title, description: dict.live.subtitle, alternates: alternatesFor(lang, "/f1") };
}

export default async function F1Page({ params, searchParams }: PageProps<"/[lang]/f1">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <>
      <PageHero eyebrow={dict.live.eyebrow} title={dict.live.title} subtitle={dict.live.subtitle} />
      <SeriesNav lang={lang} dict={dict} active="f1" />
      <F1Nav lang={lang} dict={dict} active="overview" />
      <div className="container-page py-12">
        <Suspense fallback={<Skeleton />}>
          <SeriesData lang={lang} dict={dict} searchParams={searchParams} />
        </Suspense>
        <div className="mt-16">
          <Suspense fallback={<div className="h-64 animate-pulse bg-white/[0.04]" aria-hidden />}>
            <OnThisDayBox lang={lang} dict={dict} />
          </Suspense>
        </div>
        <AdSlot placement="world" lang={lang} dict={dict} className="mt-14" />
        <LiveSection eyebrow={dict.live.eyebrow} title={dict.live.headlines}>
          <Suspense fallback={<div className="h-64 animate-pulse bg-white/[0.04]" aria-hidden />}>
            <HeadlineList lang={lang} dict={dict} />
          </Suspense>
        </LiveSection>
      </div>
    </>
  );
}

async function SeriesData({ lang, dict, searchParams }: { lang: Locale; dict: Dictionary; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = dict.live;
  const id: LiveSeriesId = MOTO_ENABLED && (await searchParams).s === "motogp" ? "motogp" : "f1";
  const { data, now } = await getLiveSeries(id);
  const isF1 = id === "f1";

  return (
    <>
      <div className="mb-10 flex flex-wrap items-center justify-between gap-4">
        <SeriesTabs lang={lang} dict={dict} active={id} />
        <TimeZoneSwitch labels={dict.weekend} />
      </div>
      {!data ? (
        <EmptyState>{t.unavailable}</EmptyState>
      ) : (
        <>
          {(() => {
            const next = nextRace(data, now);
            return next ? <NextRaceCard race={next} series={data} lang={lang} dict={dict} now={now} /> : <SeasonOverCard series={data} dict={dict} />;
          })()}

          <LiveSection eyebrow={`${data.calendarSeason} ${t.season}`} title={t.calendar}>
            <RaceGrid series={data} lang={lang} dict={dict} now={now} faces={isF1 ? await getDriverFaces() : undefined} />
            {isF1 && <p className="mt-3 text-[11px] text-white/35">{dict.f1.facesCredit}</p>}
          </LiveSection>

          <LiveSection eyebrow={`${data.standingsSeason} ${t.season}`} title={t.championship}>
            <div className="grid gap-12 lg:grid-cols-[1.4fr_1fr]">
              <StandingsTable title={isF1 ? t.drivers : t.riders} rows={data.drivers} dict={dict} />
              <div className="space-y-12">
                <StandingsTable title={isF1 ? t.constructors : t.manufacturers} rows={data.teams} dict={dict} showTeam={false} />
                <LastRace series={data} lang={lang} dict={dict} />
              </div>
            </div>
            {data.categories.length > 0 && (
              <div className="mt-16 grid gap-12 lg:grid-cols-2">
                {data.categories.map((c) => (
                  <StandingsTable key={c.id} title={c.name} rows={c.riders} dict={dict} limit={5} />
                ))}
              </div>
            )}
          </LiveSection>

          <div className="mt-12 border-t border-white/[0.07] pt-6">
            <Attribution series={data} lang={lang} dict={dict} />
          </div>
        </>
      )}
    </>
  );
}

async function HeadlineList({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const items = await getHeadlines(lang);
  return <Headlines items={items} lang={lang} dict={dict} />;
}

function Skeleton() {
  return (
    <div className="space-y-6" aria-hidden>
      <div className="h-12 w-72 animate-pulse bg-white/[0.04]" />
      <div className="h-80 animate-pulse bg-white/[0.04]" />
      <div className="grid gap-px sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="h-40 animate-pulse bg-white/[0.04]" />
        ))}
      </div>
    </div>
  );
}
