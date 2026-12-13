import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { liveStatus } from "@/lib/events";
import type {
  Headline,
  LiveRace,
  LiveSeries,
  LiveSeriesId,
  LiveStanding,
} from "@/lib/live";
import { Countdown } from "./motion";
import { EmptyState, TrackArt, flag } from "./race";
import { StatusBadge } from "./weekend";
import { LocalTime, Timetable, type TimetableRow } from "./weekend-client";
import { Arrow } from "./icons";
import { TeamFirst } from "./team-picker";
import { MOTO_ENABLED } from "@/lib/features";

/* Server components for the live F1 / MotoGP section (/[lang]/f1). */

const t0 = (d: string) => new Date(d).getTime();
const raceStatus = (r: LiveRace, now: number) =>
  liveStatus(t0(r.start), t0(r.end), now);
const delay = (i: number) =>
  ({ "--delay": `${Math.min(i, 8) * 40}ms` }) as CSSProperties;

/** The race that is on now, or the next one; null once the season is over. */
export const nextRace = (s: LiveSeries, now: number) =>
  s.races.find((r) => t0(r.end) >= now) ?? null;

export function SeriesTabs({
  lang,
  dict,
  active,
}: {
  lang: Locale;
  dict: Dictionary;
  active: LiveSeriesId;
}) {
  const tabs: [LiveSeriesId, string][] = [
    ["f1", dict.live.series.f1],
    ...(MOTO_ENABLED
      ? ([["motogp", dict.live.series.motogp]] as [LiveSeriesId, string][])
      : []),
  ];
  if (tabs.length < 2) return <span />;
  return (
    <nav
      aria-label={dict.live.championship}
      className="inline-flex gap-1 bg-white/[0.04] p-1 ring-1 ring-white/10"
    >
      {tabs.map(([id, label]) => (
        <Link
          key={id}
          href={id === "f1" ? `/${lang}/f1` : `/${lang}/f1?s=${id}`}
          scroll={false}
          aria-current={active === id ? "page" : undefined}
          className="px-5 py-2 font-display text-base font-bold tracking-[0.12em] whitespace-nowrap text-white/55 uppercase italic transition hover:text-white aria-[current=page]:bg-brand-600 aria-[current=page]:text-snow"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

function sessionRows(
  race: LiveRace,
  dict: Dictionary,
  now: number,
): TimetableRow[] {
  const nextIdx = race.sessions.findIndex((s) => t0(s.start) > now);
  return race.sessions.map((s, i) => ({
    id: i,
    name: dict.live.sessions[s.key],
    start: s.start,
    end: s.end,
    status: liveStatus(t0(s.start), t0(s.end), now),
    isNext: i === nextIdx,
    highlight: s.key === "race" || s.key === "sprint",
  }));
}

/** Spotlight for the race weekend that is on now or comes next. */
export function NextRaceCard({
  race,
  series,
  lang,
  dict,
  now,
}: {
  race: LiveRace;
  series: LiveSeries;
  lang: Locale;
  dict: Dictionary;
  now: number;
}) {
  const t = dict.live;
  const live = raceStatus(race, now) === "live";
  const upcoming = race.sessions.find((s) => t0(s.start) > now);
  const target = upcoming?.start ?? race.start;
  return (
    <article
      data-reveal
      className="force-dark relative isolate grid overflow-hidden bg-carbon-900 text-white ring-1 ring-white/10 lg:grid-cols-[1.15fr_1fr]"
    >
      <div className="relative min-h-[20rem] p-7 sm:p-10">
        <TrackArt
          className="absolute inset-0 -z-10 size-full text-white/[0.05]"
          animated
        />
        <span
          className="display pointer-events-none absolute -right-4 -bottom-10 -z-10 text-[11rem] leading-none text-white/[0.04] select-none"
          aria-hidden
        >
          R{String(race.round).padStart(2, "0")}
        </span>
        <div className="flex flex-wrap items-center gap-3">
          <StatusBadge
            status={live ? "live" : "upcoming"}
            isNext={!live}
            dict={dict}
          />
          <span className="font-display text-sm font-bold tracking-[0.16em] text-brand-400 uppercase italic">
            {live ? t.liveNow : t.nextRace}
          </span>
          <span className="font-display text-sm font-bold tracking-[0.12em] text-white/60 uppercase italic">
            {t.round} {race.round}
            <span className="text-white/35">/{series.races.length}</span>
          </span>
        </div>
        <h2 lang="en" className="display mt-5 text-5xl sm:text-6xl">
          {race.name}
        </h2>
        <p className="mt-3 text-white/65">
          <LocalTime iso={race.start} lang={lang} format="date" /> –{" "}
          <LocalTime iso={race.end} lang={lang} format="date" />
          {" · "}
          {[race.circuit, race.place].filter(Boolean).join(", ")}{" "}
          {flag(race.country)}
        </p>
        <div className="mt-8">
          {upcoming && (
            <p className="mb-3 text-xs font-bold tracking-[0.2em] text-white/50 uppercase">
              {t.sessions[upcoming.key]} · {dict.countdown.startsIn}
            </p>
          )}
          <Countdown to={target} labels={dict.countdown} />
        </div>
      </div>
      <div className="border-t border-white/10 bg-carbon-950/60 p-7 sm:p-10 lg:border-t-0 lg:border-l">
        <p className="eyebrow">{dict.weekend.sessions}</p>
        <div className="mt-6">
          {race.sessions.length ? (
            <Timetable
              rows={sessionRows(race, dict, now)}
              lang={lang}
              labels={dict.weekend}
              compact
            />
          ) : (
            <p className="text-white/50">{t.sessionsTba}</p>
          )}
        </div>
      </div>
    </article>
  );
}

/** Shown between seasons: the champion and constructor title winners. */
export function SeasonOverCard({
  series,
  dict,
}: {
  series: LiveSeries;
  dict: Dictionary;
}) {
  const t = dict.live;
  const [champ] = series.drivers;
  const [team] = series.teams;
  if (!champ) return null;
  return (
    <article
      data-reveal
      className="force-dark relative isolate overflow-hidden bg-carbon-900 p-7 text-white ring-1 ring-white/10 sm:p-10"
    >
      <TrackArt
        className="absolute inset-0 -z-10 size-full text-white/[0.05]"
        animated
      />
      <div
        className="checker absolute inset-x-0 top-0 h-2 text-white/10"
        aria-hidden
      />
      <p className="font-display text-sm font-bold tracking-[0.16em] text-brand-400 uppercase italic">
        {series.standingsSeason} · {t.seasonOver}
      </p>
      <div className="mt-6 flex flex-wrap items-end gap-x-12 gap-y-6">
        <div>
          <p className="text-[11px] font-bold tracking-[0.2em] text-gold uppercase">
            🏆 {t.champion}
          </p>
          <h2 lang="en" className="display mt-2 text-5xl sm:text-7xl">
            {champ.name} <span className="text-4xl">{flag(champ.country)}</span>
          </h2>
          <p className="mt-2 text-white/60">
            {champ.team} ·{" "}
            <span className="font-display font-bold text-white italic">
              {champ.points}
            </span>{" "}
            {t.points.toLowerCase()}
            {champ.wins != null && ` · ${champ.wins} ${t.wins.toLowerCase()}`}
          </p>
        </div>
        {team && (
          <div className="border-l-2 border-brand-600 pl-5">
            <p className="text-[11px] font-bold tracking-[0.2em] text-white/45 uppercase">
              {series.id === "f1" ? t.constructors : t.manufacturers}
            </p>
            <p lang="en" className="display mt-1 text-3xl">
              {team.name}
            </p>
            <p className="text-sm text-white/55">
              {team.points} {t.points.toLowerCase()}
            </p>
          </div>
        )}
      </div>
      <p className="mt-8 text-sm text-white/50">{t.nextSeasonTba}</p>
    </article>
  );
}

/** Season calendar as a grid of round tiles. */
export function RaceGrid({
  series,
  lang,
  dict,
  now,
}: {
  series: LiveSeries;
  lang: Locale;
  dict: Dictionary;
  now: number;
}) {
  const t = dict.live;
  if (series.races.length === 0) return <EmptyState>{t.noCalendar}</EmptyState>;
  const next = nextRace(series, now);
  return (
    <ol className="grid gap-px bg-white/[0.07] ring-1 ring-white/[0.07] sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {series.races.map((r, i) => {
        const status = raceStatus(r, now);
        const isNext = r.id === next?.id;
        const race = r.sessions.find((s) => s.key === "race");
        return (
          <li
            key={r.id}
            data-reveal
            style={delay(i)}
            className={`relative flex flex-col gap-3 bg-carbon-950 p-5 transition-colors hover:bg-carbon-900 ${isNext ? "bg-carbon-900 ring-2 ring-brand-600 ring-inset" : ""}`}
          >
            <div className="flex items-start justify-between gap-3">
              <span
                className={`display text-4xl tabular-nums ${status === "done" ? "text-white/25" : "text-white/60"}`}
              >
                {String(r.round).padStart(2, "0")}
              </span>
              <StatusBadge status={status} isNext={isNext} dict={dict} />
            </div>
            <div className="min-w-0">
              <h3
                lang="en"
                className={`display text-2xl leading-tight ${status === "done" ? "text-white/70" : ""}`}
              >
                {flag(r.country)} {r.name}
              </h3>
              <p className="mt-1 truncate text-sm text-white/50">
                {[r.circuit, r.place].filter(Boolean).join(" · ")}
              </p>
            </div>
            <p className="mt-auto flex flex-wrap items-baseline justify-between gap-2 border-t border-white/[0.07] pt-3 text-sm">
              <span className="font-display font-bold tabular-nums italic text-white/75">
                <LocalTime iso={r.start} lang={lang} format="date" /> –{" "}
                <LocalTime iso={r.end} lang={lang} format="date" />
              </span>
              {r.winner ? (
                <span
                  lang="en"
                  className="truncate text-xs font-bold tracking-[0.12em] text-gold uppercase"
                >
                  🏆 {r.winner}
                </span>
              ) : race && status !== "done" ? (
                <span className="text-xs text-white/50">
                  {t.sessions.race} <LocalTime iso={race.start} lang={lang} />
                </span>
              ) : null}
            </p>
          </li>
        );
      })}
    </ol>
  );
}

/** A championship table; rows after `limit` fold into a details element. */
export function StandingsTable({
  title,
  rows,
  dict,
  limit = 10,
  showTeam = true,
}: {
  title: string;
  rows: LiveStanding[];
  dict: Dictionary;
  limit?: number;
  showTeam?: boolean;
}) {
  const t = dict.live;
  if (rows.length === 0) return null;
  const leader = rows[0].points;
  const row = (r: LiveStanding, i: number) => (
    <tr
      key={`${r.pos}-${r.name}`}
      className="border-b border-white/[0.06] transition-colors hover:bg-white/[0.03]"
    >
      <td className="w-12 py-3 pr-2 text-center">
        <span
          className={`font-display text-lg font-bold italic tabular-nums ${r.pos <= 3 ? "text-brand-500" : "text-white/55"}`}
        >
          {r.pos}
        </span>
      </td>
      <td className="py-3 pr-3">
        <span className="flex items-center gap-2">
          {r.number != null && (
            <span className="w-7 shrink-0 text-right font-display text-sm font-bold text-white/35 italic tabular-nums">
              {r.number}
            </span>
          )}
          <span className="font-semibold">
            {r.name} <span className="text-sm">{flag(r.country)}</span>
          </span>
        </span>
        {showTeam && r.team && (
          <span className="block text-xs text-white/45 sm:hidden">
            {r.team}
          </span>
        )}
      </td>
      {showTeam && (
        <td className="hidden py-3 pr-3 text-sm text-white/55 sm:table-cell">
          {r.team}
        </td>
      )}
      <td className="hidden w-14 py-3 pr-3 text-right text-sm text-white/55 tabular-nums md:table-cell">
        {r.wins ?? "–"}
      </td>
      <td className="w-24 py-3 text-right">
        <span className="font-display text-lg font-bold italic tabular-nums">
          {r.points}
        </span>
        {i > 0 && (
          <span className="block text-[11px] text-white/35 tabular-nums">
            −{Math.round((leader - r.points) * 10) / 10}
          </span>
        )}
      </td>
    </tr>
  );
  const head = (
    <thead>
      <tr className="border-b border-white/15 text-left text-[11px] font-bold tracking-[0.18em] text-white/45 uppercase">
        <th className="py-3 pr-2 text-center">{t.pos}</th>
        <th className="py-3 pr-3">{t.name}</th>
        {showTeam && (
          <th className="hidden py-3 pr-3 sm:table-cell">{t.team}</th>
        )}
        <th className="hidden py-3 pr-3 text-right md:table-cell">{t.wins}</th>
        <th className="py-3 text-right">{t.points}</th>
      </tr>
    </thead>
  );
  return (
    <div data-reveal className="min-w-0">
      <h3 className="display text-3xl">{title}</h3>
      <table className="mt-5 w-full border-collapse">
        {head}
        <tbody>{rows.slice(0, limit).map(row)}</tbody>
      </table>
      {rows.length > limit && (
        <details className="group/more">
          <summary className="mt-4 inline-flex cursor-pointer list-none items-center gap-2 text-xs font-bold tracking-[0.18em] text-white/50 uppercase transition hover:text-white [&::-webkit-details-marker]:hidden">
            <span className="grid size-5 place-items-center bg-white/10 text-[10px] transition group-open/more:rotate-45">
              ＋
            </span>
            {t.showAll} ({rows.length})
          </summary>
          <table className="w-full border-collapse">
            <tbody>{rows.slice(limit).map((r, i) => row(r, i + limit))}</tbody>
          </table>
        </details>
      )}
    </div>
  );
}

/** Top ten of the latest race. */
export function LastRace({
  series,
  lang,
  dict,
}: {
  series: LiveSeries;
  lang: Locale;
  dict: Dictionary;
}) {
  const t = dict.live;
  const last = series.last;
  if (!last || last.rows.length === 0) return null;
  return (
    <div
      data-reveal
      className="force-dark bg-carbon-900 p-6 text-white ring-1 ring-white/10 sm:p-8"
    >
      <p className="eyebrow">
        {t.lastRace} · <LocalTime iso={last.date} lang={lang} format="date" />
      </p>
      <h3 lang="en" className="display mt-3 text-3xl">
        {last.name}
      </h3>
      <ol className="mt-6 space-y-1">
        {last.rows.slice(0, 10).map((r, i) => (
          <li
            key={`${r.pos}-${r.name}`}
            className={`flex items-center gap-3 px-3 py-2 ${i === 0 ? "bg-brand-600 text-snow" : i < 3 ? "bg-white/[0.06]" : ""}`}
          >
            <span className="w-6 text-center font-display text-lg font-bold italic tabular-nums">
              {r.pos ?? "–"}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{r.name}</span>
              <span
                className={`block truncate text-xs ${i === 0 ? "text-snow/75" : "text-white/45"}`}
              >
                {r.team}
              </span>
            </span>
            <span
              className={`shrink-0 text-right text-sm tabular-nums ${i === 0 ? "" : "text-white/60"}`}
            >
              {r.time}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function Attribution({
  series,
  lang,
  dict,
}: {
  series: LiveSeries;
  lang: Locale;
  dict: Dictionary;
}) {
  const t = dict.live;
  return (
    <p className="text-xs leading-6 text-white/40">
      {t.source}:{" "}
      <a
        href={series.source.url}
        target="_blank"
        rel="noopener noreferrer nofollow"
        className="underline decoration-white/20 underline-offset-4 hover:text-white"
      >
        {series.source.name}
      </a>
      {" · "}
      {t.updated}:{" "}
      <LocalTime iso={series.fetchedAt} lang={lang} format="dayTime" />
      <br />
      {t.disclaimer}
    </p>
  );
}

/** Headlines from RSS feeds: title, source and time only, each linking to the publisher. */
export function Headlines({
  items,
  lang,
  dict,
  columns = 3,
}: {
  items: Headline[];
  lang: Locale;
  dict: Dictionary;
  columns?: 2 | 3;
}) {
  const t = dict.live;
  if (items.length === 0) return <EmptyState>{t.noHeadlines}</EmptyState>;
  return (
    <>
      <ul
        className={`grid gap-px bg-white/[0.07] ring-1 ring-white/[0.07] sm:grid-cols-2 ${columns === 3 ? "lg:grid-cols-3" : ""}`}
      >
        <TeamFirst texts={items.map((h) => h.title)}>
          {items.map((h, i) => (
            <li
              key={h.url}
              data-reveal
              style={delay(i)}
              className="group relative bg-carbon-950 p-5 transition-colors hover:bg-carbon-900"
            >
              <p className="flex items-center gap-2 text-[11px] font-bold tracking-[0.16em] text-white/45 uppercase">
                <span className="text-brand-500">{h.source}</span>
                {h.date && (
                  <>
                    <span aria-hidden>·</span>
                    <LocalTime iso={h.date} lang={lang} format="dayTime" />
                  </>
                )}
              </p>
              <a
                href={h.url}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="mt-2 block font-semibold leading-snug after:absolute after:inset-0 group-hover:text-brand-400"
              >
                {h.title}
                <Arrow
                  dir="external"
                  className="ml-1 size-[0.8em] text-white/35"
                />
              </a>
            </li>
          ))}
        </TeamFirst>
      </ul>
      <p className="mt-4 text-xs text-white/40">{t.headlinesNote}</p>
    </>
  );
}

export function LiveSection({
  eyebrow,
  title,
  children,
  action,
}: {
  eyebrow?: string;
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="mt-20">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h2 className="display mt-2 text-4xl sm:text-5xl">{title}</h2>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
