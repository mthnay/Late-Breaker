import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { F1Nav } from "@/components/f1";
import { Highlights, PaceBars, Podium, QualifyingTable, ResultTable, RoundPicker } from "@/components/f1-weekend";
import { LiveSection, NextRaceCard, SeasonOverCard, nextRace } from "@/components/live";
import { EmptyState, PageHero } from "@/components/race";
import { SeriesNav } from "@/components/weekend";
import { LocalTime, TimeZoneSwitch } from "@/components/weekend-client";
import { alternatesFor, hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { getLiveSeries } from "@/lib/live";
import { cachedF1Grid } from "@/lib/live/f1-drivers";
import { cachedF1Schedule, cachedF1Weekend, type RaceWeekend } from "@/lib/live/f1-weekend";
import { load, requestNow } from "@/lib/load";

/** A race is "settled" four days after it: results no longer change and are cached for good. */
const SETTLED_MS = 4 * 86_400_000;

export async function generateMetadata({ params }: PageProps<"/[lang]/f1/weekend">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return { title: dict.f1.weekend, description: dict.f1.weekendSubtitle, alternates: alternatesFor(lang, "/f1/weekend") };
}

export default async function F1WeekendPage({ params, searchParams }: PageProps<"/[lang]/f1/weekend">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <>
      <PageHero eyebrow="Formula 1" title={dict.f1.weekend} subtitle={dict.f1.weekendSubtitle} />
      <SeriesNav lang={lang} dict={dict} active="f1" />
      <F1Nav lang={lang} dict={dict} active="weekend" />
      <div className="container-page py-12">
        <Suspense fallback={<div className="h-80 animate-pulse bg-white/[0.04]" aria-hidden />}>
          <ThisWeek lang={lang} dict={dict} />
        </Suspense>
        <Suspense fallback={<div className="mt-20 h-[40rem] animate-pulse bg-white/[0.04]" aria-hidden />}>
          <Round lang={lang} dict={dict} searchParams={searchParams} />
        </Suspense>
        <p className="mt-16 max-w-3xl border-t border-white/[0.07] pt-6 text-xs text-white/40">{dict.live.disclaimer}</p>
      </div>
    </>
  );
}

async function ThisWeek({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const { data, now } = await getLiveSeries("f1");
  if (!data) return <EmptyState>{dict.live.unavailable}</EmptyState>;
  const next = nextRace(data, now);
  return (
    <section aria-labelledby="this-week">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <h2 id="this-week" className="display text-4xl sm:text-5xl">
          {dict.f1.thisWeek}
        </h2>
        <TimeZoneSwitch labels={dict.weekend} />
      </div>
      {next ? <NextRaceCard race={next} series={data} lang={lang} dict={dict} now={now} /> : <SeasonOverCard series={data} dict={dict} />}
    </section>
  );
}

async function Round({ lang, dict, searchParams }: { lang: Locale; dict: Dictionary; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = dict.f1;
  const now = await requestNow();
  const grid = await load("f1:grid", cachedF1Grid, null);
  if (!grid) return null;
  const schedule = await load(`f1:schedule:${grid.season}`, () => cachedF1Schedule(grid.season), []);
  const done = schedule.filter((r) => r.round <= grid.round);
  if (!done.length) return null;

  const wanted = Number((await searchParams).round);
  const round = done.some((r) => r.round === wanted) ? wanted : done.at(-1)!.round;
  const race = done.find((r) => r.round === round)!;
  const settled = now - new Date(race.date).getTime() > SETTLED_MS;
  const weekend = await load<RaceWeekend | null | "unavailable">(`f1:weekend:${grid.season}-${round}`, () => cachedF1Weekend(grid.season, round, settled), "unavailable");

  return (
    <>
      <LiveSection eyebrow={`${grid.season} ${dict.live.season}`} title={t.rounds}>
        <RoundPicker rounds={done} active={round} lang={lang} dict={dict} />
      </LiveSection>
      {weekend === "unavailable" || weekend === null ? (
        <div className="mt-10">
          <EmptyState>{weekend === null ? t.noResults : dict.live.unavailable}</EmptyState>
        </div>
      ) : (
        <article className="mt-12" aria-labelledby="round-title">
          <header className="border-b border-white/[0.07] pb-8">
            <p className="eyebrow">{fill2(t.roundShort, round)}</p>
            <h2 id="round-title" lang="en" className="display mt-3 text-5xl sm:text-7xl">
              {weekend.name}
            </h2>
            <p className="mt-3 text-white/60">
              <LocalTime iso={weekend.date} lang={lang} format="date" /> · {weekend.circuit}, {weekend.place}
            </p>
          </header>

          {weekend.results.length > 0 && (
            <div className="mt-12 grid items-end gap-12 lg:grid-cols-[1fr_1.2fr]">
              <Podium weekend={weekend} lang={lang} dict={dict} />
              <div>
                <p className="eyebrow mb-4">{t.highlights}</p>
                <Highlights weekend={weekend} lang={lang} dict={dict} />
              </div>
            </div>
          )}

          <LiveSection title={t.raceResult}>
            <ResultTable rows={weekend.results} lang={lang} dict={dict} caption={t.raceResult} />
          </LiveSection>

          {weekend.results.some((r) => r.fastest) && (
            <LiveSection title={t.pace}>
              <PaceBars rows={weekend.results} lang={lang} dict={dict} />
            </LiveSection>
          )}

          <LiveSection title={t.qualifying}>
            <QualifyingTable rows={weekend.qualifying} lang={lang} dict={dict} />
          </LiveSection>

          {weekend.sprint.length > 0 && (
            <LiveSection title={t.sprint}>
              <ResultTable rows={weekend.sprint} lang={lang} dict={dict} caption={t.sprint} />
            </LiveSection>
          )}
        </article>
      )}
    </>
  );
}

const fill2 = (s: string, n: number) => s.replace("{n}", String(n));
