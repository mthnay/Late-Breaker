import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { LIVE_CACHE, LIVE_TAG } from "./http";
import { API, paced, type MR } from "./jolpica";

/**
 * One F1 race weekend from Jolpica: race and sprint classification (with gaps in seconds and
 * fastest laps), qualifying (Q1–Q3) and the championship leader after the round.
 */

type JDriver = { driverId: string; permanentNumber?: string; code?: string; givenName: string; familyName: string };
type JConstructor = { constructorId: string; name: string };
type JRaceResult = {
  position: string;
  positionText: string;
  points: string;
  grid: string;
  laps: string;
  status: string;
  Driver: JDriver;
  Constructor: JConstructor;
  Time?: { millis?: string; time: string };
  FastestLap?: { rank?: string; lap: string; Time: { time: string } };
};
type JQuali = { position: string; Driver: JDriver; Constructor: JConstructor; Q1?: string; Q2?: string; Q3?: string };
type JRace = {
  season: string;
  round: string;
  raceName: string;
  date: string;
  time?: string;
  Circuit: { circuitId: string; circuitName: string; Location: { locality: string; country: string } };
};
type RaceTable<K extends string, R> = MR<{ RaceTable: { Races: (JRace & Record<K, R[]>)[] } }>;

export type WeekendDriver = { driverId: string; code: string; name: string; familyName: string; number: number | null; teamId: string; teamName: string };

export type WeekendRow = WeekendDriver & {
  pos: number | null;
  posText: string;
  grid: number;
  laps: number;
  status: string;
  points: number;
  /** Seconds behind the winner, when on the same lap with a race time. */
  gap: number | null;
  /** Laps behind the winner (classified cars only). */
  lapsDown: number;
  timeText: string;
  fastest: { rank: number | null; lap: number; time: string; ms: number } | null;
};

export type QualiRow = WeekendDriver & { pos: number; q1: string; q2: string; q3: string; best: number | null; gap: number | null };

export type RaceWeekend = {
  season: number;
  round: number;
  name: string;
  circuit: string;
  circuitId: string;
  place: string;
  date: string;
  results: WeekendRow[];
  sprint: WeekendRow[];
  qualifying: QualiRow[];
  leader: { driverId: string; name: string; points: number } | null;
};

export type ScheduleRace = { round: number; name: string; date: string; country: string; circuitId: string; circuit: string };

/** "1:27.335" or "87.335" → milliseconds; null if it is not a lap time. */
export function lapMs(t: string | undefined | null): number | null {
  if (!t) return null;
  const m = t.trim().match(/^(?:(\d+):)?(\d{1,2})\.(\d{1,3})$/);
  if (!m) return null;
  return (Number(m[1] ?? 0) * 60 + Number(m[2])) * 1000 + Number(m[3].padEnd(3, "0"));
}

const driverOf = (d: JDriver, c: JConstructor): WeekendDriver => ({
  driverId: d.driverId,
  code: d.code ?? d.familyName.slice(0, 3).toUpperCase(),
  name: `${d.givenName} ${d.familyName}`,
  familyName: d.familyName,
  number: d.permanentNumber ? Number(d.permanentNumber) : null,
  teamId: c.constructorId,
  teamName: c.name,
});

export function toWeekendRows(results: JRaceResult[]): WeekendRow[] {
  const winner = results.find((r) => r.position === "1");
  const winnerMs = Number(winner?.Time?.millis ?? NaN);
  const winnerLaps = Number(winner?.laps ?? NaN);
  return results.map((r) => {
    // A lapped car's race time covers fewer laps, so it is no gap to the winner.
    const sameLap = Number(r.laps) === winnerLaps;
    const ms = sameLap ? Number(r.Time?.millis ?? NaN) : NaN;
    const fl = r.FastestLap ? lapMs(r.FastestLap.Time.time) : null;
    return {
      ...driverOf(r.Driver, r.Constructor),
      pos: /^\d+$/.test(r.positionText) ? Number(r.position) : null,
      posText: r.positionText,
      grid: Number(r.grid),
      laps: Number(r.laps),
      status: r.status,
      points: Number(r.points),
      gap: Number.isFinite(ms) && Number.isFinite(winnerMs) ? (ms - winnerMs) / 1000 : null,
      timeText: r.Time?.time ?? r.status,
      lapsDown: /^\d+$/.test(r.positionText) && Number.isFinite(winnerLaps) ? Math.max(0, winnerLaps - Number(r.laps)) : 0,
      fastest: r.FastestLap && fl !== null ? { rank: r.FastestLap.rank ? Number(r.FastestLap.rank) : null, lap: Number(r.FastestLap.lap), time: r.FastestLap.Time.time, ms: fl } : null,
    };
  });
}

