import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { F1Nav, fill } from "@/components/f1";
import { TrackMap } from "@/components/f1-circuit";
import { CircuitHistory } from "@/components/f1-circuit-client";
import { Arrow } from "@/components/icons";
import { LiveSection } from "@/components/live";
import { Countdown } from "@/components/motion";
import { EmptyState, Paragraphs, flag } from "@/components/race";
import { SeriesNav } from "@/components/weekend";
import { LocalTime } from "@/components/weekend-client";
import { CIRCUIT_SHAPES } from "@/content/circuits";
import { alternatesFor, hasLocale } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { teamColor } from "@/lib/f1-teams";
import { getCircuitNotes, parseHotspots, type F1CircuitNoteRow } from "@/lib/f1-notes";
import { getLiveSeries } from "@/lib/live";
import { COUNTRY } from "@/lib/live/f1";
import { F1_CIRCUIT_ID_RE, cachedCircuitHistory, circuitStats, type CircuitHistory as History } from "@/lib/live/f1-circuits";
import { load } from "@/lib/load";

export async function generateMetadata({ params }: PageProps<"/[lang]/f1/circuits/[id]">): Promise<Metadata> {
  const { lang, id } = await params;
  if (!hasLocale(lang) || !F1_CIRCUIT_ID_RE.test(id)) return {};
  const dict = await getDictionary(lang);
  const name = CIRCUIT_SHAPES[id]?.name ?? (await cachedCircuitHistory(id).catch(() => null))?.name;
  if (!name) return {};
  return { title: name, description: dict.f1.circuitsSubtitle, alternates: alternatesFor(lang, `/f1/circuits/${id}`) };
}

