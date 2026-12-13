import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { LIVE_CACHE, LIVE_TAG } from "./http";
import { API, CAREER_CACHE, paced, type MR } from "./jolpica";

/**
 * Formula 1 driver data from Jolpica (the open successor of the Ergast API): the current grid,
 * and each driver's career worked out from their race results and the yearly standings.
 * Every number here is counted from the data source; nothing is typed in by hand.
 */
const PAGE = 100;

/* ---------- API shapes ---------- */

type JDriver = {
  driverId: string;
  permanentNumber?: string;
  code?: string;
  url?: string;
  givenName: string;
  familyName: string;
  dateOfBirth?: string;
  nationality: string;
};
type JConstructor = { constructorId: string; name: string; nationality?: string };
type JStanding = { position?: string; positionText: string; points: string; wins: string; Driver: JDriver; Constructors: JConstructor[] };
type JResult = {
  position: string;
  positionText: string;
  points: string;
  grid: string;
  laps: string;
  status: string;
  Time?: { time: string };
  Constructor: JConstructor;
};
type JRace = { season: string; round: string; raceName: string; date: string; Circuit: { circuitId: string; circuitName: string; Location: { country: string } } };
type StandingsData = MR<{ StandingsTable: { season: string; round?: string; StandingsLists: { season: string; round: string; DriverStandings: JStanding[] }[] } }>;

/* ---------- Public types ---------- */

export type F1GridDriver = {
  id: string;
  code: string;
  number: number | null;
  givenName: string;
  familyName: string;
  name: string;
  dob: string | null;
  nationality: string;
  teamId: string;
  teamName: string;
  pos: number | null;
  points: number;
  wins: number;
  /** The driver's Wikipedia article, as the data source gives it (used to find a freely licensed photo). */
  wikipedia: string | null;
};

export type F1Grid = { season: number; round: number; drivers: F1GridDriver[] };

export type F1RaceRef = { season: number; round: number; name: string; circuit: string };

export type F1ResultRow = F1RaceRef & {
  date: string;
  pos: number | null;
  posText: string;
  grid: number;
  points: number;
  status: string;
  teamId: string;
  teamName: string;
};

export type F1Season = { season: number; pos: number | null; points: number; wins: number; teams: { id: string; name: string }[] };
export type F1Stint = { id: string; name: string; from: number; to: number };

export type F1Career = {
  starts: number;
  wins: number;
  podiums: number;
  poles: number;
  titles: number[];
  firstRace: F1RaceRef | null;
  firstWin: F1RaceRef | null;
  lastWin: F1RaceRef | null;
  bestFinish: { pos: number; count: number; first: F1RaceRef } | null;
  seasons: F1Season[];
  stints: F1Stint[];
  recent: F1ResultRow[];
};

export type F1DriverProfile = { driver: F1GridDriver; wikipedia: string | null; career: F1Career; season: number };

/* ---------- Grid ---------- */

const fromStanding = (s: JStanding, i: number): F1GridDriver => {
  const team = s.Constructors.at(-1);
  return {
    id: s.Driver.driverId,
    code: s.Driver.code ?? "",
    number: s.Driver.permanentNumber ? Number(s.Driver.permanentNumber) : null,
    givenName: s.Driver.givenName,
    familyName: s.Driver.familyName,
    name: `${s.Driver.givenName} ${s.Driver.familyName}`,
    dob: s.Driver.dateOfBirth ?? null,
    nationality: s.Driver.nationality,
    teamId: team?.constructorId ?? "",
    teamName: team?.name ?? "",
    pos: /^\d+$/.test(s.positionText) ? Number(s.position ?? i + 1) : null,
    points: Number(s.points),
    wins: Number(s.wins),
    wikipedia: s.Driver.url ?? null,
  };
};

