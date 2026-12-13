import Image from "next/image";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import type { PublicDriver } from "@/lib/drivers";
import type { PublicEvent, PublicResult } from "@/lib/events";
import { iconPath } from "@/lib/icons";
import { mediaImage, mediaUrl } from "@/lib/media";
import type { PublicPost } from "@/lib/posts";
import type { PublicService } from "@/lib/services";
import type { PublicSponsor } from "@/lib/sponsors";
import { dateBadge, formatDay, formatRange, formatTime } from "@/lib/time";
import { Arrow, FlagIcon } from "./icons";
import { MOTO_ENABLED } from "@/lib/features";

/* Shared building blocks for the public motorsport pages (server components). */

const delay = (ms: number) => ({ "--delay": `${ms}ms` }) as CSSProperties;

/** Country code → flag emoji (TR → 🇹🇷). */
export const flag = (code: string) =>
  /^[A-Z]{2}$/.test(code) ? String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0))) : "";

export function Paragraphs({ text, className = "" }: { text: string; className?: string }) {
  const parts = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return (
    <div className={`space-y-5 text-lg leading-8 text-white/75 ${className}`}>
      {parts.map((p, i) => (
        <p key={i} className="whitespace-pre-line">
          {p}
        </p>
      ))}
    </div>
  );
}

/** Dark page header with oversized italic title and moving speed lines. */
export function PageHero({ eyebrow, title, subtitle, children }: { eyebrow?: string; title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <section data-scroll="leave" className="relative isolate overflow-hidden border-b border-white/[0.06] bg-carbon-950 pt-36 pb-16 sm:pt-44 sm:pb-20">
      <div className="carbon absolute inset-0 -z-10 opacity-70" aria-hidden />
      <div className="absolute -top-64 -right-64 -z-10 size-[52rem] bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-brand-600)_20%,transparent),transparent)]" aria-hidden />
      <SpeedLines />
      <div className="scene-hero-content container-page">
        {eyebrow && <p className="eyebrow animate-rise">{eyebrow}</p>}
        <h1 className="display mt-4 animate-rise text-6xl [animation-delay:80ms] sm:text-8xl lg:text-9xl">{title}</h1>
        {subtitle && <p className="mt-6 max-w-2xl animate-rise text-lg text-white/60 [animation-delay:160ms]">{subtitle}</p>}
        {children && <div className="mt-8 animate-rise [animation-delay:240ms]">{children}</div>}
      </div>
    </section>
  );
}

export function SpeedLines({ count = 6 }: { count?: number }) {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="speed-line"
          style={{
            top: `${12 + ((i * 37) % 80)}%`,
            width: `${18 + ((i * 13) % 22)}vw`,
            animationDuration: `${1.1 + ((i * 7) % 10) / 10}s`,
            animationDelay: `${(i * 0.43) % 2.2}s`,
            opacity: 0.25 + ((i * 3) % 5) / 10,
          }}
        />
      ))}
    </div>
  );
}

export function SectionHeading({ eyebrow, title, action }: { eyebrow?: string; title: string; action?: { href: string; label: string } }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-6" data-reveal>
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2 className="display mt-3 text-5xl sm:text-6xl">
          <WipeText>{title}</WipeText>
        </h2>
      </div>
      {action && <ArrowLink href={action.href}>{action.label}</ArrowLink>}
    </div>
  );
}

/** Broadcast-style reveal: a red bar sweeps across, then the text is there. Runs with data-reveal. */
export function WipeText({ children }: { children: ReactNode }) {
  return (
    <span className="wipe-text">
      <span className="wipe-text-inner">{children}</span>
    </span>
  );
}

export function ArrowLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="group inline-flex items-center gap-3 font-display text-base font-bold tracking-[0.15em] text-white uppercase italic"
    >
      {children}
      <span className="grid size-9 place-items-center bg-brand-600 text-snow" aria-hidden>
        <Arrow className="size-4" strokeWidth={2.5} />
      </span>
    </Link>
  );
}

