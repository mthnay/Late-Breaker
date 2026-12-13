"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Arrow, LiveDot } from "./icons";
import { Countdown, useNow, type CountdownLabels } from "./motion";
import { LocalTime } from "./weekend-client";

export type NextBarSession = { label: string; start: string; end: string };
export type NextBarRow = { pos: number; name: string; team: string; points: number; wins: number | null; color: string; code: string; flag: string };

export type NextBarData = {
  href: string;
  /** Short tag on the left: the country flag, or a trophy between seasons. */
  badge: string;
  /** Small line above the title, e.g. "Next Grand Prix · Round 1". */
  kicker: string;
  title: string;
  /** Circuit and place, or the event's venue. */
  place?: string;
  /** Sessions in order; empty for the champion card (no countdown). */
  sessions: NextBarSession[];
  /** Detail line shown when there are no sessions. */
  note?: string;
  more: string;
  season: number | null;
  drivers: NextBarRow[];
  teams: NextBarRow[];
};

export type NextBarLabels = {
  live: string;
  dayShort: string;
  open: string;
  close: string;
  schedule: string;
  center: string;
  centerEyebrow: string;
  startsIn: string;
  standings: string;
  drivers: string;
  teams: string;
  pos: string;
  wins: string;
  points: string;
  team: string;
  all: string;
};

const pad = (n: number) => String(Math.floor(n)).padStart(2, "0");

function clock(ms: number, dayShort: string) {
  const d = Math.floor(ms / 86_400_000);
  const hms = `${pad((ms / 3_600_000) % 24)}:${pad((ms / 60_000) % 60)}:${pad((ms / 1000) % 60)}`;
  return d > 0 ? `${d}${dayShort} ${hms}` : hms;
}

/** The session counted down to: the one running now, else the next one to start. */
function currentSession(sessions: NextBarSession[], now: number | null) {
  const t = now ?? 0;
  const current = sessions.find((s) => new Date(s.end).getTime() > t) ?? null;
  const live = now !== null && current !== null && new Date(current.start).getTime() <= now;
  return { current, live };
}

/**
 * Bar fixed to the bottom of every page: the next race (or event) and a live countdown to its next session.
 * Pressing it opens the "F1 centre": the countdown in full, the weekend's schedule and the standings.
 */
export function NextBarView({ data, lang, labels, countdown }: { data: NextBarData; lang: string; labels: NextBarLabels; countdown: CountdownLabels }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const now = useNow();
  const { current, live } = currentSession(data.sessions, now);
  const left = current && now !== null ? Math.max(0, new Date(current.start).getTime() - now) : null;
  const open = () => dialog.current?.showModal();

  return (
    <>
      {/* Room under the footer so the bar never hides its last line */}
      <div aria-hidden className="h-24 bg-carbon-950" />
      <aside aria-label={data.kicker} className="fixed bottom-4 left-4 right-20 z-40 sm:right-auto sm:left-1/2 sm:w-[min(40rem,calc(100%-10rem))] sm:-translate-x-1/2">
        <div className="relative overflow-hidden bg-ink/95 text-white shadow-[0_18px_50px_-12px_rgb(0_0_0/0.8)] ring-1 ring-white/15">
          <span className="absolute inset-x-0 top-0 h-0.5 bg-brand-600" aria-hidden />
          <div className="flex items-stretch">
            <button type="button" onClick={open} aria-haspopup="dialog" className="group flex min-w-0 flex-1 items-center gap-3 py-2.5 pr-2 pl-2.5 text-left sm:gap-4">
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
            </button>

            {current && (
              <span className="flex shrink-0 items-center self-center bg-white/[0.06] px-2 py-1.5 font-display text-sm font-bold tabular-nums italic ring-1 ring-white/10 sm:px-3 sm:py-2 sm:text-xl" role="timer" aria-live="off">
                {live ? <span className="text-brand-400">{labels.live}</span> : <span suppressHydrationWarning>{left === null ? "--:--:--" : clock(left, labels.dayShort)}</span>}
              </span>
            )}

            <button
              type="button"
              onClick={open}
              aria-haspopup="dialog"
              aria-label={labels.open}
              className="ml-2 grid w-11 shrink-0 place-items-center border-l border-white/10 text-white/70 transition hover:bg-brand-600 hover:text-snow"
            >
              <Arrow dir="up" className="size-4" />
            </button>
          </div>
        </div>
      </aside>
      <CenterDialog ref={dialog} data={data} lang={lang} labels={labels} countdown={countdown} />
    </>
  );
}

