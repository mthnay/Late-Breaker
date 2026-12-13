import Link from "next/link";
import { Fragment, Suspense, type CSSProperties } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { getDrivers } from "@/lib/drivers";
import { getLiveSeries, type LiveSeries } from "@/lib/live";
import { getEvents, getRecentPodiums, getTeamStats } from "@/lib/events";
import { iconPath } from "@/lib/icons";
import { load } from "@/lib/load";
import { mediaImage } from "@/lib/media";
import { getPosts } from "@/lib/posts";
import { getActiveServices } from "@/lib/services";
import { getSettings } from "@/lib/settings";
import { getSponsors } from "@/lib/sponsors";
import { formatDay, formatTime } from "@/lib/time";
import { nextRace } from "./live";
import { LocalTime } from "./weekend-client";
import { CountUp, Countdown } from "./motion";
import { Tachometer } from "./scenes";
import {
  ArrowLink,
  DriverCard,
  EventCard,
  KindTag,
  Marquee,
  NewsCard,
  ProgramCard,
  SectionHeading,
  SpeedLines,
  SponsorMarquee,
  TrackArt,
  WipeText,
  flag,
} from "./race";
import { Arrow, FlagIcon, LiveDot } from "./icons";

/* Sections of the home page. Each async section loads its own data and renders nothing when empty. */

type P = { lang: Locale; dict: Dictionary };

/* ---------- Hero ---------- */

/** Text whose letters drop in one after another (decorative copy; pair with sr-only text). */
function Letters({ text, className = "", delay = 0 }: { text: string; className?: string; delay?: number }) {
  const words = text.split(" ");
  let i = 0;
  return (
    <span className={className} aria-hidden>
      {words.map((word, w) => (
        <Fragment key={w}>
          {w > 0 && " "}
          <span className="inline-block whitespace-nowrap">
            {[...word].map((ch) => (
              <span key={i} className="letter-in" style={{ "--i": i++, "--base": `${delay}ms` } as CSSProperties}>
                {ch}
              </span>
            ))}
          </span>
        </Fragment>
      ))}
    </span>
  );
}

export function Hero({ lang, dict, children }: P & { children?: React.ReactNode }) {
  const h = dict.hero;
  return (
    <section data-scroll="leave" className="relative isolate flex min-h-[100svh] flex-col overflow-hidden bg-ink pt-28">
      {/* Background: optional photo, carbon texture, red glow, diagonal slab, track line */}
      <Suspense fallback={null}>
        <HeroImage />
      </Suspense>
      <div className="carbon absolute inset-0 -z-10 opacity-80" aria-hidden />
      <div className="absolute top-1/4 -left-1/3 -z-10 size-[80rem] bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-brand-600)_25%,transparent),transparent)]" aria-hidden />
      <div
        className="scene-hero-slab absolute inset-y-0 right-[-10%] -z-10 hidden w-[55%] -skew-x-[16deg] bg-gradient-to-b from-brand-600/90 to-brand-700/60 lg:block"
        style={{ animation: "wipe 1.1s cubic-bezier(.7,0,.2,1) .15s both" }}
        aria-hidden
      >
        <div className="checker absolute inset-y-0 left-0 w-10 text-black/30" />
      </div>
      <TrackArt className="absolute inset-0 -z-10 size-full text-white/[0.03] opacity-50" animated />
      <SpeedLines count={9} />

      <div className="scene-hero-content container-page grid flex-1 items-center gap-12 pb-16 lg:grid-cols-[1.25fr_1fr]">
        <div>
          <p className="eyebrow animate-rise">{h.eyebrow}</p>
          <h1 className="display mt-6 text-[clamp(4.2rem,13vw,10.5rem)]">
            <span className="sr-only">
              {h.titleTop} {h.titleBottom}
            </span>
            <Letters text={h.titleTop} className="block" delay={120} />
            <Letters text={h.titleBottom} className="block text-brand-500 lg:text-white" delay={120 + h.titleTop.length * 38} />
          </h1>
          <p className="mt-8 max-w-xl animate-rise text-lg leading-8 text-white/70 [animation-delay:360ms]">{h.subtitle}</p>
          <div className="mt-10 flex animate-rise flex-wrap gap-4 [animation-delay:480ms]">
            <Link href={`/${lang}/academy`} className="btn-race">
              {h.primary}
            </Link>
            <Link href={`/${lang}/calendar`} className="btn-line">
              {h.secondary}
            </Link>
          </div>
        </div>
        <div className="animate-rise [animation-delay:600ms]">{children}</div>
      </div>

      <div className="scene-hero-hint container-page flex items-center gap-4 pb-8 text-[11px] font-bold tracking-[0.3em] text-white/40 uppercase" aria-hidden>
        <span className="relative h-10 w-px overflow-hidden bg-white/15">
          <span className="absolute inset-x-0 top-0 h-1/2 animate-[scroll-hint_1.8s_ease-in-out_infinite] bg-brand-500" />
        </span>
        {h.scroll}
      </div>
    </section>
  );
}

