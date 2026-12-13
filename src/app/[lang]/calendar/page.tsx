import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type CSSProperties } from "react";
import { Countdown } from "@/components/motion";
import { CtaBanner, DateBadge, EmptyState, KindTag, PageHero, TrackArt, flag } from "@/components/race";
import { RoundTag, SeriesNav, SessionTimetable, StatusBadge, SubscribeMenu } from "@/components/weekend";
import { LocalTime, TimeZoneSwitch } from "@/components/weekend-client";
import { alternatesFor, hasLocale, type Locale } from "@/i18n/config";
import { getDictionary, type Dictionary } from "@/i18n/get-dictionary";
import { eventEnd, eventStart, getEvents, isEventDiscipline, liveStatus, type EventDiscipline, type PublicEvent } from "@/lib/events";
import { sessionName } from "@/lib/ics";
import { mediaUrl } from "@/lib/media";
import { formatRange, seasonOf } from "@/lib/time";
import { Arrow, FlagIcon } from "@/components/icons";
import { MOTO_ENABLED } from "@/lib/features";

export async function generateMetadata({ params }: PageProps<"/[lang]/calendar">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const dict = await getDictionary(lang);
  return {
    title: dict.calendar.title,
    description: dict.calendar.subtitle,
    alternates: { ...alternatesFor(lang, "/calendar"), types: { "text/calendar": `/${lang}/calendar/feed.ics` } },
  };
}

export default async function CalendarPage({ params, searchParams }: PageProps<"/[lang]/calendar">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const dict = await getDictionary(lang);
  return (
    <>
      <PageHero eyebrow={dict.nav.calendar} title={dict.calendar.title} subtitle={dict.calendar.subtitle} />
      <SeriesNav lang={lang} dict={dict} active="calendar" />
      <Suspense fallback={<ListSkeleton />}>
        <Season lang={lang} dict={dict} searchParams={searchParams} />
      </Suspense>
      <CtaBanner lang={lang} dict={dict} />
    </>
  );
}

const FILTERS = ["all", "moto", "auto"] as const;
const iso = (d: Date | string) => new Date(d).toISOString();
const pill =
  "px-4 py-2 font-display text-sm font-bold tracking-[0.15em] uppercase italic ring-1 ring-white/15 transition hover:ring-white/40 aria-[current=page]:bg-brand-600 aria-[current=page]:text-snow aria-[current=page]:ring-brand-600";