export function toQualiRows(rows: JQuali[]): QualiRow[] {
  const bestOf = (q: JQuali) => {
    const times = [q.Q3, q.Q2, q.Q1].map(lapMs).filter((x): x is number => x !== null);
    // The session reached last counts (a Q3 time ranks above a faster Q1 time), so take the first found.
    return times[0] ?? null;
  };
  const pole = rows[0] ? bestOf(rows[0]) : null;
  return rows.map((q) => {
    const best = bestOf(q);
    return {
      ...driverOf(q.Driver, q.Constructor),
      pos: Number(q.position),
      q1: q.Q1 ?? "",
      q2: q.Q2 ?? "",
      q3: q.Q3 ?? "",
      best,
      gap: best !== null && pole !== null ? (best - pole) / 1000 : null,
    };
  });
}

/** This season's rounds (names and dates), for the round picker. */
export async function cachedF1Schedule(season: number): Promise<ScheduleRace[]> {
  "use cache";
  cacheTag(LIVE_TAG);
  cacheLife(LIVE_CACHE);
  const data = await paced<MR<{ RaceTable: { Races: JRace[] } }>>(`${API}/${season}.json?limit=100`);
  return data.MRData.RaceTable.Races.map((r) => ({
    round: Number(r.round),
    name: r.raceName,
    date: `${r.date}T${r.time ?? "12:00:00Z"}`,
    country: r.Circuit.Location.country,
    circuitId: r.Circuit.circuitId,
    circuit: r.Circuit.circuitName,
  }));
}

/**
 * One round. `settled` (the race was more than a few days ago) keeps it for good;
 * a fresh one refreshes every 15 minutes, as results can still change after the race.
 */
export async function cachedF1Weekend(season: number, round: number, settled: boolean): Promise<RaceWeekend | null> {
  "use cache";
  cacheTag(LIVE_TAG);
  if (settled) cacheLife("max");
  else cacheLife(LIVE_CACHE);

  const base = `${API}/${season}/${round}`;
  const results = await paced<RaceTable<"Results", JRaceResult>>(`${base}/results.json?limit=100`);
  const qualifying = await paced<RaceTable<"QualifyingResults", JQuali>>(`${base}/qualifying.json?limit=100`);
  const sprint = await paced<RaceTable<"SprintResults", JRaceResult>>(`${base}/sprint.json?limit=100`);
  const race = results.MRData.RaceTable.Races[0];
  const qRace = qualifying.MRData.RaceTable.Races[0];
  const meta = race ?? qRace;
  if (!meta) return null;

  let leader: RaceWeekend["leader"] = null;
  if (race) {
    const st = await paced<MR<{ StandingsTable: { StandingsLists: { DriverStandings: { points: string; Driver: JDriver }[] }[] } }>>(
      `${base}/driverStandings.json?limit=1`,
    );
    const top = st.MRData.StandingsTable.StandingsLists[0]?.DriverStandings[0];
    if (top) leader = { driverId: top.Driver.driverId, name: `${top.Driver.givenName} ${top.Driver.familyName}`, points: Number(top.points) };
  }

  return {
    season,
    round,
    name: meta.raceName,
    circuit: meta.Circuit.circuitName,
    circuitId: meta.Circuit.circuitId,
    place: meta.Circuit.Location.locality,
    date: `${meta.date}T${meta.time ?? "12:00:00Z"}`,
    results: race ? toWeekendRows(race.Results) : [],
    sprint: toWeekendRows(sprint.MRData.RaceTable.Races[0]?.SprintResults ?? []),
    qualifying: toQualiRows(qRace?.QualifyingResults ?? []),
    leader,
  };
}

/* ---------- Highlights ---------- */

export type WeekendHighlights = {
  winner: WeekendRow | null;
  margin: number | null;
  pole: QualiRow | null;
  poleFinish: WeekendRow | null;
  climber: { row: WeekendRow; gained: number } | null;
  fastest: WeekendRow | null;
  retired: WeekendRow[];
};

/** The talking points of a race, all counted from the classification. */
export function highlightsOf(w: RaceWeekend): WeekendHighlights {
  const r = w.results;
  const winner = r.find((x) => x.pos === 1) ?? null;
  const second = r.find((x) => x.pos === 2);
  const pole = w.qualifying[0] ?? null;
  // A pit-lane start (grid 0) counts as starting last.
  const starters = r.length;
  const climbers = r
    .filter((x) => x.pos !== null)
    .map((x) => ({ row: x, gained: (x.grid > 0 ? x.grid : starters) - x.pos! }))
    .sort((a, b) => b.gained - a.gained);
  const withLap = r.filter((x) => x.fastest);
  const fastest = withLap.find((x) => x.fastest!.rank === 1) ?? [...withLap].sort((a, b) => a.fastest!.ms - b.fastest!.ms)[0] ?? null;
  return {
    winner,
    margin: second?.gap ?? null,
    pole,
    poleFinish: pole ? (r.find((x) => x.driverId === pole.driverId) ?? null) : null,
    climber: climbers[0] && climbers[0].gained > 0 ? climbers[0] : null,
    fastest,
    retired: r.filter((x) => x.pos === null),
  };
}
