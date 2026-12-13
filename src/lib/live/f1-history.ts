import "server-only";
import { API, paced, type MR } from "./jolpica";

/** "On this day in F1": every Grand Prix winner since 1950 and every driver's birthday, from Jolpica. */

export type HistoryWin = { date: string; season: number; name: string; circuitId: string; driverId: string; driver: string; team: string };
export type Birthday = { id: string; name: string; dob: string; nationality: string };

type JDriver = { driverId: string; givenName: string; familyName: string; dateOfBirth?: string; nationality: string };
type Race = { season: string; raceName: string; date: string; Circuit: { circuitId: string }; Results: { Driver: JDriver; Constructor: { name: string } }[] };

async function allPages<T>(path: string, pick: (d: MR<Record<string, unknown>>) => T[]): Promise<T[]> {
  const first = await paced<MR<Record<string, unknown>>>(`${API}/${path}?limit=100&offset=0`, { low: true });
  const out = pick(first);
  for (let offset = 100; offset < Number(first.MRData.total); offset += 100) {
    out.push(...pick(await paced<MR<Record<string, unknown>>>(`${API}/${path}?limit=100&offset=${offset}`, { low: true })));
  }
  return out;
}

async function downloadHistory(): Promise<{ wins: HistoryWin[]; birthdays: Birthday[] }> {
  const wins = await allPages("results/1.json", (d) =>
    ((d.MRData as unknown as { RaceTable: { Races: Race[] } }).RaceTable.Races ?? []).map((r) => ({
      date: r.date,
      season: Number(r.season),
      name: r.raceName,
      circuitId: r.Circuit.circuitId,
      driverId: r.Results[0].Driver.driverId,
      driver: `${r.Results[0].Driver.givenName} ${r.Results[0].Driver.familyName}`,
      team: r.Results[0].Constructor.name,
    })),
  );
  const birthdays = await allPages("drivers.json", (d) =>
    ((d.MRData as unknown as { DriverTable: { Drivers: JDriver[] } }).DriverTable.Drivers ?? [])
      .filter((x) => x.dateOfBirth)
      .map((x) => ({ id: x.driverId, name: `${x.givenName} ${x.familyName}`, dob: x.dateOfBirth!, nationality: x.nationality })),
  );
  return { wins, birthdays };
}

/*
 * The whole history is ~20 requests, too slow for a page to wait on and too much to repeat per visitor.
 * It is kept in memory (on globalThis, shared by all routes), downloaded in the background at low
 * priority and refreshed once a day. Until the first download finishes the box is simply not shown.
 */
const REFRESH_MS = 24 * 3600_000;
const RETRY_AFTER_MS = 15 * 60_000;
type Store = { data?: { wins: HistoryWin[]; birthdays: Birthday[] }; at: number; loading: boolean };
const g = globalThis as typeof globalThis & { __f1History?: Store };

export function historySnapshot(now: number): { wins: HistoryWin[]; birthdays: Birthday[] } | null {
  const s = (g.__f1History ??= { at: 0, loading: false });
  if (!s.loading && now - s.at > (s.data ? REFRESH_MS : 0)) {
    s.loading = true;
    downloadHistory()
      .then((data) => {
        s.data = data;
        s.at = Date.now();
      })
      .catch((err) => {
        console.error("[f1:history] could not load data", err);
        // Try again later; a stale copy keeps being shown meanwhile.
        s.at = Date.now() - (s.data ? REFRESH_MS : 0) + RETRY_AFTER_MS;
      })
      .finally(() => {
        s.loading = false;
      });
  }
  return s.data ?? null;
}

/** "MM-DD" of a moment in Türkiye time (the site's home). */
export function monthDayIstanbul(now: number) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", month: "2-digit", day: "2-digit" }).formatToParts(new Date(now));
  return `${parts.find((p) => p.type === "month")!.value}-${parts.find((p) => p.type === "day")!.value}`;
}

export type OnThisDay = { day: string; wins: HistoryWin[]; birthdays: Birthday[]; isToday: boolean };

/**
 * Races and birthdays on this calendar day in past years (newest first). If none fell on today,
 * the next day within a week that has a race, so the box is never empty.
 */
export function onThisDay(wins: HistoryWin[], birthdays: Birthday[], now: number, currentYear: number): OnThisDay {
  for (let i = 0; i < 8; i++) {
    const day = monthDayIstanbul(now + i * 86_400_000);
    const w = wins.filter((x) => x.date.slice(5) === day && x.season < currentYear).sort((a, b) => b.season - a.season);
    const b = birthdays.filter((x) => x.dob.slice(5) === day).sort((a, c) => c.dob.localeCompare(a.dob));
    if (w.length || (i === 0 && b.length)) return { day, wins: w, birthdays: i === 0 ? b : [], isToday: i === 0 };
  }
  return { day: monthDayIstanbul(now), wins: [], birthdays: [], isToday: true };
}
