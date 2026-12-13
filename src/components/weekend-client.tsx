"use client";

import { useState, useSyncExternalStore } from "react";
import { CheckIcon, ClockIcon, CopyIcon, PlayIcon } from "./icons";

/* ---------- Time zone preference: track (Turkey) time or the visitor's own ---------- */

const TZ_KEY = "lb-tz";
const TRACK_TZ = "Europe/Istanbul";
type TzMode = "track" | "local";
const listeners = new Set<() => void>();

function subscribeTz(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => e.key === TZ_KEY && cb();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}
function readTz(): TzMode {
  try {
    return localStorage.getItem(TZ_KEY) === "local" ? "local" : "track";
  } catch {
    return "track";
  }
}
function setTz(mode: TzMode) {
  try {
    if (mode === "local") localStorage.setItem(TZ_KEY, "local");
    else localStorage.removeItem(TZ_KEY);
  } catch {
    /* private mode: preference just isn't kept */
  }
  listeners.forEach((l) => l());
}
// The server (and hydration) always renders Turkey time; the visitor's choice applies right after.
const useTz = () => useSyncExternalStore(subscribeTz, readTz, () => "track" as const);

const intlLocale = (lang: string) => (lang === "tr" ? "tr-TR" : "en-GB");

const FORMATS: Record<string, Intl.DateTimeFormatOptions> = {
  time: { hour: "2-digit", minute: "2-digit" },
  weekday: { weekday: "short" },
  day: { weekday: "long", day: "numeric", month: "long" },
  dayTime: { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" },
  date: { day: "numeric", month: "short" },
  dateTime: { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" },
};

/** A date/time shown in Turkey time or, if the visitor chose so, in their own time zone. */
export function LocalTime({ iso, lang, format = "time" }: { iso: string; lang: string; format?: keyof typeof FORMATS }) {
  const mode = useTz();
  const text = new Intl.DateTimeFormat(intlLocale(lang), { ...FORMATS[format], timeZone: mode === "local" ? undefined : TRACK_TZ }).format(new Date(iso));
  return (
    <time dateTime={iso} suppressHydrationWarning>
      {text}
    </time>
  );
}

/** Two-way switch between Turkey time and the visitor's time zone. */
export function TimeZoneSwitch({ labels }: { labels: { trackTime: string; myTime: string; timeLabel: string } }) {
  const mode = useTz();
  const zone = useSyncExternalStore(
    subscribeTz,
    () => Intl.DateTimeFormat().resolvedOptions().timeZone,
    () => "",
  );
  const options: [TzMode, string][] = [
    ["track", `${labels.trackTime} · GMT+3`],
    ["local", zone && zone !== TRACK_TZ ? `${labels.myTime} · ${zone.split("/").pop()?.replace(/_/g, " ")}` : labels.myTime],
  ];
  return (
    <div role="radiogroup" aria-label={labels.timeLabel} className="group inline-flex items-center gap-1 bg-white/[0.04] p-1 ring-1 ring-white/10">
      <ClockIcon className="mx-1.5 size-4 text-white/40" />
      {options.map(([value, label]) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={mode === value}
          onClick={() => setTz(value)}
          className="px-3 py-1.5 text-xs font-bold tracking-[0.12em] whitespace-nowrap text-white/55 uppercase transition hover:text-white aria-checked:bg-brand-600 aria-checked:text-snow"
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/* ---------- Session timetable, grouped by day in the chosen time zone ---------- */

export type TimetableRow = { id: number; name: string; start: string; end: string | null; status: "live" | "upcoming" | "done"; isNext: boolean; highlight: boolean };
export type StatusLabels = { live: string; next: string; done: string };

export function StatusBadge({ status, isNext, labels }: { status: TimetableRow["status"]; isNext?: boolean; labels: StatusLabels }) {
  if (status === "live") {
    return (
      <span className="inline-flex items-center gap-2 bg-brand-600 px-2.5 py-1 text-[11px] font-bold tracking-[0.2em] text-snow uppercase">
        <span className="relative flex size-2">
          <span className="absolute inset-0 animate-ping rounded-full bg-snow/80" />
          <span className="relative size-2 rounded-full bg-snow" />
        </span>
        {labels.live}
      </span>
    );
  }
  if (isNext) return <span className="inline-flex bg-white px-2.5 py-1 text-[11px] font-bold tracking-[0.2em] text-ink uppercase">{labels.next}</span>;
  if (status === "done") return <span className="inline-flex px-0.5 py-1 text-[11px] font-bold tracking-[0.2em] text-white/40 uppercase">✓ {labels.done}</span>;
  return null;
}

export function Timetable({ rows, lang, labels, compact }: { rows: TimetableRow[]; lang: string; labels: StatusLabels; compact: boolean }) {
  const mode = useTz();
  const dayFmt = new Intl.DateTimeFormat(intlLocale(lang), { ...FORMATS.day, timeZone: mode === "local" ? undefined : TRACK_TZ });
  const days = new Map<string, TimetableRow[]>();
  for (const r of rows) {
    const key = dayFmt.format(new Date(r.start));
    days.set(key, [...(days.get(key) ?? []), r]);
  }
  return (
    <div className={compact ? "space-y-5" : "space-y-8"}>
      {[...days].map(([day, list]) => (
        <div key={day}>
          <p className={`font-display font-bold tracking-[0.16em] text-white/45 uppercase italic ${compact ? "text-xs" : "text-sm"}`}>{day}</p>
          <ol className="mt-3 border-l-2 border-white/10">
            {list.map((s) => (
              <li
                key={s.id}
                className={`relative -ml-[2px] flex flex-wrap items-center gap-x-4 gap-y-1 border-l-2 py-3 pl-5 ${
                  s.status === "live" ? "border-brand-500 bg-brand-600/10" : s.isNext ? "border-white" : "border-transparent"
                } ${s.status === "done" ? "opacity-55" : ""}`}
              >
                <span
                  className={`absolute top-1/2 -left-[7px] size-3 -translate-y-1/2 rotate-45 ${
                    s.status === "live" ? "animate-pulse bg-brand-500" : s.highlight ? "bg-brand-600" : "bg-carbon-600 ring-2 ring-carbon-950"
                  }`}
                  aria-hidden
                />
                <span className={`w-28 shrink-0 font-display font-bold tabular-nums italic ${compact ? "text-base" : "text-lg"}`}>
                  <LocalTime iso={s.start} lang={lang} />
                  {s.end && (
                    <span className="text-white/40">
                      {" – "}
                      <LocalTime iso={s.end} lang={lang} />
                    </span>
                  )}
                </span>
                <span className={`display flex-1 ${compact ? "text-xl" : "text-2xl"} ${s.highlight ? "text-white" : "text-white/85"}`}>{s.name}</span>
                <StatusBadge status={s.status} isNext={s.isNext} labels={labels} />
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}

/* ---------- Copy & share ---------- */

export function CopyButton({ value, label, copiedLabel, className = "" }: { value: string; label: string; copiedLabel: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          window.prompt(label, value);
        }
      }}
      className={className}
      aria-live="polite"
    >
      {copied ? (
        <span key="done" className="pop-in inline-flex items-center gap-1.5">
          <CheckIcon /> {copiedLabel}
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5">
          <CopyIcon /> {label}
        </span>
      )}
    </button>
  );
}

const noop = () => () => {};

/** Share links that need no third-party scripts, plus the phone's share sheet where available. */
export function ShareBar({ url, title, labels }: { url: string; title: string; labels: { title: string; copy: string; copied: string; native: string } }) {
  const canShare = useSyncExternalStore(noop, () => typeof navigator.share === "function", () => false);
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const links: [string, string][] = [
    ["X", `https://x.com/intent/post?text=${t}&url=${u}`],
    ["WhatsApp", `https://wa.me/?text=${t}%20${u}`],
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${u}`],
    ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${u}`],
    ["Telegram", `https://t.me/share/url?url=${u}&text=${t}`],
  ];
  const chip =
    "inline-flex items-center gap-1.5 px-3 py-2 font-display text-xs font-bold tracking-[0.14em] uppercase italic ring-1 ring-white/12 transition hover:bg-brand-600 hover:text-snow hover:ring-brand-600";
  return (
    <div>
      <p className="eyebrow">{labels.title}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {canShare && (
          <button type="button" className={chip} onClick={() => navigator.share({ url, title }).catch(() => {})}>
            {labels.native}
          </button>
        )}
        {links.map(([name, href]) => (
          <a key={name} href={href} target="_blank" rel="noopener noreferrer" className={chip}>
            {name}
          </a>
        ))}
        <CopyButton value={url} label={labels.copy} copiedLabel={labels.copied} className={chip} />
      </div>
    </div>
  );
}

/* ---------- Video: loads the player only after a click ---------- */

export function VideoFacade({ embed, thumb, fallback = null, title, playLabel }: { embed: string; thumb: string | null; fallback?: string | null; title: string; playLabel: string }) {
  const [playing, setPlaying] = useState(false);
  const [poster, setPoster] = useState(thumb ?? fallback);
  return (
    <div className="relative aspect-video overflow-hidden bg-carbon-800 ring-1 ring-white/10">
      {playing ? (
        <iframe
          src={embed}
          title={title}
          className="absolute inset-0 size-full"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : (
        <button type="button" onClick={() => setPlaying(true)} className="group absolute inset-0 grid place-items-center" aria-label={`${playLabel}: ${title}`}>
          {poster && (
            // eslint-disable-next-line @next/next/no-img-element -- remote video poster, loaded lazily
            <img src={poster} alt="" onError={() => setPoster((p) => (p !== fallback ? fallback : null))} loading="lazy" className="absolute inset-0 size-full object-cover opacity-70 transition duration-500 group-hover:scale-105 group-hover:opacity-90" />
          )}
          <span className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" aria-hidden />
          <span className="icon-play-ring relative grid size-20 place-items-center rounded-full bg-brand-600 text-snow shadow-[0_0_0_10px_rgb(225_6_0/0.25)] transition group-hover:scale-110">
            <PlayIcon />
          </span>
        </button>
      )}
    </div>
  );
}