/** The current season's drivers in championship order, with their latest team. */
export async function cachedF1Grid(): Promise<F1Grid> {
  "use cache";
  cacheTag(LIVE_TAG);
  cacheLife(LIVE_CACHE);
  const data = await paced<StandingsData>(`${API}/current/driverStandings.json?limit=${PAGE}`);
  const list = data.MRData.StandingsTable.StandingsLists[0];
  if (list) {
    return { season: Number(list.season), round: Number(list.round), drivers: list.DriverStandings.map(fromStanding) };
  }
  // Before the first race there are no standings yet: list the season's entry instead.
  const entry = await paced<MR<{ DriverTable: { season: string; Drivers: JDriver[] } }>>(`${API}/current/drivers.json?limit=${PAGE}`);
  return {
    season: Number(entry.MRData.DriverTable.season),
    round: 0,
    drivers: entry.MRData.DriverTable.Drivers.map((d) =>
      fromStanding({ positionText: "-", points: "0", wins: "0", Driver: d, Constructors: [] }, 0),
    ),
  };
}

/**
 * The grid for the admin panel: null if the data service is down or slower than `ms` (the panel must stay
 * usable while it is rate-limited; the cached grid normally answers at once).
 */
export function f1GridWithin(ms = 4000): Promise<F1Grid | null> {
  return Promise.race([cachedF1Grid().catch(() => null), new Promise<null>((r) => setTimeout(() => r(null), ms))]);
}

/* ---------- Season standings (shared by every driver) ---------- */

async function cachedSeasonStandings(season: number, finished: boolean) {
  "use cache";
  cacheTag(LIVE_TAG);
  // A finished season never changes again.
  if (finished) cacheLife("max");
  else cacheLife(CAREER_CACHE);
  const data = await paced<StandingsData>(`${API}/${season}/driverStandings.json?limit=${PAGE}`);
  return data.MRData.StandingsTable.StandingsLists[0]?.DriverStandings ?? [];
}

/* ---------- One driver ---------- */

export type DriverRace = JRace & { Results: (JResult & { Driver: JDriver })[] };

async function allResults(id: string) {
  const url = (offset: number) => `${API}/drivers/${encodeURIComponent(id)}/results.json?limit=${PAGE}&offset=${offset}`;
  const first = await paced<MR<{ RaceTable: { Races: DriverRace[] } }>>(url(0));
  const races = [...first.MRData.RaceTable.Races];
  const total = Number(first.MRData.total);
  for (let offset = PAGE; offset < total; offset += PAGE) {
    const page = await paced<MR<{ RaceTable: { Races: DriverRace[] } }>>(url(offset));
    races.push(...page.MRData.RaceTable.Races);
  }
  return races;
}

const ref = (r: JRace): F1RaceRef => ({ season: Number(r.season), round: Number(r.round), name: r.raceName, circuit: r.Circuit.circuitName });

const toRow = (r: DriverRace): F1ResultRow => {
  const x = r.Results[0];
  const classified = /^\d+$/.test(x.positionText);
  return {
    ...ref(r),
    date: r.date,
    pos: classified ? Number(x.position) : null,
    posText: x.positionText,
    grid: Number(x.grid),
    points: Number(x.points),
    status: x.status,
    teamId: x.Constructor.constructorId,
    teamName: x.Constructor.name,
  };
};

/** Consecutive seasons with one team become one stint ("Renault 2003–2006"). */
export function stintsOf(rows: Pick<F1ResultRow, "season" | "teamId" | "teamName">[]): F1Stint[] {
  const out: F1Stint[] = [];
  for (const r of rows) {
    const last = out.at(-1);
    if (last && last.id === r.teamId && r.season - last.to <= 1) last.to = r.season;
    else out.push({ id: r.teamId, name: r.teamName, from: r.season, to: r.season });
  }
  return out;
}

/** Career figures from a driver's race results plus the final standings of each season they raced. */
export function careerOf(rows: F1ResultRow[], seasons: F1Season[], poles: number, currentSeason: number): F1Career {
  const sorted = [...rows].sort((a, b) => a.season - b.season || a.round - b.round);
  const wins = sorted.filter((r) => r.pos === 1);
  const podiums = sorted.filter((r) => r.pos !== null && r.pos <= 3);
  const classified = sorted.filter((r) => r.pos !== null);
  const best = classified.length ? Math.min(...classified.map((r) => r.pos!)) : null;
  const bestRows = best === null ? [] : classified.filter((r) => r.pos === best);
  const plain = (r: F1ResultRow): F1RaceRef => ({ season: r.season, round: r.round, name: r.name, circuit: r.circuit });
  return {
    starts: sorted.length,
    wins: wins.length,
    podiums: podiums.length,
    poles,
    // Only completed seasons count as titles.
    titles: seasons.filter((s) => s.pos === 1 && s.season < currentSeason).map((s) => s.season),
    firstRace: sorted[0] ? plain(sorted[0]) : null,
    firstWin: wins[0] ? plain(wins[0]) : null,
    lastWin: wins.at(-1) ? plain(wins.at(-1)!) : null,
    bestFinish: best === null ? null : { pos: best, count: bestRows.length, first: plain(bestRows[0]) },
    seasons,
    stints: stintsOf(sorted),
    recent: sorted.slice(-5).reverse(),
  };
}

