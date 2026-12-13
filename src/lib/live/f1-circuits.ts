import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { LIVE_TAG } from "./http";
import { API, CAREER_CACHE, paced, type MR } from "./jolpica";

/** A circuit's Grand Prix history from Jolpica: every race held there since 1950 and who won it. */

type JDriver = { driverId: string; givenName: string; familyName: string };
type JRace = {
  season: string;
  round: string;
  raceName: string;
  date: string;
  Circuit: { circuitId: string; circuitName: string; url?: string; Location: { locality: string; country: string } };
  Results?: { grid: string; laps: string; Driver: JDriver; Constructor: { constructorId: string; name: string }; Time?: { time: string } }[];
};

export type CircuitWin = {
  season: number;
  round: number;
  name: string;
  date: string;
  driverId: string;
  driver: string;
  teamId: string;
  team: string;
  grid: number;
};

export type CircuitHistory = { id: string; name: string; place: string; country: string; wikipedia: string | null; wins: CircuitWin[] };

export const F1_CIRCUIT_ID_RE = /^[a-z0-9_-]{2,40}$/;

export async function cachedCircuitHistory(id: string): Promise<CircuitHistory | null> {
  "use cache";
  cacheTag(LIVE_TAG);
  cacheLife(CAREER_CACHE);
  if (!F1_CIRCUIT_ID_RE.test(id)) return null;
  const url = (offset: number) => `${API}/circuits/${id}/results/1.json?limit=100&offset=${offset}`;
  const first = await paced<MR<{ RaceTable: { Races: JRace[] } }>>(url(0));
  const races = [...first.MRData.RaceTable.Races];
  for (let offset = 100; offset < Number(first.MRData.total); offset += 100) {
    races.push(...(await paced<MR<{ RaceTable: { Races: JRace[] } }>>(url(offset))).MRData.RaceTable.Races);
  }
  let meta = races[0]?.Circuit;
  if (!meta) {
    // A circuit with no race yet (a new venue): only its name and place.
    const info = await paced<MR<{ CircuitTable: { Circuits: JRace["Circuit"][] } }>>(`${API}/circuits/${id}.json`);
    meta = info.MRData.CircuitTable.Circuits[0];
    if (!meta) return null;
  }
  return {
    id,
    name: meta.circuitName,
    place: meta.Location.locality,
    country: meta.Location.country,
    wikipedia: meta.url ?? null,
    wins: races
      .filter((r) => r.Results?.[0])
      .map((r) => {
        const w = r.Results![0];
        return {
          season: Number(r.season),
          round: Number(r.round),
          name: r.raceName,
          date: r.date,
          driverId: w.Driver.driverId,
          driver: `${w.Driver.givenName} ${w.Driver.familyName}`,
          teamId: w.Constructor.constructorId,
          team: w.Constructor.name,
          grid: Number(w.grid),
        };
      })
      .sort((a, b) => a.season - b.season || a.round - b.round),
  };
}

export type CircuitStats = {
  races: number;
  first: number | null;
  last: number | null;
  topDrivers: { id: string; name: string; teamId: string; wins: number }[];
  topTeams: { id: string; name: string; wins: number }[];
  fromPole: number;
  lowestGrid: CircuitWin | null;
};

/** Most successful drivers and teams, wins from pole and the win from furthest back. */
export function circuitStats(wins: CircuitWin[]): CircuitStats {
  const tally = <K extends string>(key: (w: CircuitWin) => K) => {
    const m = new Map<K, { wins: number; last: CircuitWin }>();
    for (const w of wins) {
      const e = m.get(key(w));
      m.set(key(w), { wins: (e?.wins ?? 0) + 1, last: w });
    }
    return [...m.entries()].sort((a, b) => b[1].wins - a[1].wins || b[1].last.season - a[1].last.season);
  };
  const started = wins.filter((w) => w.grid > 0);
  return {
    races: wins.length,
    first: wins[0]?.season ?? null,
    last: wins.at(-1)?.season ?? null,
    topDrivers: tally((w) => w.driverId)
      .slice(0, 5)
      .map(([id, v]) => ({ id, name: v.last.driver, teamId: v.last.teamId, wins: v.wins })),
    topTeams: tally((w) => w.teamId)
      .slice(0, 5)
      .map(([id, v]) => ({ id, name: v.last.team, wins: v.wins })),
    fromPole: wins.filter((w) => w.grid === 1).length,
    lowestGrid: started.length ? started.reduce((a, b) => (b.grid > a.grid ? b : a)) : null,
  };
}
