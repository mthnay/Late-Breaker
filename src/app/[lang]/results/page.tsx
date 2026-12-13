import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { EmptyState, PageHero, Position, RiderName, groupBy } from "@/components/race";
import { alternatesFor, hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { SeriesNav } from "@/components/weekend";
import { getEvents, getRoundPoints, getSeasons, getStandings, type RoundPoints, type StandingRow } from "@/lib/events";
import { formatDay, seasonOf } from "@/lib/time";
import { Arrow } from "@/components/icons";
import { load } from "@/lib/load";

export async function generateMetadata({ params }: PageProps<"/[lang]/results">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return { title: dict.results.title, description: dict.results.subtitle, alternates: alternatesFor(lang, "/results") };
}

export default async function ResultsPage({ params, searchParams }: PageProps<"/[lang]/results">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <>
      <PageHero eyebrow={dict.nav.results} title={dict.results.title} subtitle={dict.results.subtitle} />
      <SeriesNav lang={lang} dict={dict} active="results" />
      <section className="container-page py-16">
        <Suspense fallback={<div className="h-96 animate-pulse bg-white/[0.04]" aria-hidden />}>
          <Standings lang={lang} dict={dict} searchParams={searchParams} />
        </Suspense>
      </section>
    </>
  );
}

async function Standings({ lang, dict, searchParams }: { lang: Locale; dict: Dictionary; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const t = dict.results;
  const seasons = await load("seasons", () => getSeasons(), []);
  if (seasons.length === 0) return <EmptyState>{t.empty}</EmptyState>;

  const requested = Number((await searchParams).season);
  const season = seasons.includes(requested) ? requested : seasons[0];
  const [rows, { past }, rounds] = await Promise.all([getStandings(season), getEvents(lang), getRoundPoints(lang, season)]);
  const races = past.filter((e) => e.kind === "race" && e.result_count > 0 && seasonOf(e.starts_at) === season);
  const tables = groupBy(rows, (r) => `${r.discipline}|${r.class}`);

  return (
    <>
      {seasons.length > 1 && (
        <nav className="mb-12 flex flex-wrap items-center gap-2" aria-label={t.season}>
          <span className="mr-2 text-xs font-semibold tracking-[0.2em] text-white/40 uppercase">{t.season}</span>
          {seasons.map((s) => (
            <Link
              key={s}
              href={`/${lang}/results?season=${s}`}
              scroll={false}
              aria-current={s === season ? "page" : undefined}
              className="px-4 py-1.5 font-display text-lg font-bold italic ring-1 ring-white/15 transition hover:ring-white/40 aria-[current=page]:bg-brand-600 aria-[current=page]:text-snow aria-[current=page]:ring-brand-600"
            >
              {s}
            </Link>
          ))}
        </nav>
      )}

      <h2 className="display text-5xl sm:text-6xl">
        {season} <span className="text-brand-500">{t.standings}</span>
      </h2>

      <div className="mt-10 grid gap-12 xl:grid-cols-2">
        {[...tables].map(([key, list]) => {
          const [discipline, cls] = key.split("|");
          const leader = list[0]?.points ?? 0;
          return (
            <div key={key} data-reveal className="bg-carbon-900 p-5 ring-1 ring-white/[0.06] sm:p-7">
              <h3 className="flex flex-wrap items-baseline gap-3">
                <span className="display text-3xl">{cls || t.overall}</span>
                <span className="text-xs font-bold tracking-[0.2em] text-brand-500 uppercase">{dict.disciplines[discipline as "moto"]}</span>
              </h3>
              <div className="mt-5 overflow-x-auto">
                <table className="w-full min-w-[480px] text-left text-sm">
                  <thead className="text-[11px] tracking-[0.2em] text-white/40 uppercase">
                    <tr className="border-b border-white/10">
                      <th className="w-14 py-2.5 font-semibold">{t.pos}</th>
                      <th className="py-2.5 font-semibold">{t.rider}</th>
                      <th className="py-2.5 text-center font-semibold">{t.starts}</th>
                      <th className="py-2.5 text-center font-semibold">{t.wins}</th>
                      <th className="py-2.5 text-center font-semibold">{t.podiums}</th>
                      <th className="py-2.5 text-right font-semibold">{t.points}</th>
                      <th className="w-16 py-2.5 text-right font-semibold">{t.gap}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((r, i) => (
                      <tr key={`${r.name}-${i}`} className={`border-b border-white/[0.05] ${r.is_team ? "bg-brand-600/[0.08]" : ""}`}>
                        <td className="py-2.5">
                          <Position result={{ position: i + 1, status: "finished" }} dict={dict} />
                        </td>
                        <td className="py-2.5">
                          <RiderName name={r.name} slug={r.driver_slug} number={r.number} lang={lang} />
                          {r.team_name && <span className="block pl-0.5 text-xs text-white/40">{r.team_name}</span>}
                        </td>
                        <td className="py-2.5 text-center tabular-nums text-white/60">{r.starts}</td>
                        <td className="py-2.5 text-center tabular-nums text-white/60">{r.wins}</td>
                        <td className="py-2.5 text-center tabular-nums text-white/60">{r.podiums}</td>
                        <td className="py-2.5 text-right font-display text-xl font-bold tabular-nums">{r.points}</td>
                        <td className="py-2.5 text-right text-xs tabular-nums text-white/45">{i === 0 ? "—" : leader === r.points ? "=" : `−${leader - r.points}`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <RoundsGrid list={list} rounds={rounds.filter((p) => `${p.discipline}|${p.class}` === key)} lang={lang} dict={dict} />
            </div>
          );
        })}
      </div>

      {races.length > 0 && (
        <>
          <h2 className="eyebrow mt-20">{t.latest}</h2>
          <ul className="mt-6 divide-y divide-white/[0.07] border-y border-white/[0.07]">
            {races.map((e) => (
              <li key={e.slug}>
                <Link href={`/${lang}/calendar/${e.slug}`} className="group flex flex-wrap items-center justify-between gap-4 py-5 transition hover:bg-white/[0.03] sm:px-4">
                  <span>
                    <span className="block text-xs font-semibold tracking-[0.15em] text-white/45 uppercase">
                      {formatDay(e.starts_at, lang)} · {dict.disciplines[e.discipline]}
                    </span>
                    <span className="display mt-1 block text-3xl group-hover:text-brand-400">{e.title}</span>
                  </span>
                  <span className="font-display text-sm font-bold tracking-[0.15em] text-white/60 uppercase italic group-hover:text-white">
                    {t.viewRace} <Arrow />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

/** Race-by-race points per rider (folded away by default), like a championship grid. */
function RoundsGrid({ list, rounds, lang, dict }: { list: StandingRow[]; rounds: RoundPoints[]; lang: Locale; dict: Dictionary }) {
  const t = dict.results;
  const races = [...new Map(rounds.map((r) => [r.slug, r])).values()];
  if (races.length < 2) return null;
  const cell = new Map(rounds.map((r) => [`${r.key}|${r.slug}`, r]));
  return (
    <details className="group/grid mt-6 border-t border-white/[0.07] pt-4">
      <summary className="inline-flex cursor-pointer list-none items-center gap-2 text-xs font-bold tracking-[0.18em] text-white/50 uppercase transition hover:text-white [&::-webkit-details-marker]:hidden">
        <span className="grid size-5 place-items-center bg-white/10 text-[10px] transition group-open/grid:rotate-45">＋</span>
        {t.byRound}
      </summary>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-center text-xs">
          <thead className="text-[10px] tracking-[0.15em] text-white/40 uppercase">
            <tr className="border-b border-white/10">
              <th className="sticky left-0 bg-carbon-900 py-2 pr-3 text-left font-semibold">{t.rider}</th>
              {races.map((r, i) => (
                <th key={r.slug} className="min-w-12 px-1 py-2 font-semibold">
                  <Link href={`/${lang}/calendar/${r.slug}`} title={`${r.title} · ${formatDay(r.starts_at, lang)}`} className="hover:text-white">
                    R{i + 1}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.map((row) => (
              <tr key={row.key} className="border-b border-white/[0.05]">
                <th scope="row" className="sticky left-0 max-w-40 truncate bg-carbon-900 py-2 pr-3 text-left font-semibold text-white/80">
                  {row.name}
                </th>
                {races.map((r) => {
                  const c = cell.get(`${row.key}|${r.slug}`);
                  const win = c?.status === "finished" && c.position === 1;
                  const podium = c?.status === "finished" && (c.position ?? 99) <= 3;
                  return (
                    <td key={r.slug} className="px-1 py-1.5">
                      {c ? (
                        <span
                          className={`grid min-h-9 place-items-center leading-tight ${win ? "bg-gold/20 text-gold" : podium ? "bg-white/[0.07]" : ""}`}
                          title={c.status === "finished" ? `P${c.position ?? "?"}` : c.status.toUpperCase()}
                        >
                          <span className="font-display text-sm font-bold tabular-nums">{c.status === "finished" ? c.points : dict.statuses[c.status]}</span>
                          {c.status === "finished" && c.position && <span className="text-[9px] text-white/40">P{c.position}</span>}
                        </span>
                      ) : (
                        <span className="text-white/20">·</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