/** Everything for one driver's page. Null if the id is unknown. */
export async function cachedF1Driver(id: string): Promise<F1DriverProfile | null> {
  "use cache";
  cacheTag(LIVE_TAG);
  cacheLife(CAREER_CACHE);
  if (!/^[a-z0-9_]{2,40}$/.test(id)) return null;

  const grid = await cachedF1Grid();
  const races = await allResults(id);
  const onGrid = grid.drivers.find((d) => d.id === id);
  const base = races[0]?.Results[0]?.Driver;
  if (!onGrid && !base) return null;

  const rows = races.filter((r) => r.Results?.[0]).map(toRow);
  const poles = rows.length ? Number((await paced<MR<object>>(`${API}/drivers/${id}/qualifying/1.json?limit=1`)).MRData.total) : 0;

  // Errors are not caught here: a half-loaded career must not be cached; the page shows a notice instead.
  const years = [...new Set(rows.map((r) => r.season))].sort((a, b) => a - b);
  const seasons: F1Season[] = [];
  for (const year of years) {
    const table = await cachedSeasonStandings(year, year < grid.season);
    const mine = table.find((s) => s.Driver.driverId === id);
    const ofYear = rows.filter((r) => r.season === year);
    seasons.push({
      season: year,
      pos: mine && /^\d+$/.test(mine.positionText) ? Number(mine.position) : null,
      points: mine ? Number(mine.points) : ofYear.reduce((t, r) => t + r.points, 0),
      wins: mine ? Number(mine.wins) : ofYear.filter((r) => r.pos === 1).length,
      teams: stintsOf(ofYear).map((s) => ({ id: s.id, name: s.name })),
    });
  }

  const lastRow = rows.at(-1);
  const driver: F1GridDriver = onGrid ?? {
    ...fromStanding({ positionText: "-", points: "0", wins: "0", Driver: base!, Constructors: [] }, 0),
    teamId: lastRow?.teamId ?? "",
    teamName: lastRow?.teamName ?? "",
  };
  return { driver, wikipedia: (base ?? null)?.url ?? null, career: careerOf(rows, seasons, poles, grid.season), season: grid.season };
}

/** Driver ids for the sitemap and admin. */
export async function f1DriverIds() {
  const grid = await cachedF1Grid();
  return grid.drivers.map((d) => d.id);
}

/** Every Grand Prix result of the current season, per driver id, oldest first (a handful of pages, one cache). */
export async function cachedF1SeasonResults(): Promise<Record<string, F1ResultRow[]>> {
  "use cache";
  cacheTag(LIVE_TAG);
  cacheLife(LIVE_CACHE);
  const url = (offset: number) => `${API}/current/results.json?limit=${PAGE}&offset=${offset}`;
  const first = await paced<MR<{ RaceTable: { Races: DriverRace[] } }>>(url(0));
  const races = [...first.MRData.RaceTable.Races];
  const total = Number(first.MRData.total);
  for (let offset = PAGE; offset < total; offset += PAGE) {
    const page = await paced<MR<{ RaceTable: { Races: DriverRace[] } }>>(url(offset));
    races.push(...page.MRData.RaceTable.Races);
  }
  return seasonResultsByDriver(races);
}

/** Results are paged by row, so one race can arrive split over two pages: rows are gathered per driver. */
export function seasonResultsByDriver(races: DriverRace[]): Record<string, F1ResultRow[]> {
  const out: Record<string, F1ResultRow[]> = {};
  for (const race of races) {
    for (const x of race.Results ?? []) {
      (out[x.Driver.driverId] ??= []).push(toRow({ ...race, Results: [x] }));
    }
  }
  for (const rows of Object.values(out)) rows.sort((a, b) => a.round - b.round);
  return out;
}