export default async function F1CircuitPage({ params }: PageProps<"/[lang]/f1/circuits/[id]">) {
  const { lang, id } = await params;
  if (!hasLocale(lang) || !F1_CIRCUIT_ID_RE.test(id)) notFound();
  const dict = await getDictionary(lang);
  const t = dict.f1;
  const [history, notes, live] = await Promise.all([
    load<History | null | "unavailable">(`f1:circuit:${id}`, () => cachedCircuitHistory(id), "unavailable"),
    load("f1:circuit-notes", getCircuitNotes, new Map<string, F1CircuitNoteRow>()),
    getLiveSeries("f1"),
  ]);
  const shape = CIRCUIT_SHAPES[id];
  if (history === null && !shape) notFound();
  const h = history === "unavailable" ? null : history;
  const name = h?.name ?? shape!.name;
  const place = h?.place ?? shape?.place ?? "";
  const cc = h ? (COUNTRY[h.country] ?? "") : "";
  const note = notes.get(id);
  const intro = note ? (lang === "tr" ? note.intro_tr || note.intro_en : note.intro_en || note.intro_tr) : "";
  const spots = parseHotspots(note?.hotspots ?? "");
  const stats = h ? circuitStats(h.wins) : null;
  const upcoming = live.data?.races.find((r) => r.circuitId === id && new Date(r.end).getTime() >= live.now);
  const lastWin = h?.wins.at(-1);

  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-white/[0.06] bg-carbon-950 pt-36 pb-12 sm:pt-44">
        <div className="carbon absolute inset-0 -z-10 opacity-60" aria-hidden />
        <div className="absolute -top-64 -right-64 -z-10 size-[52rem] bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-brand-600)_20%,transparent),transparent)]" aria-hidden />
        <div className="container-page grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <p className="eyebrow animate-rise">
              {flag(cc)} {place}
            </p>
            <h1 lang="en" className="display mt-4 animate-rise text-5xl [animation-delay:80ms] sm:text-7xl">
              {name}
            </h1>
            <dl className="mt-8 grid animate-rise grid-cols-2 gap-px bg-white/[0.07] ring-1 ring-white/[0.07] [animation-delay:160ms] sm:grid-cols-4">
              {(
                [
                  [t.gpsHeld, stats?.races ?? "–"],
                  [t.firstGp, stats?.first ?? "–"],
                  [t.lastGp, stats?.last ?? "–"],
                  [t.lapLength, shape?.length ? `${(shape.length / 1000).toFixed(3)} km` : "–"],
                ] as [string, string | number][]
              ).map(([label, value]) => (
                <div key={label} className="bg-carbon-950 p-4">
                  <dt className="text-[11px] font-bold tracking-[0.16em] text-white/45 uppercase">{label}</dt>
                  <dd className="display mt-1 text-3xl">{value}</dd>
                </div>
              ))}
            </dl>
            {upcoming && (
              <div className="mt-8 animate-rise border-l-4 border-brand-600 bg-white/[0.03] p-5 [animation-delay:240ms]">
                <p className="eyebrow">{t.nextHere}</p>
                <p lang="en" className="mt-2 font-semibold">
                  {upcoming.name} · <LocalTime iso={upcoming.start} lang={lang} format="date" />
                </p>
                <div className="mt-4">
                  <Countdown to={upcoming.sessions.find((s) => s.key === "race")?.start ?? upcoming.start} labels={dict.countdown} />
                </div>
              </div>
            )}
          </div>
          <div className="text-white">
            {shape ? (
              <TrackMap shape={shape} spots={spots.map((s, i) => ({ n: i + 1, name: s.name, at: s.at }))} className="mx-auto max-h-[28rem] w-full" title={name} />
            ) : null}
          </div>
        </div>
      </section>
      <SeriesNav lang={lang} dict={dict} active="f1" />
      <F1Nav lang={lang} dict={dict} active="circuits" />
      <div className="container-page py-12">
        <Link href={`/${lang}/f1/circuits`} className="inline-flex items-center gap-2 text-sm text-white/55 hover:text-white">
          <Arrow dir="left" className="size-4" /> {t.circuitsTitle}
        </Link>

        {intro && (
          <div className="mt-10">
            <Paragraphs text={intro} className="max-w-3xl" />
          </div>
        )}

        <LiveSection title={t.hotspots}>
          {spots.length ? (
            <ol className="grid gap-px bg-white/[0.07] ring-1 ring-white/[0.07] md:grid-cols-2">
              {spots.map((s, i) => (
                <li key={i} data-reveal className="flex gap-4 bg-carbon-950 p-5">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-amber-400 font-black text-black">{i + 1}</span>
                  <div>
                    <p className="font-semibold">{s.name}</p>
                    <p className="mt-1 text-sm text-white/65">{lang === "tr" ? s.tr || s.en : s.en || s.tr}</p>
                  </div>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyState>{t.hotspotsEmpty}</EmptyState>
          )}
        </LiveSection>

        {history === "unavailable" ? (
          <div className="mt-16">
            <EmptyState>{dict.live.unavailable}</EmptyState>
          </div>
        ) : !h || !stats || stats.races === 0 ? (
          <div className="mt-16">
            <EmptyState>{t.noRacesYet}</EmptyState>
          </div>
        ) : (
          <>
            <div className="grid gap-x-12 lg:grid-cols-2">
              <LiveSection title={t.mostWins}>
                <WinBars rows={stats.topDrivers.map((d) => ({ key: d.id, label: d.name, href: `/${lang}/f1/drivers/${d.id}`, wins: d.wins, color: teamColor(d.teamId) }))} />
              </LiveSection>
              <LiveSection title={t.mostWinsTeams}>
                <WinBars rows={stats.topTeams.map((d) => ({ key: d.id, label: d.name, wins: d.wins, color: teamColor(d.id) }))} />
              </LiveSection>
            </div>
            <dl className="mt-12 grid gap-px bg-white/[0.07] ring-1 ring-white/[0.07] sm:grid-cols-3">
              <Fact label={t.lastWinner}>{lastWin ? `${lastWin.driver} (${lastWin.season})` : "–"}</Fact>
              <Fact label={t.fromPole}>
                {stats.fromPole} / {stats.races}
              </Fact>
              <Fact label={t.fromBack}>
                {stats.lowestGrid ? fill(t.fromBackText, { driver: stats.lowestGrid.driver, season: stats.lowestGrid.season, grid: stats.lowestGrid.grid }) : "–"}
              </Fact>
            </dl>
            <LiveSection title={t.winners}>
              <CircuitHistory
                rows={h.wins.map((w) => ({ season: w.season, round: w.round, name: w.name, driverId: w.driverId, driver: w.driver, team: w.team, color: teamColor(w.teamId), grid: w.grid }))}
                lang={lang}
                labels={{ all: t.eraAll, pre: t.eraPre, post: t.eraPost, year: t.year, race: t.race, winner: t.winner, team: t.team, grid: t.grid, empty: t.noWinsEra }}
              />
            </LiveSection>
          </>
        )}

        <p className="mt-16 max-w-3xl border-t border-white/[0.07] pt-6 text-xs text-white/40">
          {shape && `${t.mapCredit} `}
          {dict.live.disclaimer}
        </p>
      </div>
    </>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="bg-carbon-950 p-5">
      <dt className="text-[11px] font-bold tracking-[0.16em] text-white/45 uppercase">{label}</dt>
      <dd className="mt-2 font-semibold">{children}</dd>
    </div>
  );
}

function WinBars({ rows }: { rows: { key: string; label: string; href?: string; wins: number; color: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.wins));
  return (
    <ol className="space-y-3">
      {rows.map((r, i) => (
        <li key={r.key} data-reveal style={{ "--team": r.color, "--delay": `${i * 60}ms` } as CSSProperties} className="grid grid-cols-[10rem_1fr_2rem] items-center gap-3 text-sm">
          <span className="truncate font-semibold">{r.href ? <Link href={r.href} className="hover:underline">{r.label}</Link> : r.label}</span>
          <span className="relative h-3 bg-white/[0.04]">
            <span className="pace-bar absolute inset-y-0 left-0 rounded-r-[4px] bg-(--team)" style={{ width: `${(r.wins / max) * 100}%` }} />
          </span>
          <span className="text-right font-display text-lg font-black italic tabular-nums">{r.wins}</span>
        </li>
      ))}
    </ol>
  );
}
