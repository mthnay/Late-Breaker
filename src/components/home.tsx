import Link from "next/link";
import { Fragment, Suspense, type CSSProperties } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { faceOf, getDriverFaces } from "@/lib/driver-faces";
import { teamColorByName } from "@/lib/f1-teams";
import { getLiveSeries, type LiveSeries } from "@/lib/live";
import { getEvents, getRecentPodiums } from "@/lib/events";
import { iconPath } from "@/lib/icons";
import { load } from "@/lib/load";
import { mediaImage } from "@/lib/media";
import { getPosts } from "@/lib/posts";
import { getSettings } from "@/lib/settings";
import { getSponsors } from "@/lib/sponsors";
import { formatDay, formatTime } from "@/lib/time";
import { nextRace } from "./live";
import { DriverFace } from "./driver-face";
import { LocalTime } from "./weekend-client";
import { Countdown } from "./motion";
import {
  KindTag,
  Marquee,
  NewsCard,
  SectionHeading,
  SpeedLines,
  SponsorMarquee,
  TrackArt,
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
            <Link href={`/${lang}/f1`} className="btn-race">
              {h.primary}
            </Link>
            <Link href={`/${lang}/f1/weekend`} className="btn-line">
              {h.secondary}
            </Link>
          </div>
          <p className="mt-6 animate-rise text-xs text-white/40 [animation-delay:540ms]">{h.note}</p>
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

/**
 * The hero's right side: the next Formula 1 Grand Prix with a countdown to its race (or to the start of
 * its weekend). Without F1 data it falls back to the site's own next event.
 */
export async function HeroNextPanel({ lang, dict }: P) {
  const { data, now } = await getLiveSeries("f1");
  const race = data ? nextRace(data, now) : null;
  const t = dict.live;
  const h = dict.hero;
  // Between seasons (no calendar for next year yet): the new world champion instead of a countdown.
  const [champ] = data?.drivers ?? [];
  if (!race && data && champ) {
    return (
      <Link href={`/${lang}/f1`} className="group relative block bg-ink/85 p-6 ring-1 ring-white/10 transition hover:ring-white/25 sm:p-8">
        <span className="absolute -top-px left-0 h-1 w-24 bg-gold" aria-hidden />
        <p className="text-xs font-bold tracking-[0.25em] text-white/60 uppercase">
          {data.standingsSeason} · {t.seasonOver}
        </p>
        <p className="mt-5 text-[11px] font-bold tracking-[0.2em] text-gold uppercase">🏆 {t.champion}</p>
        <h2 lang="en" className="display mt-2 text-4xl group-hover:text-brand-400 sm:text-5xl">
          {champ.name} {flag(champ.country)}
        </h2>
        <p className="mt-2 text-sm text-white/60">
          {champ.team} · <span className="font-display font-bold text-white italic">{champ.points}</span> {t.points.toLowerCase()}
          {champ.wins != null && ` · ${champ.wins} ${t.wins.toLowerCase()}`}
        </p>
        <p className="mt-6 border-t border-white/10 pt-4 text-sm text-white/50">{t.nextSeasonTba}</p>
      </Link>
    );
  }
  if (!race) return <NextEventPanel lang={lang} dict={dict} />;
  const main = race.sessions.find((s) => s.key === "race") ?? race.sessions[0];
  const underway = new Date(race.start).getTime() <= now;
  return (
    <Link href={`/${lang}/f1/weekend`} className="group relative block bg-ink/85 p-6 ring-1 ring-white/10 transition hover:ring-white/25 sm:p-8">
      <span className="absolute -top-px left-0 h-1 w-24 bg-brand-600" aria-hidden />
      <p className="flex items-center gap-2 text-xs font-bold tracking-[0.25em] text-white/60 uppercase">
        <LiveDot className="size-2" />
        {underway ? h.liveGp : h.nextGp}
        <span className="text-white/35">
          · {t.round} {race.round}
        </span>
      </p>
      <h2 lang="en" className="display mt-4 text-4xl group-hover:text-brand-400 sm:text-5xl">
        {flag(race.country)} {race.name}
      </h2>
      <p className="mt-2 text-sm text-white/60">
        <LocalTime iso={race.start} lang={lang} format="date" /> – <LocalTime iso={race.end} lang={lang} format="date" />
        {" · "}
        {[race.circuit, race.place].filter(Boolean).join(", ")}
      </p>
      {main && (
        <div className="mt-6">
          <Countdown to={main.start} labels={dict.countdown} />
        </div>
      )}
    </Link>
  );
}

/** Next event with live countdown, shown in the hero when there is no F1 data. */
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

/* ---------- F1 results ticker: podiums of the latest Grands Prix ---------- */

export async function F1ResultsTicker({ lang, dict }: P) {
  const { data } = await getLiveSeries("f1");
  const done = (data?.races ?? []).filter((r) => r.winner).slice(-4).reverse();
  if (done.length === 0) return <ResultsTicker lang={lang} dict={dict} />;
  return (
    <div className="relative z-10 flex items-stretch border-y border-white/[0.06] bg-carbon-900">
      <p className="flex shrink-0 items-center gap-2 bg-brand-600 px-5 text-snow font-display text-sm font-bold tracking-[0.2em] uppercase italic">
        <FlagIcon /> <span className="hidden sm:inline">{dict.home.resultsTicker}</span>
      </p>
      <Marquee duration={Math.max(30, done.length * 12)} className="flex-1">
        <ul className="flex items-center">
          {done.map((r) => (
            <li key={r.id} className="flex items-center gap-5 px-8 py-4 text-sm whitespace-nowrap">
              <Link href={`/${lang}/f1`} lang="en" className="font-display text-base font-bold tracking-wide uppercase italic hover:text-brand-400">
                {flag(r.country)} {r.name}
              </Link>
              {[r.winner, ...r.podium].map((name, i) => (
                <span key={`${i}-${name}`} className="flex items-center gap-1.5">
                  <span className={`font-display font-bold italic ${["text-gold", "text-silver", "text-bronze"][i]}`}>P{i + 1}</span>
                  <span lang="en" className={i === 0 ? "font-semibold text-white" : "text-white/65"}>{name}</span>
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

const PILLAR_ICONS = ["stopwatch", "flag", "helmet", "camera"];
const PILLAR_LINKS = ["f1/weekend", "f1", "f1/drivers", "news"];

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

/* ---------- F1 standings: top of the drivers' and constructors' tables ---------- */

export async function F1Standings({ lang, dict }: P) {
  const { data } = await getLiveSeries("f1");
  if (!data || data.drivers.length === 0) return null;
  const faces = await getDriverFaces();
  const t = dict.live;
  const h = dict.home.f1;
  const tables = [
    { title: t.drivers, rows: data.drivers.slice(0, 5), driver: true },
    { title: t.constructors, rows: data.teams.slice(0, 5), driver: false },
  ].filter((x) => x.rows.length > 0);
  return (
    <section className="relative overflow-hidden bg-carbon-950 py-24">
      <p data-scroll className="scene-parallax display text-outline pointer-events-none absolute top-10 left-0 text-[18vw] whitespace-nowrap opacity-60 select-none" aria-hidden>
        {h.standingsWord}
      </p>
      <div className="container-page relative">
        <SectionHeading eyebrow={`${data.standingsSeason} · ${h.standings}`} title={h.standingsTitle} action={{ href: `/${lang}/f1`, label: t.allData }} />
        <div className={`mt-12 grid gap-6 ${tables.length > 1 ? "lg:grid-cols-2" : ""}`}>
          {tables.map((tb, ti) => (
            <div key={tb.title} data-reveal style={{ "--delay": `${ti * 90}ms` } as CSSProperties} className="bg-carbon-900 ring-1 ring-white/10">
              <p className="border-b border-white/10 px-6 py-4 font-display text-sm font-bold tracking-[0.16em] text-white/60 uppercase italic">{tb.title}</p>
              <ol>
                {tb.rows.map((r, i) => (
                  <li key={r.name} className="flex items-center gap-4 border-b border-white/[0.06] px-6 py-3.5 last:border-0">
                    <span className={`w-7 font-display text-xl font-bold italic ${["text-gold", "text-silver", "text-bronze"][i] ?? "text-white/40"}`}>{r.pos}</span>
                    {tb.driver && (
                      <DriverFace
                        src={faceOf(faces, r.name)?.src}
                        credit={faceOf(faces, r.name)?.credit}
                        code={r.name.split(" ").at(-1)?.slice(0, 3).toUpperCase() ?? ""}
                        color={teamColorByName(r.team)}
                        className="h-10 w-12"
                      />
                    )}
                    <span className="min-w-0 flex-1">
                      <span lang="en" className="block truncate font-semibold text-white">
                        {r.name} {tb.driver && flag(r.country)}
                      </span>
                      {tb.driver && r.team && <span className="block truncate text-xs text-white/50">{r.team}</span>}
                    </span>
                    <span className="font-display text-xl font-bold text-white italic">{r.points}</span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
        {Object.keys(faces).length > 0 && <p className="mt-4 text-[11px] text-white/35">{dict.f1.facesCredit}</p>}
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