/** Infinite horizontal scroller. Content is rendered twice; the copy is hidden from screen readers. */
export function Marquee({ children, duration = 40, reverse = false, className = "" }: { children: ReactNode; duration?: number; reverse?: boolean; className?: string }) {
  return (
    <div className={`group flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_8%,black_92%,transparent)] ${className}`}>
      <div
        className="flex shrink-0 animate-marquee items-center group-hover:[animation-play-state:paused]"
        style={{ "--marquee-duration": `${duration}s`, animationDirection: reverse ? "reverse" : "normal" } as CSSProperties}
      >
        <div className="flex shrink-0 items-center">{children}</div>
        <div className="flex shrink-0 items-center" aria-hidden>
          {children}
        </div>
      </div>
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="relative overflow-hidden border border-dashed border-white/15 px-6 py-16 text-center text-white/50">
      <div className="checker absolute inset-x-0 top-0 h-2 text-white/10" aria-hidden />
      {children}
    </div>
  );
}

/* ---------- Events ---------- */

export function DateBadge({ date, lang, large = false }: { date: Date; lang: Locale; large?: boolean }) {
  const { day, month } = dateBadge(date, lang);
  return (
    <div className={`grid shrink-0 place-items-center bg-brand-600 text-snow ${large ? "size-24" : "size-16"}`}>
      <span className={`display leading-none ${large ? "text-5xl" : "text-3xl"}`}>{day}</span>
      <span className="-mt-1 font-display text-xs font-bold tracking-[0.2em]">{month}</span>
    </div>
  );
}

export function KindTag({ kind, discipline, dict }: { kind: PublicEvent["kind"]; discipline: PublicEvent["discipline"]; dict: Dictionary }) {
  return (
    <span className="flex flex-wrap gap-1.5 text-[11px] font-bold tracking-[0.18em] uppercase">
      <span className={kind === "race" ? "bg-brand-600 px-2 py-1 text-snow" : "bg-white px-2 py-1 text-ink"}>{dict.kinds[kind]}</span>
      {/* With motorcycles off every event is a car event, so the discipline adds nothing */}
      {MOTO_ENABLED && <span className="bg-white/10 px-2 py-1 text-white/80">{dict.disciplines[discipline]}</span>}
    </span>
  );
}

/** Calendar row: date block, title, venue, actions. */
export function EventRow({ event, lang, dict, index = 0 }: { event: PublicEvent; lang: Locale; dict: Dictionary; index?: number }) {
  const href = `/${lang}/calendar/${event.slug}`;
  return (
    <article
      data-reveal
      style={delay(Math.min(index, 6) * 60)}
      className="group relative flex flex-col gap-5 border-b border-white/[0.07] py-6 transition-colors duration-300 hover:bg-white/[0.025] sm:flex-row sm:items-center sm:px-4"
    >
      <span className="absolute inset-y-0 left-0 w-1 origin-bottom scale-y-0 bg-brand-600 transition-transform duration-300 group-hover:scale-y-100" aria-hidden />
      <DateBadge date={event.starts_at} lang={lang} />
      <div className="min-w-0 flex-1">
        <KindTag kind={event.kind} discipline={event.discipline} dict={dict} />
        <h3 className="display mt-2 text-3xl sm:text-4xl">
          <Link href={href} className="after:absolute after:inset-0">
            {event.title}
          </Link>
        </h3>
        <p className="mt-1 text-sm text-white/55">
          {formatRange(event.starts_at, event.ends_at, lang)} · {formatTime(event.starts_at, lang)}
          {event.venue && ` · ${event.venue}`}
          {event.city && `, ${event.city}`} {flag(event.country)}
        </p>
      </div>
      {event.result_count > 0 ? (
        <span className="relative font-display text-sm font-bold tracking-[0.15em] text-gold uppercase italic"><FlagIcon className="mr-1.5 inline size-[1.15em] align-[-0.2em]" /> {dict.calendar.resultsAvailable}</span>
      ) : (
        <span className="relative font-display text-sm font-bold tracking-[0.15em] text-white/60 uppercase italic transition group-hover:text-white">
          {dict.calendar.details} <Arrow />
        </span>
      )}
    </article>
  );
}