/** Optional hero photo from /admin/settings, behind the texture. */
async function HeroImage() {
  const s = await load("hero", getSettings, null);
  const img = mediaImage(s?.hero_image || null);
  if (!img) return null;
  return (
    <div className="absolute inset-0 -z-20" aria-hidden>
      {/* eslint-disable-next-line @next/next/no-img-element -- full-bleed background */}
      <img src={img.src} srcSet={img.srcSet} sizes="100vw" alt="" className="size-full object-cover opacity-45" fetchPriority="high" />
      <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/70 to-ink/20" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-transparent to-ink/40" />
    </div>
  );
}

/** Next event with live countdown, shown in the hero. */
export async function NextEventPanel({ lang, dict }: P) {
  const { upcoming } = await load("next-event", () => getEvents(lang), { all: [], now: 0, upcoming: [], past: [] });
  const next = upcoming[0];
  if (!next) return null;
  return (
    <div className="relative bg-ink/85 p-6 ring-1 ring-white/10 sm:p-8">
      <span className="absolute -top-px left-0 h-1 w-24 bg-brand-600" aria-hidden />
      <p className="flex items-center gap-2 text-xs font-bold tracking-[0.25em] text-white/60 uppercase">
        <LiveDot className="size-2" />
        {dict.countdown.title}
      </p>
      <div className="mt-4">
        <KindTag kind={next.kind} discipline={next.discipline} dict={dict} />
      </div>
      <h2 className="display mt-3 text-4xl sm:text-5xl">
        <Link href={`/${lang}/calendar/${next.slug}`} className="hover:text-brand-400">
          {next.title}
        </Link>
      </h2>
      <p className="mt-2 text-sm text-white/60">
        {formatDay(next.starts_at, lang, { weekday: "long" })} · {formatTime(next.starts_at, lang)}
        {next.venue && ` · ${next.venue}`} {flag(next.country)}
      </p>
      <div className="mt-6">
        <Countdown to={new Date(next.starts_at).toISOString()} labels={dict.countdown} />
      </div>
    </div>
  );
}

/* ---------- Results ticker ---------- */

export async function ResultsTicker({ lang, dict }: P) {
  const groups = await load("ticker", () => getRecentPodiums(lang, 3), []);
  if (groups.length === 0) return null;
  return (
    <div className="relative z-10 flex items-stretch border-y border-white/[0.06] bg-carbon-900">
      <p className="flex shrink-0 items-center gap-2 bg-brand-600 px-5 text-snow font-display text-sm font-bold tracking-[0.2em] uppercase italic">
        <FlagIcon /> <span className="hidden sm:inline">{dict.home.resultsTicker}</span>
      </p>
      <Marquee duration={Math.max(30, groups.length * 12)} className="flex-1">
        <ul className="flex items-center">
          {groups.map((g) => (
            <li key={`${g.slug}-${g.class}`} className="flex items-center gap-5 px-8 py-4 text-sm whitespace-nowrap">
              <Link href={`/${lang}/calendar/${g.slug}`} className="font-display text-base font-bold tracking-wide uppercase italic hover:text-brand-400">
                {g.title}
                {g.class && <span className="text-white/45"> · {g.class}</span>}
              </Link>
              {g.results.map((r) => (
                <span key={`${r.position}-${r.name}`} className="flex items-center gap-1.5">
                  <span className={`font-display font-bold italic ${["text-gold", "text-silver", "text-bronze"][(r.position ?? 1) - 1]}`}>P{r.position}</span>
                  <span className={r.driver_slug ? "font-semibold text-white" : "text-white/65"}>{r.name}</span>
                </span>
              ))}
              <span className="h-4 w-px bg-white/15" aria-hidden />
            </li>
          ))}
        </ul>
      </Marquee>
    </div>
  );
}

