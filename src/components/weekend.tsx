import Link from "next/link";
import type { ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { liveStatus, type LiveStatus, type PublicEvent, type PublicSession } from "@/lib/events";
import { googleCalendarUrl, sessionName } from "@/lib/ics";
import { site } from "@/lib/site";
import { Arrow, CalendarIcon, DownloadIcon } from "./icons";
import { CopyButton, StatusBadge as StatusBadgeView, Timetable, type TimetableRow } from "./weekend-client";
import { MOTO_ENABLED } from "@/lib/features";

const iso = (d: Date | string) => new Date(d).toISOString();

/* ---------- Series sub-navigation (Calendar · Standings · Team · Followed) ---------- */

export function SeriesNav({ lang, dict, active }: { lang: Locale; dict: Dictionary; active: "calendar" | "results" | "team" | "riders" | "athletes" | "world" }) {
  const tabs = [
    ["calendar", dict.nav.calendar],
    ["results", dict.weekend.standings],
    ["team", dict.nav.team],
    ["riders", dict.nav.riders],
    ["athletes", dict.nav.athletes],
    ["world", dict.nav.world],
  ] as const;
  const shown = tabs.filter(([key]) => MOTO_ENABLED || key !== "riders");
  return (
    <nav aria-label={dict.nav.calendar} className="sticky top-(--header-offset) z-30 border-b border-white/[0.07] bg-carbon-950/85 backdrop-blur-md transition-[top] duration-500">
      <div className="container-page flex gap-1 overflow-x-auto [scrollbar-width:none]">
        {shown.map(([key, label]) => (
          <Link
            key={key}
            href={`/${lang}/${key}`}
            aria-current={active === key ? "page" : undefined}
            className="relative px-4 py-4 font-display text-sm font-bold tracking-[0.16em] whitespace-nowrap text-white/50 uppercase italic transition hover:text-white aria-[current=page]:text-white"
          >
            {label}
            {active === key && <span className="absolute inset-x-3 bottom-0 h-[3px] -skew-x-12 bg-brand-600" aria-hidden />}
          </Link>
        ))}
      </div>
    </nav>
  );
}

/* ---------- Breadcrumbs (+ schema.org BreadcrumbList) ---------- */

export function Breadcrumbs({ lang, dict, items }: { lang: Locale; dict: Dictionary; items: { label: string; href?: string }[] }) {
  const all = [{ label: dict.crumbs.home, href: `/${lang}` }, ...items];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: all.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.label, ...(c.href ? { item: `${site.url}${c.href}` } : {}) })),
  };
  return (
    <nav aria-label="Breadcrumb" className="text-xs font-semibold tracking-[0.14em] text-white/45 uppercase">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {all.map((c, i) => (
          <li key={i} className="flex min-w-0 items-center gap-2">
            {i > 0 && <span className="text-brand-500" aria-hidden>/</span>}
            {c.href && i < all.length - 1 ? (
              <Link href={c.href} className="transition hover:text-white">
                {c.label}
              </Link>
            ) : (
              <span aria-current="page" className="truncate text-white/75">
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </nav>
  );
}

/* ---------- Status ---------- */

export function StatusBadge({ status, isNext, dict }: { status: LiveStatus; isNext?: boolean; dict: Dictionary }) {
  return <StatusBadgeView status={status} isNext={isNext} labels={dict.weekend} />;
}

export function RoundTag({ event, dict, className = "" }: { event: Pick<PublicEvent, "round" | "rounds">; dict: Dictionary; className?: string }) {
  if (!event.round) return null;
  return (
    <span className={`font-display font-bold tracking-[0.12em] uppercase italic ${className}`}>
      {dict.weekend.round} {event.round}
      <span className="text-white/35">
        {dict.weekend.of}
        {event.rounds}
      </span>
    </span>
  );
}

/* ---------- Session timetable ---------- */

const time = (d: Date | string) => new Date(d).getTime();

export const sessionStatus = (s: PublicSession, now: number) => liveStatus(time(s.starts_at), time(s.ends_at ?? s.starts_at), now);

/** The weekend's sessions grouped by day, with live/next/done states (computed at request time). */
export function SessionTimetable({ sessions, lang, dict, now, compact = false }: { sessions: PublicSession[]; lang: Locale; dict: Dictionary; now: number; compact?: boolean }) {
  const nextId = sessions.find((s) => sessionStatus(s, now) === "upcoming")?.id;
  const rows: TimetableRow[] = sessions.map((s) => ({
    id: s.id,
    name: sessionName(s, dict.weekend),
    start: iso(s.starts_at),
    end: s.ends_at ? iso(s.ends_at) : null,
    status: sessionStatus(s, now),
    isNext: s.id === nextId,
    highlight: s.kind === "race" || s.kind === "sprint",
  }));
  return <Timetable rows={rows} lang={lang} labels={dict.weekend} compact={compact} />;
}

/* ---------- Track facts ---------- */

export function TrackFacts({ event, lang, dict }: { event: PublicEvent; lang: Locale; dict: Dictionary }) {
  const t = dict.weekend;
  const facts: [string, ReactNode][] = [];
  if (event.track_length_m)
    facts.push([t.length, <>{new Intl.NumberFormat(lang === "tr" ? "tr-TR" : "en-GB", { maximumFractionDigits: 3 }).format(event.track_length_m / 1000)}<small className="ml-1 text-base text-white/50">{t.km}</small></>]);
  if (event.track_turns) facts.push([t.turns, event.track_turns]);
  if (event.laps) facts.push([t.laps, event.laps]);
  if (facts.length === 0) return null;
  return (
    <div>
      <p className="eyebrow">{t.track}</p>
      <dl className="mt-4 grid grid-cols-3 gap-px bg-white/[0.07] ring-1 ring-white/[0.07]">
        {facts.map(([label, value]) => (
          <div key={label} className="bg-carbon-900 px-4 py-4">
            <dd className="display text-3xl tabular-nums">{value}</dd>
            <dt className="mt-1 text-[11px] font-semibold tracking-[0.18em] text-white/45 uppercase">{label}</dt>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* ---------- Calendar menus ---------- */

function Menu({ label, icon, children, align = "left" }: { label: string; icon: ReactNode; children: ReactNode; align?: "left" | "right" }) {
  return (
    <details className="details-menu group/menu relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-2.5 font-display text-sm font-bold tracking-[0.14em] uppercase italic ring-1 ring-white/15 transition select-none hover:ring-white/40 group-open/menu:bg-white group-open/menu:text-ink [&::-webkit-details-marker]:hidden">
        {icon}
        {label}
        <svg viewBox="0 0 24 24" className="size-3.5 transition duration-300 group-open/menu:rotate-180" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden>
          <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      <div className={`absolute top-full z-40 mt-2 w-80 max-w-[85vw] bg-carbon-800 p-2 shadow-2xl ring-1 ring-white/10 ${align === "right" ? "right-0" : "left-0"}`}>
        {children}
      </div>
    </details>
  );
}

const menuItem = "flex items-center gap-3 px-3 py-2.5 text-sm font-semibold transition hover:bg-white/[0.06]";

const calendarIcon = <CalendarIcon />;

export function AddToCalendar({ event, lang, dict }: { event: PublicEvent; lang: Locale; dict: Dictionary }) {
  const t = dict.weekend;
  return (
    <Menu label={t.addToCalendar} icon={calendarIcon}>
      <a href={`/${lang}/calendar/${event.slug}/event.ics`} className={menuItem} download>
        <DownloadIcon /> {t.ics}
      </a>
      <a href={googleCalendarUrl(event, site.url, lang)} target="_blank" rel="noopener noreferrer" className={menuItem}>
        <Arrow dir="external" className="size-4" /> {t.google}
      </a>
    </Menu>
  );
}

export function SubscribeMenu({ lang, dict }: { lang: Locale; dict: Dictionary }) {
  const t = dict.weekend;
  const https = `${site.url}/${lang}/calendar/feed.ics`;
  const webcal = https.replace(/^https?:/, "webcal:");
  return (
    <Menu label={t.subscribe} icon={calendarIcon} align="right">
      <p className="px-3 pt-2 pb-3 text-sm leading-6 text-white/60">{t.subscribeHint}</p>
      <a href={webcal} className={menuItem}>
        <DownloadIcon /> {t.ics}
      </a>
      <a href={`https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`} target="_blank" rel="noopener noreferrer" className={menuItem}>
        <Arrow dir="external" className="size-4" /> {t.google}
      </a>
      <CopyButton value={https} label={t.copyFeed} copiedLabel={t.copied} className={`${menuItem} w-full`} />
    </Menu>
  );
}
