import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLink, EmptyState, PageHero, flag } from "@/components/race";
import { SeriesNav } from "@/components/weekend";
import { alternatesFor, hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { getAthletes, type PublicAthlete } from "@/lib/athletes";
import { iconPath } from "@/lib/icons";
import { findStanding, getLiveSeries, type LiveStandingMatch } from "@/lib/live";
import { load } from "@/lib/load";
import { formatDay } from "@/lib/time";
import { Arrow } from "@/components/icons";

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

function AthleteCard({ athlete: a, lang, dict, index, standing }: { athlete: PublicAthlete; lang: Locale; dict: Dictionary; index: number; standing: LiveStandingMatch | null }) {
  const t = dict.athletes;
  const [first, ...rest] = a.name.split(" ");
  let host = "";
  try {
    host = a.source_url ? new URL(a.source_url).hostname.replace(/^www\./, "") : "";
  } catch {}
  return (
    <li id={a.slug} data-reveal style={{ "--delay": `${index * 70}ms` } as React.CSSProperties} className="group card-race flex scroll-mt-32 flex-col p-6 hover:ring-brand-600/50">
      {a.number !== null && (
        <span className="display text-outline absolute -top-3 -right-1 text-8xl leading-none transition duration-500 group-hover:text-brand-600/30" aria-hidden>
          {a.number}
        </span>
      )}
      <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.2em] text-brand-500 uppercase">
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
          <path d={iconPath(a.discipline === "moto" ? "moto" : "car")} />
        </svg>
        {dict.disciplines[a.discipline]} {flag(a.nationality)}
      </p>
      <h3 className="display relative mt-2 text-3xl">
        <span className="block text-xl text-white/60">{first}</span>
        {rest.join(" ")}
      </h3>
      <dl className="relative mt-5 space-y-2 text-sm">
        {a.series && (
          <div className="flex gap-3">
            <dt className="w-16 shrink-0 text-white/40">{t.series}</dt>
            <dd className="font-semibold">{a.series}</dd>
          </div>
        )}
        {a.team_name && (
          <div className="flex gap-3">
            <dt className="w-16 shrink-0 text-white/40">{t.team}</dt>
            <dd>{a.team_name}</dd>
          </div>
        )}
      </dl>
      {standing && (
        <Link
          href={`/${lang}/world${standing.id === "motogp" ? "?s=motogp" : ""}`}
          className="relative mt-5 flex items-center gap-3 bg-white/[0.04] px-3 py-2.5 ring-1 ring-white/10 transition hover:ring-brand-600/60"
        >
          <span className="relative flex size-2 shrink-0" aria-hidden>
            <span className="absolute inset-0 animate-ping rounded-full bg-brand-500/70" />
            <span className="relative size-2 rounded-full bg-brand-500" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[10px] font-bold tracking-[0.18em] text-white/45 uppercase">
              {dict.live.athleteLive} · {standing.series} {standing.season}
            </span>
            <span className="font-display text-lg font-bold italic">
              P{standing.pos}
              <span className="text-white/40">/{standing.total}</span>
              <span className="ml-3 text-white/75 tabular-nums">
                {standing.points} {dict.live.points.toLowerCase()}
              </span>
            </span>
          </span>
          <Arrow className="size-4 text-white/40" />
        </Link>
      )}
      {a.note && <p className="relative mt-4 text-white/65">{a.note}</p>}
      {(host || a.checked_on) && (
        <p className="relative mt-auto flex flex-wrap gap-x-3 gap-y-1 border-t border-white/[0.07] pt-4 text-xs text-white/40">
          {host && (
            <Link href={a.source_url} target="_blank" rel="noopener noreferrer nofollow" className="underline-offset-4 hover:text-white hover:underline">
              {t.source}: {host} <Arrow dir="external" className="size-[0.9em]" />
            </Link>
          )}
          {a.checked_on && (
            <span>
              {t.checked}: {formatDay(`${a.checked_on}T12:00:00Z`, lang)}
            </span>
          )}
        </p>
      )}
    </li>
  );
}