/* ---------- What we do ---------- */

const PILLAR_ICONS = ["trophy", "flag", "helmet", "camera"];
const PILLAR_LINKS = ["team", "calendar", "academy", "news"];

export function Pillars({ lang, dict }: P) {
  return (
    <section className="relative bg-ink py-24">
      <div className="container-page grid gap-px overflow-hidden bg-white/[0.06] sm:grid-cols-2 lg:grid-cols-4">
        {dict.pillars.map((p, i) => (
          <Link
            key={p.title}
            href={`/${lang}/${PILLAR_LINKS[i]}`}
            data-reveal
            data-scroll
            style={{ "--delay": `${i * 90}ms` } as CSSProperties}
            className="group relative overflow-hidden bg-ink p-8 transition-colors duration-500 hover:bg-carbon-800"
          >
            <span className="scene-float display text-outline absolute -right-2 -bottom-6 text-9xl transition-colors duration-500 group-hover:text-brand-600/20" aria-hidden>
              0{i + 1}
            </span>
            <svg viewBox="0 0 24 24" className="scene-draw size-9 text-brand-500" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d={iconPath(PILLAR_ICONS[i])} pathLength={1} />
            </svg>
            <h2 className="display mt-8 text-3xl">{p.title}</h2>
            <p className="relative mt-3 text-white/55">{p.text}</p>
            <span className="absolute bottom-0 left-0 h-0.5 w-full origin-left scale-x-0 bg-brand-600 transition-transform duration-500 group-hover:scale-x-100" aria-hidden />
          </Link>
        ))}
      </div>
    </section>
  );
}

/* ---------- Stats ---------- */

export async function Stats({ dict }: { dict: Dictionary }) {
  const stats = await load("stats", getTeamStats, null);
  if (!stats) return null;
  const items = [
    [stats.drivers, dict.stats.drivers],
    [stats.races, dict.stats.races],
    [stats.podiums, dict.stats.podiums],
    [stats.wins, dict.stats.wins],
  ] as const;
  // Only show figures that exist; a brand-new site shows nothing rather than zeros.
  const shown = items.filter(([n]) => n > 0);
  if (shown.length < 2) return null;
  return (
    <section data-scroll className="relative isolate overflow-hidden border-y border-white/[0.06] bg-carbon-900 py-20">
      <SpeedLines count={4} />
      <div className="container-page lg:grid lg:grid-cols-[1fr_20rem] lg:items-center lg:gap-16">
        <div>
          <p className="eyebrow" data-reveal>
            {dict.stats.title}
          </p>
          <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-10 sm:gap-10">
            {shown.map(([n, label], i) => (
              <div key={label} data-reveal style={{ "--delay": `${i * 100}ms` } as CSSProperties} className="border-l-2 border-brand-600 pl-4 sm:pl-6">
                <dd className="display text-6xl sm:text-7xl xl:text-8xl">
                  <CountUp value={n} />
                </dd>
                <dt className="mt-2 text-sm font-semibold tracking-[0.2em] text-white/50 uppercase">{label}</dt>
              </div>
            ))}
          </dl>
        </div>
        <Tachometer className="mx-auto mt-14 hidden w-full max-w-xs text-white/50 sm:block lg:mt-0 lg:max-w-none" />
      </div>
    </section>
  );
}

/* ---------- Upcoming events ---------- */

