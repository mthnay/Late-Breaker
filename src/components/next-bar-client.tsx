"use client";

import Link from "next/link";
import { useState } from "react";
import { Arrow, LiveDot } from "./icons";
import { useNow } from "./motion";
import { LocalTime } from "./weekend-client";

export type NextBarSession = { label: string; start: string; end: string };

export type NextBarData = {
  href: string;
  /** Short tag on the left: the country flag, or a trophy between seasons. */
  badge: string;
  /** Small line above the title, e.g. "Next Grand Prix · Round 1". */
  kicker: string;
  title: string;
  /** Sessions in order; empty for the champion card (no countdown). */
  sessions: NextBarSession[];
  /** Detail line shown instead of the session list when there are no sessions. */
  note?: string;
  more: string;
};

export type NextBarLabels = { live: string; dayShort: string; open: string; close: string; schedule: string };

const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");

function clock(ms: number, dayShort: string) {
  const d = Math.floor(ms / 86_400_000);
  const hms = `${pad((ms / 3_600_000) % 24)}:${pad((ms / 60_000) % 60)}:${pad((ms / 1000) % 60)}`;
  return d > 0 ? `${d}${dayShort} ${hms}` : hms;
}

/** Bar fixed to the bottom of every page: the next race (or event) and a live countdown to its next session. */
export function NextBarView({ data, lang, labels }: { data: NextBarData; lang: string; labels: NextBarLabels }) {
  const [open, setOpen] = useState(false);
  const now = useNow();
  const t = now ?? 0;
  // The session counted down to: the one running now, else the next one to start.
  const current = data.sessions.find((s) => new Date(s.end).getTime() > t) ?? null;
  const live = now !== null && current !== null && new Date(current.start).getTime() <= now;
  const left = current && now !== null ? Math.max(0, new Date(current.start).getTime() - now) : null;
  const panelId = "next-bar-panel";

  return (
    <>
      {/* Room under the footer so the bar never hides its last line */}
      <div aria-hidden className="h-24 bg-carbon-950" />
      <aside
        aria-label={data.kicker}
        className="fixed bottom-4 left-4 right-20 z-40 sm:right-auto sm:left-1/2 sm:w-[min(40rem,calc(100%-10rem))] sm:-translate-x-1/2"
      >
        <div className="relative overflow-hidden bg-ink/95 text-white shadow-[0_18px_50px_-12px_rgb(0_0_0/0.8)] ring-1 ring-white/15">
          <span className="absolute inset-x-0 top-0 h-0.5 bg-brand-600" aria-hidden />

          {open && data.sessions.length > 0 && (
            <ol id={panelId} className="border-b border-white/10 px-4 pt-4 pb-3 text-sm sm:px-5">
              <li className="mb-2 text-[10px] font-bold tracking-[0.25em] text-white/45 uppercase">{labels.schedule}</li>
              {data.sessions.map((s) => {
                const done = now !== null && new Date(s.end).getTime() <= now;
                const isCurrent = s === current;
                return (
                  <li key={s.start + s.label} className={`flex items-center justify-between gap-4 py-1 ${done ? "text-white/35 line-through" : isCurrent ? "text-white" : "text-white/70"}`}>
                    <span className="flex items-center gap-2 font-semibold">
                      {isCurrent && <span className="size-1.5 bg-brand-500" aria-hidden />}
                      {s.label}
                    </span>
                    <span className="tabular-nums">
                      <LocalTime iso={s.start} lang={lang} format="dayTime" />
                    </span>
                  </li>
                );
              })}
              <li className="mt-2">
                <Link href={data.href} className="inline-flex items-center gap-1.5 font-display text-sm font-bold tracking-wider text-brand-400 uppercase italic hover:text-brand-300">
                  {data.more} <Arrow className="size-3.5" />
                </Link>
              </li>
            </ol>
          )}

          <div className="flex items-stretch">
            <Link href={data.href} className="group flex min-w-0 flex-1 items-center gap-3 py-2.5 pr-2 pl-2.5 sm:gap-4">
              <span
                className="grid h-10 w-10 shrink-0 place-items-center bg-brand-600 text-xl sm:h-11 sm:w-12 sm:text-2xl"
                style={{ clipPath: "polygon(8px 0, 100% 0, calc(100% - 8px) 100%, 0 100%)" }}
                aria-hidden
              >
                {data.badge}
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-1.5 truncate text-[10px] font-bold tracking-[0.2em] text-white/55 uppercase sm:text-[11px]">
                  {live && <LiveDot className="size-1.5" />}
                  {current ? (
                    <>
                      {live ? labels.live : <span className="truncate">{current.label}</span>}
                      <span className="hidden text-white/35 sm:inline">
                        {" · "}
                        <LocalTime iso={current.start} lang={lang} format="dayTime" />
                      </span>
                    </>
                  ) : (
                    data.kicker
                  )}
                </span>
                <span lang="en" className="block truncate font-display text-base font-bold tracking-wide uppercase italic group-hover:text-brand-400 sm:text-lg">
                  {data.title}
                </span>
                {!current && data.note && <span className="block truncate text-xs text-white/50">{data.note}</span>}
              </span>
            </Link>

            {current && (
              <span className="flex shrink-0 items-center self-center bg-white/[0.06] px-2 py-1.5 font-display text-sm font-bold tabular-nums italic ring-1 ring-white/10 sm:px-3 sm:py-2 sm:text-xl" role="timer" aria-live="off">
                {live ? (
                  <span className="text-brand-400">{labels.live}</span>
                ) : (
                  <span suppressHydrationWarning>{left === null ? "--:--:--" : clock(left, labels.dayShort)}</span>
                )}
              </span>
            )}

            {data.sessions.length > 0 ? (
              <button
                type="button"
                onClick={() => setOpen((o) => !o)}
                aria-expanded={open}
                aria-controls={panelId}
                aria-label={open ? labels.close : labels.open}
                className="ml-2 grid w-11 shrink-0 place-items-center border-l border-white/10 text-white/70 transition hover:bg-brand-600 hover:text-snow"
              >
                <Arrow dir={open ? "down" : "up"} className="size-4" />
              </button>
            ) : (
              <Link href={data.href} aria-label={data.more} className="ml-2 grid w-11 shrink-0 place-items-center border-l border-white/10 text-white/70 transition hover:bg-brand-600 hover:text-snow">
                <Arrow className="size-4" />
              </Link>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
