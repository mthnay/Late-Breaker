import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/get-dictionary";
import { teamColor } from "@/lib/f1-teams";
import { highlightsOf, type QualiRow, type RaceWeekend, type ScheduleRace, type WeekendRow } from "@/lib/live/f1-weekend";
import { EmptyState } from "./race";
import { fill } from "./f1";

/* Server components for the F1 race week page: round picker, podium, talking points, tables and pace bars. */

const teamVar = (id: string) => ({ "--team": teamColor(id) }) as CSSProperties;
const delay = (ms: number) => ({ "--delay": `${ms}ms` }) as CSSProperties;
const secs = (n: number) => n.toFixed(3);

export function RoundPicker({ rounds, active, lang, dict }: { rounds: ScheduleRace[]; active: number; lang: Locale; dict: Dictionary }) {
  return (
    <nav aria-label={dict.f1.rounds} className="-mx-4 overflow-x-auto px-4 [scrollbar-width:thin]">
      <ol className="flex min-w-max gap-1.5 pb-2">
        {[...rounds].reverse().map((r) => (
          <li key={r.round}>
            <Link
              href={`/${lang}/f1/weekend?round=${r.round}`}
              aria-current={r.round === active ? "page" : undefined}
              title={r.name}
              className="flex w-20 flex-col border border-white/10 px-2.5 py-2 text-left transition hover:border-white/35 aria-[current=page]:border-brand-600 aria-[current=page]:bg-brand-600/15"
            >
              <span className="font-display text-lg leading-none font-black italic">R{r.round}</span>
              <span lang="en" className="mt-1 truncate text-[11px] text-white/55">
                {r.name.replace(/ Grand Prix$/, "")}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  );
}

function DriverLink({ row, lang, children }: { row: { driverId: string; name: string }; lang: Locale; children?: ReactNode }) {
  return (
    <Link href={`/${lang}/f1/drivers/${row.driverId}`} className="hover:text-(--team) hover:underline">
      {children ?? row.name}
    </Link>
  );
}

/* ---------- Podium ---------- */

export function Podium({ weekend, lang, dict }: { weekend: RaceWeekend; lang: Locale; dict: Dictionary }) {
  const t = dict.f1;
  const top = [2, 1, 3].map((p) => weekend.results.find((r) => r.pos === p)).filter((r): r is WeekendRow => !!r);
  if (top.length < 3) return null;
  const height: Record<number, string> = { 1: "h-44 sm:h-56", 2: "h-32 sm:h-40", 3: "h-24 sm:h-32" };
  return (
    <div aria-label={t.podium} role="group" className="grid grid-cols-3 items-end gap-2 sm:gap-4">
      {top.map((r, i) => (
        <div key={r.driverId} style={{ ...teamVar(r.teamId), ...delay(i * 120) }} data-reveal className="text-center">
          <p className="text-[11px] font-bold tracking-[0.16em] text-white/45 uppercase">{r.teamName}</p>
          <p lang="en" className="display mt-1 text-2xl leading-none sm:text-4xl">
            <DriverLink row={r} lang={lang}>
              {r.code}
            </DriverLink>
          </p>
          <p className="mt-1 text-sm text-white/60 tabular-nums">{r.pos === 1 ? r.timeText : r.gap !== null ? `+${secs(r.gap)} ${t.seconds}` : r.timeText}</p>
          <div
            className={`podium-step relative mt-3 ${height[r.pos!]} overflow-hidden border-t-4 border-(--team)`}
            style={{ background: "linear-gradient(to bottom, color-mix(in oklab, var(--team) 30%, transparent), transparent)" }}
          >
            <span className="display absolute inset-x-0 top-3 text-5xl text-white/90 sm:text-7xl">{r.pos}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------- Talking points ---------- */

function Point({ label, children, teamId, index }: { label: string; children: ReactNode; teamId?: string; index: number }) {
  return (
    <div data-reveal style={{ ...(teamId ? teamVar(teamId) : {}), ...delay(index * 60) }} className="relative bg-carbon-950 p-5">
      {teamId && <span className="absolute inset-y-0 left-0 w-1 bg-(--team)" aria-hidden />}
      <p className="text-[11px] font-bold tracking-[0.16em] text-white/45 uppercase">{label}</p>
      <div className="mt-2 text-white">{children}</div>
    </div>
  );
}

export function Highlights({ weekend, lang, dict }: { weekend: RaceWeekend; lang: Locale; dict: Dictionary }) {
  const t = dict.f1;
  const h = highlightsOf(weekend);
  const posLabel = (r: WeekendRow | null) => (r ? (r.pos !== null ? `P${r.pos}` : r.posText) : "–");
  let i = 0;
  return (
    <div className="grid gap-px bg-white/[0.07] ring-1 ring-white/[0.07] sm:grid-cols-2 lg:grid-cols-3">
      {h.winner && (
        <Point label={t.winner} teamId={h.winner.teamId} index={i++}>
          <p className="text-lg font-semibold">
            <DriverLink row={h.winner} lang={lang} />
          </p>
          {h.margin !== null && <p className="text-sm text-white/60">{fill(t.winMargin, { gap: secs(h.margin) })}</p>}
        </Point>
      )}
      {h.pole && (
        <Point label={dict.f1.poles} teamId={h.pole.teamId} index={i++}>
          <p className="text-lg font-semibold">
            <DriverLink row={h.pole} lang={lang} />
          </p>
          {h.poleFinish && <p className="text-sm text-white/60">{fill(t.poleFinish, { pos: posLabel(h.poleFinish) })}</p>}
        </Point>
      )}
      {h.climber && (
        <Point label={t.climber} teamId={h.climber.row.teamId} index={i++}>
          <p className="text-lg font-semibold">
            <DriverLink row={h.climber.row} lang={lang} />
          </p>
          <p className="text-sm text-white/60">
            {fill(t.climbed, { from: h.climber.row.grid > 0 ? h.climber.row.grid : t.pitLane, to: h.climber.row.pos!, n: h.climber.gained })}
          </p>
        </Point>
      )}
      {h.fastest?.fastest && (
        <Point label={t.fastestLap} teamId={h.fastest.teamId} index={i++}>
          <p className="text-lg font-semibold">
            <DriverLink row={h.fastest} lang={lang} />
          </p>
          <p className="text-sm text-white/60 tabular-nums">
            {h.fastest.fastest.time} · {fill(t.lapN, { n: h.fastest.fastest.lap })}
          </p>
        </Point>
      )}
      <Point label={`${t.retired} (${h.retired.length})`} index={i++}>
        {h.retired.length ? (
          <ul className="space-y-0.5 text-sm text-white/75">
            {h.retired.slice(0, 5).map((r) => (
              <li key={r.driverId}>
                <DriverLink row={r} lang={lang}>
                  {r.familyName}
                </DriverLink>{" "}
                <span className="text-white/45">· {r.status}</span>
              </li>
            ))}
            {h.retired.length > 5 && <li className="text-white/45">+{h.retired.length - 5}</li>}
          </ul>
        ) : (
          <p className="text-sm text-white/60">{t.noneRetired}</p>
        )}
      </Point>
      {weekend.leader && (
        <Point label={t.leaderAfter} index={i++}>
          <p className="text-lg font-semibold">
            <DriverLink row={weekend.leader} lang={lang} />
          </p>
          <p className="text-sm text-white/60">
            {weekend.leader.points} {t.points}
          </p>
        </Point>
      )}
    </div>
  );
}

/* ---------- Tables ---------- */

const th = "px-3 py-2 text-left text-[11px] font-bold tracking-[0.16em] whitespace-nowrap text-white/45 uppercase";
const td = "px-3 py-2.5 whitespace-nowrap";

export function ResultTable({ rows, lang, dict, caption }: { rows: WeekendRow[]; lang: Locale; dict: Dictionary; caption: string }) {
  const t = dict.f1;
  if (!rows.length) return <EmptyState>{t.noResults}</EmptyState>;
  return (
    <div className="overflow-x-auto ring-1 ring-white/[0.07]">
      <table className="w-full text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-white/[0.03]">
          <tr>
            <th className={th}>#</th>
            <th className={th}>{t.driver}</th>
            <th className={th}>{t.team}</th>
            <th className={`${th} text-right`}>{t.grid}</th>
            <th className={`${th} text-right`}>{t.change}</th>
            <th className={`${th} text-right`}>{t.gap}</th>
            <th className={`${th} text-right`}>{t.fastestLap}</th>
            <th className={`${th} text-right`}>{t.points}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.06]">
          {rows.map((r) => {
            const change = r.pos !== null && r.grid > 0 ? r.grid - r.pos : null;
            return (
              <tr key={r.driverId} style={teamVar(r.teamId)}>
                <td className={`${td} font-display text-lg font-black italic`}>{r.pos ?? r.posText}</td>
                <td className={td}>
                  <span className="flex items-center gap-2">
                    <span className="h-4 w-1 -skew-x-12 bg-(--team)" aria-hidden />
                    <DriverLink row={r} lang={lang} />
                  </span>
                </td>
                <td className={`${td} text-white/65`}>{r.teamName}</td>
                <td className={`${td} text-right tabular-nums text-white/65`}>{r.grid > 0 ? r.grid : t.pitLane}</td>
                <td className={`${td} text-right tabular-nums ${change === null ? "text-white/35" : change > 0 ? "text-emerald-400" : change < 0 ? "text-red-400" : "text-white/50"}`}>
                  {change === null ? "–" : change > 0 ? `▲${change}` : change < 0 ? `▼${-change}` : "="}
                </td>
                <td className={`${td} text-right tabular-nums`}>
                  {r.pos === 1 ? (
                    r.timeText
                  ) : r.gap !== null ? (
                    `+${secs(r.gap)}`
                  ) : r.lapsDown > 0 ? (
                    <span className="text-white/60">{fill(t.lapsDown, { n: r.lapsDown })}</span>
                  ) : (
                    <span className="text-white/50">{r.status}</span>
                  )}
                </td>
                <td className={`${td} text-right tabular-nums ${r.fastest?.rank === 1 ? "font-semibold text-fuchsia-300" : "text-white/65"}`}>{r.fastest?.time ?? "–"}</td>
                <td className={`${td} text-right font-semibold tabular-nums`}>{r.points || ""}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function QualifyingTable({ rows, lang, dict }: { rows: QualiRow[]; lang: Locale; dict: Dictionary }) {
  const t = dict.f1;
  if (!rows.length) return <EmptyState>{t.noResults}</EmptyState>;
  return (
    <div className="overflow-x-auto ring-1 ring-white/[0.07]">
      <table className="w-full text-sm">
        <caption className="sr-only">{t.qualifying}</caption>
        <thead className="bg-white/[0.03]">
          <tr>
            <th className={th}>#</th>
            <th className={th}>{t.driver}</th>
            <th className={`${th} text-right`}>Q1</th>
            <th className={`${th} text-right`}>Q2</th>
            <th className={`${th} text-right`}>Q3</th>
            <th className={`${th} text-right`}>{t.gapPole}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.06]">
          {rows.map((r) => (
            <tr key={r.driverId} style={teamVar(r.teamId)}>
              <td className={`${td} font-display text-lg font-black italic`}>{r.pos}</td>
              <td className={td}>
                <span className="flex items-center gap-2">
                  <span className="h-4 w-1 -skew-x-12 bg-(--team)" aria-hidden />
                  <DriverLink row={r} lang={lang} />
                  <span className="text-xs text-white/40">{r.teamName}</span>
                </span>
              </td>
              {[r.q1, r.q2, r.q3].map((q, i) => (
                <td key={i} className={`${td} text-right tabular-nums ${q ? "text-white/80" : "text-white/25"}`}>
                  {q || "–"}
                </td>
              ))}
              <td className={`${td} text-right tabular-nums text-white/60`}>{r.pos === 1 ? "" : r.gap !== null ? `+${secs(r.gap)}` : "–"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- Pace: fastest lap of each driver, as the gap to the race's best ---------- */

export function PaceBars({ rows, lang, dict }: { rows: WeekendRow[]; lang: Locale; dict: Dictionary }) {
  const t = dict.f1;
  const laps = rows.filter((r) => r.fastest).sort((a, b) => a.fastest!.ms - b.fastest!.ms);
  if (laps.length < 2) return null;
  const best = laps[0].fastest!.ms;
  // The scale stops at 3 s so one very slow lap (damage, a safety car) does not flatten the rest.
  const cap = Math.min(3000, Math.max(...laps.map((r) => r.fastest!.ms - best)) || 1);
  return (
    <figure>
      <ol className="space-y-1.5">
        {laps.map((r, i) => {
          const delta = r.fastest!.ms - best;
          const w = Math.max(1.5, (Math.min(delta, cap) / cap) * 100);
          return (
            <li key={r.driverId} style={{ ...teamVar(r.teamId), ...delay(i * 25) }} data-reveal className="grid grid-cols-[3.25rem_1fr_6.5rem] items-center gap-3 text-sm">
              <span lang="en" className="font-display font-black italic">
                <DriverLink row={r} lang={lang}>
                  {r.code}
                </DriverLink>
              </span>
              <span className="relative h-3 bg-white/[0.04]">
                <span className="pace-bar absolute inset-y-0 left-0 rounded-r-[4px] bg-(--team)" style={{ width: i === 0 ? "1.5%" : `${w}%` }} />
              </span>
              <span className="text-right tabular-nums text-white/70">{i === 0 ? r.fastest!.time : `+${secs(delta / 1000)}`}</span>
            </li>
          );
        })}
      </ol>
      <figcaption className="mt-4 text-xs text-white/45">{t.paceNote}</figcaption>
    </figure>
  );
}