export async function UpcomingEvents({ lang, dict }: P) {
  const { upcoming } = await load("upcoming", () => getEvents(lang), { all: [], now: 0, upcoming: [], past: [] });
  // The first one is already featured in the hero.
  const list = upcoming.slice(1, 4);
  if (list.length === 0) return null;
  return (
    <section className="bg-ink py-24">
      <div className="container-page">
        <SectionHeading eyebrow={dict.home.calendarEyebrow} title={dict.home.calendarTitle} action={{ href: `/${lang}/calendar`, label: dict.home.calendarAll }} />
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {list.map((e, i) => (
            <EventCard key={e.slug} event={e} lang={lang} dict={dict} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- World championships: next F1 and MotoGP race ---------- */

export async function WorldNext({ lang, dict }: P) {
  const [f1, motogp] = await Promise.all([getLiveSeries("f1"), getLiveSeries("motogp")]);
  const list = [f1, motogp].filter((s): s is { data: LiveSeries; now: number } => s.data !== null);
  if (list.length === 0) return null;
  return (
    <section className="relative border-y border-white/[0.06] bg-carbon-950 py-24">
      <div className="container-page">
        <SectionHeading eyebrow={dict.live.eyebrow} title={dict.live.homeTitle} action={{ href: `/${lang}/f1`, label: dict.live.allData }} />
        <div className={`mt-12 grid gap-6 ${list.length > 1 ? "lg:grid-cols-2" : ""}`}>
          {list.map(({ data, now }, i) => (
            <WorldNextCard key={data.id} series={data} now={now} lang={lang} dict={dict} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}

function WorldNextCard({ series, now, lang, dict, index }: { series: LiveSeries; now: number; lang: Locale; dict: Dictionary; index: number }) {
  const t = dict.live;
  const race = nextRace(series, now);
  const href = series.id === "f1" ? `/${lang}/f1` : `/${lang}/f1?s=${series.id}`;
  const main = race?.sessions.find((s) => s.key === "race") ?? race?.sessions[0];
  const live = race ? new Date(race.start).getTime() <= now : false;
  const [leader] = series.drivers;
  // After the last race, or once next year's calendar is out, the table is last season's final order.
  const leaderLabel = !race || series.standingsSeason < series.calendarSeason ? t.champion : t.leader;
  return (
    <Link
      href={href}
      data-reveal
      style={{ "--delay": `${index * 80}ms` } as CSSProperties}
      className="group force-dark relative isolate flex flex-col overflow-hidden bg-carbon-900 p-7 text-white ring-1 ring-white/10 transition duration-300 hover:-translate-y-1 hover:ring-white/25 sm:p-9"
    >
      <TrackArt className="absolute inset-0 -z-10 size-full text-white/[0.04] opacity-35" />
      <div className="flex flex-wrap items-center gap-3">
        <span className="bg-brand-600 px-2.5 py-1 font-display text-sm font-bold tracking-[0.14em] text-snow uppercase italic">{t.series[series.id]}</span>
        {race && (
          <span className="font-display text-sm font-bold tracking-[0.14em] text-white/60 uppercase italic">
            {live ? t.liveNow : t.nextRace} · {t.round} {race.round}
          </span>
        )}
      </div>
      {race ? (
        <>
          <h3 lang="en" className="display mt-5 text-4xl sm:text-5xl">{race.name}</h3>
          <p className="mt-2 text-white/65">
            <LocalTime iso={race.start} lang={lang} format="date" /> – <LocalTime iso={race.end} lang={lang} format="date" />
            {" · "}
            {[race.circuit, race.place].filter(Boolean).join(", ")} {flag(race.country)}
          </p>
          <div className="mt-7">
            <p className="mb-3 text-xs font-bold tracking-[0.2em] text-white/50 uppercase">
              {main ? `${t.sessions[main.key]} · ` : ""}{dict.countdown.startsIn}
            </p>
            <Countdown to={main?.start ?? race.start} labels={dict.countdown} compact />
          </div>
        </>
      ) : (
        <p className="mt-5 text-white/65">{t.nextSeasonTba}</p>
      )}
      <div className="mt-auto flex items-end justify-between gap-4 pt-8">
        {leader ? (
          <p className="text-sm text-white/60">
            <span className="font-semibold tracking-[0.16em] text-white/45 uppercase">{leaderLabel} {series.standingsSeason}</span>
            <br />
            <span lang="en" className="font-display text-xl font-bold text-white uppercase italic">{leader.name}</span>
            <span className="ml-2 tabular-nums">{leader.points} {t.points.toLocaleLowerCase(lang)}</span>
          </p>
        ) : (
          <span />
        )}
        <Arrow className="size-6 text-brand-500" />
      </div>
    </Link>
  );
}

/* ---------- Team ---------- */

export async function TeamSection({ lang, dict }: P) {
  const drivers = await load("team", () => getDrivers(lang), []);
  if (drivers.length === 0) return null;
  return (
    <section className="relative overflow-hidden bg-carbon-950 py-24">
      <p data-scroll className="scene-parallax display text-outline pointer-events-none absolute top-10 left-0 text-[18vw] whitespace-nowrap opacity-60 select-none" aria-hidden>
        {dict.nav.team}
      </p>
      <div className="container-page relative">
        <SectionHeading eyebrow={dict.home.teamEyebrow} title={dict.home.teamTitle} action={{ href: `/${lang}/team`, label: dict.home.teamAll }} />
        <div className="mt-12 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {drivers.slice(0, 4).map((d, i) => (
            <DriverCard key={d.slug} driver={d} lang={lang} dict={dict} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Academy ---------- */

export async function AcademySection({ lang, dict }: P) {
  const programs = await load("programs", () => getActiveServices(lang), []);
  const h = dict.home;
  return (
    <section className="relative isolate overflow-hidden bg-ink py-24">
      <div className="absolute right-0 bottom-0 -z-10 size-[56rem] translate-x-1/3 translate-y-1/3 bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-brand-600)_15%,transparent),transparent)]" aria-hidden />
      <div className="container-page grid gap-12 lg:grid-cols-[1fr_2fr]">
        <div data-reveal="left" className="lg:sticky lg:top-[calc(var(--header-offset)+3rem)] lg:self-start lg:transition-[top] lg:duration-500">
          <p className="eyebrow">{h.academyEyebrow}</p>
          <h2 className="display mt-3 text-5xl sm:text-6xl">
            <WipeText>{h.academyTitle}</WipeText>
          </h2>
          <p className="mt-6 text-lg leading-8 text-white/60">{h.academyText}</p>
          <div className="mt-8">
            <ArrowLink href={`/${lang}/academy`}>{h.academyCta}</ArrowLink>
          </div>
        </div>
        {programs.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2">
            {programs.slice(0, 4).map((p, i) => (
              <ProgramCard key={p.slug} program={p} lang={lang} dict={dict} index={i} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

/* ---------- News ---------- */

export async function LatestNews({ lang, dict }: P) {
  const posts = await load("news", () => getPosts(lang, { limit: 4 }), []);
  if (posts.length === 0) return null;
  // A featured post (if any) leads; otherwise the newest.
  const leadIndex = Math.max(0, posts.findIndex((p) => p.is_featured));
  const ordered = [posts[leadIndex], ...posts.filter((_, i) => i !== leadIndex)].slice(0, 3);
  return (
    <section className="bg-carbon-950 py-24">
      <div className="container-page">
        <SectionHeading eyebrow={dict.home.newsEyebrow} title={dict.home.newsTitle} action={{ href: `/${lang}/news`, label: dict.home.newsAll }} />
        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {ordered.map((p, i) => (
            <NewsCard key={p.slug} post={p} lang={lang} dict={dict} index={i} large={i === 0 && ordered.length === 3} />
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Sponsors ---------- */

export async function SponsorsSection({ lang, dict }: P) {
  const sponsors = await load("sponsors", getSponsors, []);
  if (sponsors.length === 0) return null;
  return (
    <section className="border-y border-white/[0.06] bg-ink py-16">
      <div className="container-page mb-8 flex flex-wrap items-center justify-between gap-4">
        <p className="eyebrow">{dict.home.sponsorsTitle}</p>
        <Link href={`/${lang}/partners`} className="text-sm font-semibold text-white/60 underline-offset-4 hover:text-white hover:underline">
          {dict.home.sponsorsCta} <Arrow />
        </Link>
      </div>
      <SponsorMarquee sponsors={sponsors} />
    </section>
  );
}