async function Season({ lang, dict, searchParams }: { lang: Locale; dict: Dictionary; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const d = sp.d;
  const filter: EventDiscipline | null = MOTO_ENABLED && typeof d === "string" && isEventDiscipline(d) && d !== "both" ? d : null;
  const { all, now } = await getEvents(lang);
  const t = dict.weekend;

  // Seasons that have events, newest first; by default the current one (or the nearest that has events).
  const seasons = [...new Set(all.map((e) => e.season))].sort((a, b) => b - a);
  const current = seasonOf(new Date(now));
  const requested = Number(sp.season);
  const season = seasons.includes(requested)
    ? requested
    : seasons.includes(current)
      ? current
      : (all.find((e) => eventEnd(e) >= now)?.season ?? seasons[0] ?? current);

  // Events open to both disciplines appear under either filter.
  const match = (e: PublicEvent) => !filter || e.discipline === filter || e.discipline === "both";
  const list = all.filter((e) => e.season === season && match(e));
  const status = (e: PublicEvent) => liveStatus(eventStart(e), eventEnd(e), now);
  const races = list.filter((e) => e.kind === "race");
  const racesDone = races.filter((e) => status(e) === "done").length;
  const doneCount = list.filter((e) => status(e) === "done").length;
  const progress = races.length ? racesDone / races.length : list.length ? doneCount / list.length : 0;
  const live = list.find((e) => status(e) === "live");
  const next = live ?? list.find((e) => status(e) === "upcoming");
  const query = (s: number, f: string | null) => {
    const q = new URLSearchParams();
    if (s !== current) q.set("season", String(s));
    if (f) q.set("d", f);
    const str = q.toString();
    return `/${lang}/calendar${str ? `?${str}` : ""}`;
  };

  return (
    <>
      <section className="container-page pt-12">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            {seasons.length > 1 && (
              <nav className="mr-4 flex flex-wrap items-center gap-2" aria-label={t.season}>
                {seasons.map((s) => (
                  <Link key={s} href={query(s, filter)} scroll={false} aria-current={s === season ? "page" : undefined} className={`${pill} text-base`}>
                    {s}
                  </Link>
                ))}
              </nav>
            )}
            {MOTO_ENABLED && (
              <nav className="flex flex-wrap gap-2" aria-label={dict.disciplines.all}>
                {FILTERS.map((f) => {
                  const active = (f === "all" && !filter) || f === filter;
                  return (
                    <Link key={f} href={query(season, f === "all" ? null : f)} scroll={false} aria-current={active ? "page" : undefined} className={pill}>
                      {dict.disciplines[f]}
                    </Link>
                  );
                })}
              </nav>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <TimeZoneSwitch labels={t} />
            <SubscribeMenu lang={lang} dict={dict} />
          </div>
        </div>

        {/* Season header with progress */}
        <div className="mt-14 grid items-end gap-8 border-b border-white/10 pb-10 md:grid-cols-[1fr_minmax(0,26rem)]">
          <div>
            <p className="eyebrow">{t.seasonTitle}</p>
            <h2 className="display mt-3 text-7xl sm:text-8xl">
              {season}
              <span className="text-outline ml-4 text-[0.6em]">{dict.calendar.title}</span>
            </h2>
          </div>
          <div>
            <div className="flex items-baseline justify-between gap-4 font-display font-bold tracking-[0.14em] uppercase italic">
              <span className="text-sm text-white/50">{t.progress}</span>
              <span className="text-2xl tabular-nums">
                {races.length ? racesDone : doneCount}
                <span className="text-white/35">/{races.length || list.length}</span>
              </span>
            </div>
            <div className="mt-3 h-2 overflow-hidden bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-label={t.progress}>
              <div className="season-progress h-full origin-left bg-brand-600" style={{ "--progress": progress } as CSSProperties} />
            </div>
            <p className="mt-3 text-sm text-white/50">
              {races.length} {t.races} · {list.length} {t.events} · {doneCount} {t.completed}
            </p>
          </div>
        </div>
      </section>

      {next && <NextUp event={next} lang={lang} dict={dict} now={now} />}

      <section className="container-page py-14">
        {list.length === 0 ? (
          <EmptyState>{t.noEvents}</EmptyState>
        ) : (
          <ol>
            {list.map((e, i) => (
              <SeasonRow key={e.slug} event={e} lang={lang} dict={dict} index={i} status={status(e)} isNext={e.id === next?.id} now={now} />
            ))}
          </ol>
        )}
      </section>
    </>
  );
}

/** Spotlight for the live or next event: countdown and its timetable. */
function NextUp({ event, lang, dict, now }: { event: PublicEvent; lang: Locale; dict: Dictionary; now: number }) {
  const img = mediaUrl(event.image_id);
  const t = dict.weekend;
  const live = liveStatus(eventStart(event), eventEnd(event), now) === "live";
  // Count down to the next session that hasn't started, else to the event itself.
  const upcomingSession = event.sessions.find((s) => new Date(s.starts_at).getTime() > now);
  const target = upcomingSession?.starts_at ?? event.starts_at;
  return (
    <section className="container-page pt-12">
      <article data-reveal className="force-dark relative isolate grid overflow-hidden bg-carbon-900 text-white ring-1 ring-white/10 lg:grid-cols-[1.15fr_1fr]">
        <div className="relative min-h-[20rem] p-7 sm:p-10">
          {img ? (
            <>
              <Image src={img} alt="" fill sizes="(min-width: 1024px) 55vw, 100vw" className="-z-20 object-cover opacity-45" />
              <div className="absolute inset-0 -z-10 bg-gradient-to-r from-carbon-900 via-carbon-900/80 to-carbon-900/30" />
            </>
          ) : (
            <TrackArt className="absolute inset-0 -z-10 size-full text-white/[0.05]" animated />
          )}
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={live ? "live" : "upcoming"} isNext={!live} dict={dict} />
            <span className="font-display text-sm font-bold tracking-[0.16em] text-brand-400 uppercase italic">{t.nextUp}</span>
            <RoundTag event={event} dict={dict} className="text-sm" />
          </div>
          <h2 className="display mt-5 text-5xl sm:text-6xl">
            <Link href={`/${lang}/calendar/${event.slug}`} className="transition hover:text-brand-400">
              {event.title}
            </Link>
          </h2>
          <p className="mt-3 text-white/65">
            {formatRange(event.starts_at, event.ends_at, lang)}
            {(event.venue || event.city) && ` · ${[event.venue, event.city].filter(Boolean).join(", ")}`} {flag(event.country)}
          </p>
          <div className="mt-8">
            {upcomingSession && (
              <p className="mb-3 text-xs font-bold tracking-[0.2em] text-white/50 uppercase">
                {sessionName(upcomingSession, t)} · {dict.countdown.startsIn}
              </p>
            )}
            <Countdown to={iso(target)} labels={dict.countdown} />
          </div>
          <Link href={`/${lang}/calendar/${event.slug}`} className="btn-race mt-8">
            {t.allSessions} <Arrow />
          </Link>
        </div>
        <div className="border-t border-white/10 bg-carbon-950/60 p-7 sm:p-10 lg:border-t-0 lg:border-l">
          <p className="eyebrow">{t.sessions}</p>
          <div className="mt-6">
            {event.sessions.length ? (
              <SessionTimetable sessions={event.sessions} lang={lang} dict={dict} now={now} compact />
            ) : (
              <p className="text-white/50">{t.noSessions}</p>
            )}
          </div>
        </div>
      </article>
    </section>
  );
}

function SeasonRow({ event, lang, dict, index, status, isNext, now }: { event: PublicEvent; lang: Locale; dict: Dictionary; index: number; status: ReturnType<typeof liveStatus>; isNext: boolean; now: number }) {
  const href = `/${lang}/calendar/${event.slug}`;
  const t = dict.weekend;
  const done = status === "done";
  const race = event.sessions.find((s) => s.kind === "race");
  return (
    <li
      data-reveal
      style={{ "--delay": `${Math.min(index, 6) * 50}ms` } as CSSProperties}
      className={`group relative border-b border-white/[0.07] transition-colors duration-300 hover:bg-white/[0.025] ${isNext ? "bg-white/[0.03]" : ""}`}
    >
      <span className={`absolute inset-y-0 left-0 w-1 origin-bottom bg-brand-600 transition-transform duration-300 ${isNext ? "scale-y-100" : "scale-y-0 group-hover:scale-y-100"}`} aria-hidden />
      <div className="flex flex-col gap-5 py-6 sm:flex-row sm:items-center sm:px-4">
        <div className="flex items-center gap-4 sm:w-40 sm:shrink-0">
          <span className={`display w-12 text-right text-4xl tabular-nums ${done ? "text-white/25" : "text-white/60"}`} aria-hidden>
            {event.round ? String(event.round).padStart(2, "0") : "—"}
          </span>
          <DateBadge date={event.starts_at} lang={lang} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <KindTag kind={event.kind} discipline={event.discipline} dict={dict} />
            <RoundTag event={event} dict={dict} className="text-xs text-white/60" />
            <StatusBadge status={status} isNext={isNext} dict={dict} />
            {event.reg_open && !done && (
              <span className="inline-flex items-center gap-1.5 bg-gold/15 px-2.5 py-1 text-[11px] font-bold tracking-[0.2em] text-gold uppercase ring-1 ring-gold/40">
                ✎ {dict.register.open}
              </span>
            )}
          </div>
          <h3 className={`display mt-2 text-3xl sm:text-4xl ${done ? "text-white/70" : ""}`}>
            <Link href={href} className="after:absolute after:inset-0">
              {event.title}
            </Link>
          </h3>
          <p className="mt-1 text-sm text-white/55">
            {formatRange(event.starts_at, event.ends_at, lang)}
            {race && !done && (
              <>
                {" · "}
                {dict.weekend.sessionKinds.race} <LocalTime iso={iso(race.starts_at)} lang={lang} format="dayTime" />
              </>
            )}
            {event.venue && ` · ${event.venue}`}
            {event.city && `, ${event.city}`} {flag(event.country)}
          </p>
        </div>
        <div className="relative flex shrink-0 flex-col items-start gap-2 sm:items-end">
          {event.winner ? (
            <span className="flex items-center gap-2 text-sm">
              <span className="text-[11px] font-bold tracking-[0.2em] text-gold uppercase">🏆 {t.winner}</span>
              <span className="font-display text-lg font-bold uppercase italic">{event.winner.name}</span>
            </span>
          ) : event.result_count > 0 ? (
            <span className="font-display text-sm font-bold tracking-[0.15em] text-gold uppercase italic"><FlagIcon className="mr-1.5 inline size-[1.15em] align-[-0.2em]" /> {dict.calendar.resultsAvailable}</span>
          ) : (
            <span className="font-display text-sm font-bold tracking-[0.15em] text-white/60 uppercase italic transition group-hover:text-white">
              {dict.calendar.details} <Arrow />
            </span>
          )}
        </div>
      </div>
      {event.sessions.length > 0 && !done && (
        <details className="relative z-10 -mt-3 pb-5 sm:ml-44 sm:px-4">
          <summary className="inline-flex cursor-pointer list-none items-center gap-2 text-xs font-bold tracking-[0.18em] text-white/50 uppercase transition hover:text-white [&::-webkit-details-marker]:hidden">
            <span className="grid size-5 place-items-center bg-white/10 text-[10px] transition [details[open]_&]:rotate-45">＋</span>
            {t.showSessions} ({event.sessions.length})
          </summary>
          <div className="mt-5 max-w-2xl">
            <SessionTimetable sessions={event.sessions} lang={lang} dict={dict} now={now} compact />
          </div>
        </details>
      )}
    </li>
  );
}

function ListSkeleton() {
  return (
    <div className="container-page space-y-4 py-16" aria-hidden>
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="h-24 animate-pulse bg-white/[0.04]" />
      ))}
    </div>
  );
}