function CenterDialog({
  ref,
  data,
  lang,
  labels,
  countdown,
}: {
  ref: React.RefObject<HTMLDialogElement | null>;
  data: NextBarData;
  lang: string;
  labels: NextBarLabels;
  countdown: CountdownLabels;
}) {
  const [tab, setTab] = useState<"drivers" | "teams">("drivers");
  const now = useNow();
  const { current } = currentSession(data.sessions, now);
  const rows = tab === "drivers" ? data.drivers : data.teams;

  // The page behind stays put while the centre is open.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const sync = () => (document.documentElement.style.overflow = el.open ? "hidden" : "");
    const obs = new MutationObserver(sync);
    obs.observe(el, { attributes: true, attributeFilter: ["open"] });
    return () => {
      obs.disconnect();
      document.documentElement.style.overflow = "";
    };
  }, [ref]);

  const close = () => ref.current?.close();

  return (
    <dialog
      ref={ref}
      aria-labelledby="f1-center-title"
      // A click on the backdrop (the dialog element itself, outside the panel) closes it.
      onClick={(e) => e.target === e.currentTarget && close()}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(72rem,calc(100%-2rem))] overflow-y-auto bg-carbon-950 p-0 text-white ring-1 ring-white/10 backdrop:bg-black/75 backdrop:backdrop-blur-sm open:animate-[rise_.35s_cubic-bezier(.2,.7,.2,1)]"
    >
      <div className="relative isolate">
        <div className="checker absolute inset-x-0 top-0 h-2 text-white/10" aria-hidden />
        <span className="absolute top-0 left-0 h-1 w-32 bg-brand-600" aria-hidden />
        <div className="p-5 pt-8 sm:p-8 sm:pt-10">
          {/* Header: title, standings switch, close */}
          <div className="flex flex-wrap items-start justify-between gap-5 pr-14 sm:pr-0">
            <div>
              <p className="eyebrow">{labels.centerEyebrow}</p>
              <h2 id="f1-center-title" className="display mt-3 text-5xl sm:text-7xl">
                {labels.center}
              </h2>
            </div>
            <div className="flex items-center gap-3">
              {data.drivers.length > 0 && (
                <div role="tablist" aria-label={labels.standings} className="hidden bg-white/[0.04] p-1 ring-1 ring-white/10 sm:flex">
                  {(["drivers", "teams"] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      role="tab"
                      aria-selected={tab === k}
                      onClick={() => setTab(k)}
                      className="px-4 py-2 font-display text-sm font-bold tracking-wider uppercase italic text-white/55 transition hover:text-white aria-selected:bg-brand-600 aria-selected:text-snow"
                    >
                      {labels[k]}
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={close}
                aria-label={labels.close}
                className="absolute top-6 right-5 grid size-11 place-items-center sm:static bg-white/[0.06] text-lg text-white/70 ring-1 ring-white/10 transition hover:bg-brand-600 hover:text-snow"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-[1.15fr_1fr]">
            {/* Next race and countdown */}
            <section className="relative isolate flex flex-col overflow-hidden bg-carbon-900 p-5 ring-1 ring-white/10 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 bg-brand-600 px-3 py-1 font-display text-xs font-bold tracking-[0.18em] text-snow uppercase italic">
                  <LiveDot className="size-1.5" /> {data.kicker}
                </span>
                {data.sessions.length > 0 && (
                  <span className="text-sm text-white/60">
                    <LocalTime iso={data.sessions[0].start} lang={lang} format="date" /> –{" "}
                    <LocalTime iso={data.sessions[data.sessions.length - 1].start} lang={lang} format="date" />
                  </span>
                )}
              </div>

              <div className="mt-7 flex items-center gap-4 sm:gap-5">
                <span className="text-5xl sm:text-6xl" aria-hidden>
                  {data.badge}
                </span>
                <div className="min-w-0">
                  <h3 lang="en" className="display text-3xl sm:text-5xl">
                    {data.title}
                  </h3>
                  {(data.place || data.note) && <p className="mt-1 text-sm text-white/55">{data.place || data.note}</p>}
                </div>
              </div>

              {current ? (
                <div className="mt-8">
                  <p className="mb-3 text-xs font-bold tracking-[0.2em] text-white/50 uppercase">{labels.startsIn.replace("{s}", current.label)}</p>
                  <div className="sm:hidden">
                    <Countdown to={current.start} labels={countdown} compact />
                  </div>
                  <div className="hidden sm:block">
                    <Countdown to={current.start} labels={countdown} />
                  </div>
                </div>
              ) : (
                data.drivers[0] && (
                  // Between seasons: the champion's season in the countdown's boxes.
                  <dl className="mt-8 grid grid-cols-3 gap-2 sm:gap-3">
                    {[
                      [labels.team, data.drivers[0].team],
                      [labels.points, data.drivers[0].points],
                      [labels.wins, data.drivers[0].wins ?? "–"],
                    ].map(([k, v]) => (
                      <div key={String(k)} className="grid place-items-center bg-white/[0.06] px-2 py-3 text-center ring-1 ring-white/10 sm:py-4">
                        <dd lang="en" className="display max-w-full truncate text-2xl sm:text-4xl">
                          {v}
                        </dd>
                        <dt className="mt-1 text-[10px] font-semibold tracking-[0.2em] text-white/50 uppercase">{k}</dt>
                      </div>
                    ))}
                  </dl>
                )
              )}

              {data.sessions.length > 1 && (
                <ol className="mt-8 border-t border-white/10 pt-4 text-sm">
                  <li className="mb-2 text-[10px] font-bold tracking-[0.25em] text-white/45 uppercase">{labels.schedule}</li>
                  {data.sessions.map((s) => {
                    const done = now !== null && new Date(s.end).getTime() <= now;
                    const isCurrent = s === current;
                    return (
                      <li
                        key={s.start + s.label}
                        className={`flex items-center justify-between gap-4 py-1.5 ${done ? "text-white/35 line-through" : isCurrent ? "text-white" : "text-white/70"}`}
                      >
                        <span className="flex items-center gap-2 font-semibold">
                          <span className={`size-1.5 ${isCurrent ? "bg-brand-500" : "bg-white/15"}`} aria-hidden />
                          {s.label}
                        </span>
                        <span className="tabular-nums">
                          <LocalTime iso={s.start} lang={lang} format="dayTime" />
                        </span>
                      </li>
                    );
                  })}
                </ol>
              )}

              <Link
                href={data.href}
                onClick={close}
                className="mt-auto inline-flex items-center gap-1.5 self-start pt-6 font-display text-sm font-bold tracking-wider text-brand-400 uppercase italic hover:text-brand-300"
              >
                {data.more} <Arrow className="size-3.5" />
              </Link>
            </section>

            {/* Standings */}
            {data.drivers.length > 0 && (
              <section className="flex flex-col bg-carbon-900 ring-1 ring-white/10">
                <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
                  <p className="text-[11px] font-bold tracking-[0.25em] text-white/55 uppercase">
                    {labels.standings}
                    {data.season && <span className="text-white/35"> · {data.season}</span>}
                  </p>
                  <div role="tablist" aria-label={labels.standings} className="flex bg-white/[0.04] p-0.5 ring-1 ring-white/10 sm:hidden">
                    {(["drivers", "teams"] as const).map((k) => (
                      <button
                        key={k}
                        type="button"
                        role="tab"
                        aria-selected={tab === k}
                        onClick={() => setTab(k)}
                        className="px-2.5 py-1 font-display text-xs font-bold tracking-wider uppercase italic text-white/55 aria-selected:bg-brand-600 aria-selected:text-snow"
                      >
                        {labels[k]}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-[2.25rem_1fr_3rem_3.5rem] items-center gap-2 px-4 pt-3 pb-1 text-[10px] font-bold tracking-[0.2em] text-white/40 uppercase sm:px-5">
                  <span>{labels.pos}</span>
                  <span />
                  <span className="text-right">{labels.wins}</span>
                  <span className="text-right">{labels.points}</span>
                </div>
                <ol className="max-h-[26rem] flex-1 overflow-y-auto px-2 pb-2 sm:px-3">
                  {rows.map((r, i) => (
                    <li
                      key={r.name}
                      style={{ "--team": r.color } as CSSProperties}
                      className={`grid grid-cols-[2.25rem_1fr_3rem_3.5rem] items-center gap-2 px-2 py-2.5 ${i === 0 ? "bg-white/[0.07]" : "border-t border-white/[0.05]"}`}
                    >
                      <span className={`font-display text-lg font-bold italic ${["text-gold", "text-silver", "text-bronze"][i] ?? "text-white/45"}`}>{r.pos}</span>
                      <span className="flex min-w-0 items-center gap-3">
                        <span
                          className="grid h-8 w-10 shrink-0 place-items-center bg-(--team) font-display text-[11px] font-bold tracking-wider text-ink italic"
                          style={{ clipPath: "polygon(6px 0, 100% 0, calc(100% - 6px) 100%, 0 100%)" }}
                          aria-hidden
                        >
                          {r.code}
                        </span>
                        <span className="min-w-0">
                          <span lang="en" className="block truncate font-semibold">
                            {r.name} {r.flag}
                          </span>
                          {r.team && <span className="block truncate text-xs text-white/45">{r.team}</span>}
                        </span>
                      </span>
                      <span className="text-right text-white/60 tabular-nums">{r.wins ?? "–"}</span>
                      <span className="text-right font-display text-xl font-bold italic tabular-nums">{r.points}</span>
                    </li>
                  ))}
                </ol>
                <Link
                  href={`/${lang}/f1`}
                  onClick={close}
                  className="flex items-center justify-between gap-2 border-t border-white/10 px-5 py-3 font-display text-sm font-bold tracking-wider text-white/70 uppercase italic hover:text-white"
                >
                  {labels.all} <Arrow className="size-3.5" />
                </Link>
              </section>
            )}
          </div>
        </div>
      </div>
    </dialog>
  );
}
