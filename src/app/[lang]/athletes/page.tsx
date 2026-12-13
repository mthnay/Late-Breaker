import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AthleteCard } from "@/components/athletes";
import { ArrowLink, EmptyState, PageHero } from "@/components/race";
import { SeriesNav } from "@/components/weekend";
import { alternatesFor, hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { getAthletes } from "@/lib/athletes";
import { findStanding, getLiveSeries } from "@/lib/live";
import { load } from "@/lib/load";

export async function generateMetadata({ params }: PageProps<"/[lang]/athletes">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return { title: dict.athletes.title, description: dict.athletes.subtitle, alternates: alternatesFor(lang, "/athletes") };
}

export default async function AthletesPage({ params }: PageProps<"/[lang]/athletes">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  const t = dict.athletes;
  return (
    <>
      <PageHero eyebrow={t.eyebrow} title={t.title} subtitle={t.subtitle} />
      <SeriesNav lang={lang} dict={dict} active="athletes" />
      <section className="container-page pt-14">
        <div role="note" className="flex gap-4 border-l-4 border-brand-600 bg-white/[0.04] p-5 sm:p-6" data-reveal>
          <svg viewBox="0 0 24 24" className="mt-0.5 size-6 shrink-0 text-brand-500" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <path d="M12 8v5m0 3h.01M10.3 3.9 2.4 17.6A2 2 0 0 0 4.1 20.6h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
          </svg>
          <div>
            <p className="font-display text-lg font-bold tracking-wide uppercase">{t.disclaimerTitle}</p>
            <p className="mt-1 text-white/65">{t.disclaimer}</p>
            <div className="mt-3">
              <ArrowLink href={`/${lang}/team`}>{t.ourTeam}</ArrowLink>
            </div>
          </div>
        </div>
      </section>
      <Suspense fallback={<div className="container-page my-14 h-96 animate-pulse bg-white/[0.04]" aria-hidden />}>
        <List lang={lang} dict={dict} />
      </Suspense>
    </>
  );
}

async function List({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const [athletes, f1, motogp] = await Promise.all([load("athletes", () => getAthletes(lang), []), getLiveSeries("f1"), getLiveSeries("motogp")]);
  const live = [f1.data, motogp.data];
  if (athletes.length === 0) {
    return (
      <div className="container-page py-14">
        <EmptyState>{dict.athletes.empty}</EmptyState>
      </div>
    );
  }
  const groups = [
    { key: "tr", title: dict.athletes.turkey, list: athletes.filter((a) => a.nationality === "TR") },
    { key: "world", title: dict.athletes.world, list: athletes.filter((a) => a.nationality !== "TR") },
  ];
  return (
    <div className="container-page space-y-20 py-16 sm:py-20">
      {groups.map(
        (g) =>
          g.list.length > 0 && (
            <section key={g.key} aria-labelledby={`athletes-${g.key}`}>
              <h2 className="flex items-center gap-4" data-reveal>
                <span id={`athletes-${g.key}`} className="display text-5xl">
                  {g.title}
                </span>
                <span className="h-px flex-1 bg-gradient-to-r from-brand-600 to-transparent" />
                <span className="font-display text-xl font-bold text-white/40 italic">{String(g.list.length).padStart(2, "0")}</span>
              </h2>
              <ul className="mt-8 grid gap-4 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
                {g.list.map((a, i) => (
                  <AthleteCard key={a.slug} athlete={a} lang={lang} dict={dict} index={i} standing={findStanding(a.name, live)} />
                ))}
              </ul>
            </section>
          ),
      )}
    </div>
  );
}