/** Large card for the next event, with image. */
export function EventCard({ event, lang, dict, index = 0 }: { event: PublicEvent; lang: Locale; dict: Dictionary; index?: number }) {
  const img = mediaUrl(event.image_id);
  return (
    <article data-reveal style={delay(index * 90)} className="group card-race flex flex-col hover:-translate-y-1 hover:ring-brand-600/60">
      <div className="relative aspect-[16/10] overflow-hidden bg-carbon-700">
        {img ? (
          <Image src={img} alt="" fill sizes="(min-width: 1024px) 33vw, 100vw" className="object-cover transition duration-700 group-hover:scale-105" />
        ) : (
          <TrackArt className="absolute inset-0 size-full text-white/[0.08]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-carbon-800 via-carbon-800/20 to-transparent" />
        <div className="absolute top-4 left-4">
          <DateBadge date={event.starts_at} lang={lang} />
        </div>
      </div>
      <div className="flex flex-1 flex-col p-6">
        <KindTag kind={event.kind} discipline={event.discipline} dict={dict} />
        <h3 className="display mt-3 text-3xl">
          <Link href={`/${lang}/calendar/${event.slug}`} className="after:absolute after:inset-0">
            {event.title}
          </Link>
        </h3>
        <p className="mt-2 text-sm text-white/55">
          {formatDay(event.starts_at, lang)} · {event.venue || event.city}
        </p>
      </div>
    </article>
  );
}

/** Abstract racetrack outline used when there is no photo. */
export function TrackArt({ className = "", animated = false }: { className?: string; animated?: boolean }) {
  return (
    <svg viewBox="0 0 400 250" className={className} fill="none" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <path
        d="M60 190c-30-10-35-60 0-75l90-40c25-11 45 5 50 25 6 22 30 30 50 18l50-30c30-18 70 5 60 40-6 22-30 30-52 34l-140 26c-30 6-60 10-108 2z"
        stroke="currentColor"
        strokeWidth="14"
        strokeLinejoin="round"
      />
      <path
        d="M60 190c-30-10-35-60 0-75l90-40c25-11 45 5 50 25 6 22 30 30 50 18l50-30c30-18 70 5 60 40-6 22-30 30-52 34l-140 26c-30 6-60 10-108 2z"
        stroke="var(--color-brand-600)"
        strokeWidth="3"
        strokeLinejoin="round"
        strokeDasharray={animated ? "1100" : undefined}
        style={animated ? ({ "--path-length": 1100 } as CSSProperties) : undefined}
        className={animated ? "animate-draw" : "opacity-60"}
      />
    </svg>
  );
}

/* ---------- Results ---------- */

const PODIUM = ["text-gold", "text-silver", "text-bronze"];

export function Position({ result, dict }: { result: Pick<PublicResult, "position" | "status">; dict: Dictionary }) {
  if (result.status !== "finished") return <span className="font-display font-bold text-white/40 italic">{dict.statuses[result.status]}</span>;
  const p = result.position;
  return (
    <span className={`display text-2xl ${p && p <= 3 ? PODIUM[p - 1] : "text-white/80"}`}>{p ?? "–"}</span>
  );
}

export function RiderName({ name, slug, number, lang }: { name: string; slug: string | null; number: number | null; lang: Locale }) {
  return (
    <span className="flex items-center gap-2.5">
      {number !== null && (
        <span className="grid h-6 min-w-8 place-items-center bg-white/10 px-1 font-display text-xs font-bold tabular-nums italic">{number}</span>
      )}
      {slug ? (
        <Link href={`/${lang}/team/${slug}`} className="font-semibold text-white underline-offset-4 hover:text-brand-400 hover:underline">
          {name}
        </Link>
      ) : (
        <span className="text-white/80">{name}</span>
      )}
      {slug && <span className="size-1.5 rounded-full bg-brand-500" aria-hidden />}
    </span>
  );
}

/** Insertion-ordered grouping (Map.groupBy needs Node 21+). */
export function groupBy<T, K>(items: T[], key: (item: T) => K) {
  const map = new Map<K, T[]>();
  for (const item of items) {
    const k = key(item);
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(item);
  }
  return map;
}

/** Results of one event, grouped by class. */
export function ResultsTable({ results, lang, dict }: { results: PublicResult[]; lang: Locale; dict: Dictionary }) {
  const groups = groupBy(results, (r) => r.class);
  const t = dict.results;
  return (
    <div className="space-y-10">
      {[...groups].map(([cls, rows]) => (
        <div key={cls} data-reveal>
          {groups.size > 1 || cls ? <h3 className="display mb-3 text-2xl text-brand-500">{cls || t.overall}</h3> : null}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-[11px] tracking-[0.2em] text-white/40 uppercase">
                <tr className="border-b border-white/10">
                  <th className="w-16 py-3 font-semibold">{t.pos}</th>
                  <th className="py-3 font-semibold">{t.rider}</th>
                  <th className="py-3 font-semibold">{t.team}</th>
                  <th className="py-3 font-semibold">{t.time}</th>
                  <th className="py-3 text-right font-semibold">{t.points}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className={`border-b border-white/[0.06] ${r.driver_slug ? "bg-brand-600/[0.07]" : ""}`}>
                    <td className="py-3">
                      <Position result={r} dict={dict} />
                    </td>
                    <td className="py-3">
                      <RiderName name={r.name} slug={r.driver_slug} number={r.number} lang={lang} />
                    </td>
                    <td className="py-3 text-white/55">{r.team_name}</td>
                    <td className="py-3 font-mono text-white/70 tabular-nums">{r.time_text}</td>
                    <td className="py-3 text-right font-display text-lg font-bold tabular-nums">{r.points || ""}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------- Team ---------- */

export function DriverCard({ driver, lang, dict, index = 0 }: { driver: PublicDriver; lang: Locale; dict: Dictionary; index?: number }) {
  const img = mediaUrl(driver.image_id);
  return (
    <article data-reveal data-scroll style={delay(index * 80)} className="group card-race aspect-[4/5] hover:ring-brand-600/60">
      {driver.number !== null && (
        <span className="scene-float display text-outline absolute -top-4 -right-2 text-[10rem] leading-none transition-colors duration-500 group-hover:text-brand-600/30" aria-hidden>
          {driver.number}
        </span>
      )}
      {img ? (
        <Image
          src={img}
          alt={`${driver.first_name} ${driver.last_name}`}
          fill
          sizes="(min-width: 1024px) 25vw, 50vw"
          className="object-cover grayscale-[35%] transition duration-700 group-hover:scale-105 group-hover:grayscale-0"
        />
      ) : (
        <div className="absolute inset-0 grid place-items-center">
          <svg viewBox="0 0 24 24" className="size-28 text-white/10" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden>
            <path d={iconPath(driver.discipline === "moto" ? "helmet" : "wheel")} />
          </svg>
        </div>
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/30 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-5">
        <p className="text-[11px] font-bold tracking-[0.2em] text-brand-500 uppercase">
          {dict.disciplines[driver.discipline]} {flag(driver.nationality)}
        </p>
        <h3 className="display mt-1 text-4xl">
          <Link href={`/${lang}/team/${driver.slug}`} className="after:absolute after:inset-0">
            <span className="block text-2xl text-white/70">{driver.first_name}</span>
            {driver.last_name}
          </Link>
        </h3>
        {driver.role && <p className="mt-1 text-sm text-white/55">{driver.role}</p>}
      </div>
      <span className="absolute bottom-0 left-0 h-1 w-full origin-left scale-x-0 bg-brand-600 transition-transform duration-500 group-hover:scale-x-100" aria-hidden />
    </article>
  );
}

/* ---------- News ---------- */

export function NewsCard({ post, lang, dict, index = 0, large = false }: { post: PublicPost; lang: Locale; dict: Dictionary; index?: number; large?: boolean }) {
  const img = mediaUrl(post.image_id);
  return (
    <article data-reveal style={delay(index * 80)} className={`group card-race flex flex-col hover:ring-brand-600/50 ${large ? "lg:col-span-2 lg:row-span-2" : ""}`}>
      <div data-scroll className={`relative overflow-hidden bg-carbon-700 ${large ? "aspect-[16/10] lg:aspect-auto lg:flex-1" : "aspect-[16/10]"}`}>
        <div className="scene-zoom absolute inset-0">
          {img ? (
            <Image src={img} alt="" fill sizes={large ? "(min-width: 1024px) 66vw, 100vw" : "(min-width: 1024px) 33vw, 100vw"} className="object-cover transition duration-700 group-hover:scale-105" />
          ) : (
            <TrackArt className="absolute inset-0 size-full text-white/[0.06]" />
          )}
        </div>
        <span className="absolute top-4 left-4 bg-brand-600 text-snow px-2.5 py-1 text-[11px] font-bold tracking-[0.18em] uppercase">
          {dict.categories[post.category]}
        </span>
      </div>
      <div className="flex flex-col p-6">
        <time dateTime={new Date(post.published_at).toISOString()} className="text-xs font-semibold tracking-[0.15em] text-white/45 uppercase">
          {formatDay(post.published_at, lang)}
        </time>
        <h3 className={`display mt-2 ${large ? "text-4xl sm:text-5xl" : "text-3xl"}`}>
          <Link href={`/${lang}/news/${post.slug}`} className="after:absolute after:inset-0 group-hover:text-brand-400">
            {post.title}
          </Link>
        </h3>
        <p className={`mt-3 text-white/60 ${large ? "text-lg" : "line-clamp-3"}`}>{post.excerpt}</p>
      </div>
    </article>
  );
}

/* ---------- Academy ---------- */

export function ProgramCard({ program, lang, dict, index = 0 }: { program: PublicService; lang: Locale; dict: Dictionary; index?: number }) {
  return (
    <article id={program.slug} data-reveal style={delay(index * 80)} className="group card-race flex scroll-mt-28 flex-col p-7 hover:-translate-y-1 hover:ring-brand-600/60">
      <span className="absolute top-0 right-0 h-24 w-24 translate-x-12 -translate-y-12 rotate-45 bg-brand-600/0 transition duration-500 group-hover:bg-brand-600/20" aria-hidden />
      <div className="grid size-14 place-items-center bg-brand-600/10 text-brand-500 ring-1 ring-brand-600/30 transition duration-500 group-hover:bg-brand-600 group-hover:text-white">
        <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d={iconPath(program.icon)} />
        </svg>
      </div>
      <h3 className="display mt-6 text-3xl">{program.title}</h3>
      <p className="mt-3 text-white/60">{program.summary}</p>
      {program.features.length > 0 && (
        <ul className="mt-5 space-y-2 text-sm text-white/75">
          {program.features.map((f) => (
            <li key={f} className="flex gap-3">
              <span className="mt-2 h-0.5 w-3 shrink-0 bg-brand-600" aria-hidden />
              {f}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-7">
        {program.price ? <p className="font-display text-xl font-bold italic">{program.price}</p> : <span />}
        <Link href={`/${lang}/contact?topic=${program.slug}`} className="btn-race px-5 py-2.5 text-sm">
          {dict.academy.book}
        </Link>
      </div>
    </article>
  );
}

/* ---------- Sponsors ---------- */

function SponsorLogo({ sponsor }: { sponsor: PublicSponsor }) {
  const img = mediaImage(sponsor.logo_id, 384);
  const inner = img ? (
    // eslint-disable-next-line @next/next/no-img-element -- logos of unknown aspect ratio
    <img src={img.src} srcSet={img.srcSet} sizes="160px" alt={sponsor.name} loading="lazy" className="max-h-12 w-auto max-w-40 object-contain brightness-0 opacity-60 invert transition duration-300 hover:opacity-100" />
  ) : (
    <span className="display text-3xl text-white/45 transition hover:text-white">{sponsor.name}</span>
  );
  return (
    <li className="flex h-20 shrink-0 items-center px-10">
      {sponsor.url ? (
        <a href={sponsor.url} target="_blank" rel="noopener noreferrer sponsored" aria-label={sponsor.name}>
          {inner}
        </a>
      ) : (
        inner
      )}
    </li>
  );
}

export function SponsorMarquee({ sponsors }: { sponsors: PublicSponsor[] }) {
  // Repeat short lists so the strip is always wider than the screen.
  const items = Array.from({ length: Math.max(1, Math.ceil(8 / sponsors.length)) }, () => sponsors).flat();
  return (
    <Marquee duration={Math.max(25, items.length * 4)}>
      <ul className="flex items-center">
        {items.map((s, i) => (
          <SponsorLogo key={`${s.id}-${i}`} sponsor={s} />
        ))}
      </ul>
    </Marquee>
  );
}

/* ---------- Call to action ---------- */

export function CtaBanner({ lang, dict, href = "contact" }: { lang: Locale; dict: Dictionary; href?: string }) {
  return (
    <section className="relative isolate overflow-hidden force-dark bg-brand-600 text-white">
      <div className="checker absolute inset-y-0 right-0 -z-10 w-1/3 text-black/15 [mask-image:linear-gradient(90deg,transparent,black)]" aria-hidden />
      <SpeedLines count={4} />
      <div className="container-page flex flex-col items-start justify-between gap-8 py-16 md:flex-row md:items-center" data-reveal>
        <div>
          <h2 className="display text-5xl sm:text-7xl">{dict.cta.title}</h2>
          <p className="mt-4 max-w-xl text-lg text-white/85">{dict.cta.text}</p>
        </div>
        <Link
          href={`/${lang}/${href}`}
          className="btn-race shrink-0 bg-ink px-9 py-4 text-lg hover:bg-white hover:text-ink"
        >
          {dict.cta.button}
        </Link>
      </div>
    </section>
  );
}
