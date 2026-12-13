import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AthleteCard } from "@/components/athletes";
import { Arrow } from "@/components/icons";
import { EmptyState, PageHero } from "@/components/race";
import { SeriesSwitcher } from "@/components/series";
import { alternatesFor, hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { getAthletes } from "@/lib/athletes";
import { findStanding, getLiveSeries } from "@/lib/live";
import { load } from "@/lib/load";
import { getSeries } from "@/lib/series";
import { seriesOf } from "@/lib/series-format";

export async function generateMetadata({ params }: PageProps<"/[lang]/turkiye">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return { title: dict.turkish.title, description: dict.turkish.subtitle, alternates: alternatesFor(lang, "/turkiye") };
}

export default async function TurkishAthletesPage({ params }: PageProps<"/[lang]/turkiye">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const t = dict.turkish;
  return (
    <>
      <PageHero eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle} />
      <SeriesSwitcher lang={lang} dict={dict} active="turkiye" />
      <Suspense fallback={<div className="container-page my-14 h-96 animate-pulse bg-white/[0.04]" aria-hidden />}>
        <Groups lang={lang} dict={dict} />
      </Suspense>
      <div className="container-page pb-16">
        <Link href={`/${lang}/athletes`} className="inline-flex items-center gap-2 text-sm text-white/60 hover:text-white">
          {t.all} <Arrow className="size-4" />
        </Link>
      </div>
    </>
  );
}

async function Groups({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const t = dict.turkish;
  const [all, f1, series] = await Promise.all([load("athletes", () => getAthletes(lang), []), getLiveSeries("f1"), load("series", getSeries, [])]);
  const turkish = all.filter((a) => a.nationality === "TR");
  if (turkish.length === 0) {
    return (
      <div className="container-page py-14">
        <EmptyState>{t.noneYet}</EmptyState>
      </div>
    );
  }
  const groups = [
    ...series.map((s) => ({ key: s.slug, title: s.name[lang], series: s, list: turkish.filter((a) => seriesOf(series, a.series)?.slug === s.slug) })),
    { key: "other", title: t.other, series: undefined, list: turkish.filter((a) => !seriesOf(series, a.series)) },
  ].filter((g) => g.list.length > 0);
  return (
    <div className="container-page space-y-20 py-14">
      {groups.map((g) => (
        <section key={g.key} aria-labelledby={`tr-${g.key}`} style={g.series ? ({ "--team": g.series.color } as React.CSSProperties) : undefined}>
          <div className="flex flex-wrap items-end justify-between gap-4" data-reveal>
            <h2 id={`tr-${g.key}`} className="flex items-center gap-4">
              {g.series && <span className="h-10 w-1.5 -skew-x-12 bg-(--team)" aria-hidden />}
              <span className="display text-5xl">{g.title}</span>
              <span className="font-display text-xl font-bold text-white/40 italic">{String(g.list.length).padStart(2, "0")}</span>
            </h2>
            {g.series && (
              <Link href={`/${lang}${g.series.live ?? `/series/${g.series.slug}`}`} className="text-xs font-bold tracking-[0.16em] text-white/50 uppercase hover:text-white">
                {g.series.live ? t.seriesLive : t.seriesSoon} →
              </Link>
            )}
          </div>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
            {g.list.map((a, i) => (
              <AthleteCard key={a.slug} athlete={a} lang={lang} dict={dict} index={i} standing={findStanding(a.name, [f1.data])} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
