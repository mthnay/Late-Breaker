import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { LIVE_CACHE, LIVE_TAG, getJson } from "./http";
import type { LiveRace, LiveResult, LiveSeries, LiveSession, LiveSessionKey, LiveStanding } from "./types";

/**
 * Formula 1 data from Jolpica (https://github.com/jolpica/jolpica-f1), the open successor of the Ergast API.
 * Free, no key; fair-use limits are far above what one cached site needs.
 */
const API = "https://api.jolpi.ca/ergast/f1";

type Moment = { date: string; time?: string };
type JRace = {
  season: string;
  round: string;
  raceName: string;
  date: string;
  time?: string;
  Circuit: { circuitId: string; circuitName: string; Location: { locality: string; country: string } };
  FirstPractice?: Moment;
  SecondPractice?: Moment;
  ThirdPractice?: Moment;
  SprintQualifying?: Moment;
  Sprint?: Moment;
  Qualifying?: Moment;
};
type JDriver = { givenName: string; familyName: string; permanentNumber?: string; nationality: string };
type JResult = {
  position: string;
  positionText: string;
  points: string;
  number?: string;
  status: string;
  Time?: { time: string };
  Driver: JDriver;
  Constructor: { name: string };
};
type MR<T> = { MRData: T };

// Session lengths, for live/done states (the API only gives start times).
const SESSIONS: [keyof JRace, LiveSessionKey, number][] = [
  ["FirstPractice", "fp1", 60],
  ["SecondPractice", "fp2", 60],
  ["ThirdPractice", "fp3", 60],
  ["SprintQualifying", "sq", 45],
  ["Sprint", "sprint", 60],
  ["Qualifying", "q", 60],
];

export const COUNTRY: Record<string, string> = {
  Australia: "AU", Austria: "AT", Azerbaijan: "AZ", Bahrain: "BH", Belgium: "BE", Brazil: "BR", Canada: "CA", China: "CN",
  France: "FR", Germany: "DE", Hungary: "HU", Italy: "IT", Japan: "JP", Mexico: "MX", Monaco: "MC", Netherlands: "NL",
  Portugal: "PT", Qatar: "QA", Russia: "RU", "Saudi Arabia": "SA", Singapore: "SG", Spain: "ES", Turkey: "TR",
  UAE: "AE", "United Arab Emirates": "AE", UK: "GB", "United Kingdom": "GB", USA: "US", "United States": "US",
  Argentina: "AR", "South Africa": "ZA", Korea: "KR", India: "IN", Malaysia: "MY", Vietnam: "VN", Thailand: "TH",
};

const at = (m: Moment) => new Date(`${m.date}T${m.time ?? "12:00:00Z"}`).toISOString();
const plus = (iso: string, minutes: number) => new Date(new Date(iso).getTime() + minutes * 60_000).toISOString();

function toRace(r: JRace, finishers: Map<string, string>[]): LiveRace {
  const sessions: LiveSession[] = [];
  for (const [field, key, minutes] of SESSIONS) {
    const m = r[field] as Moment | undefined;
    if (m) sessions.push({ key, start: at(m), end: plus(at(m), minutes) });
  }
  const race = at({ date: r.date, time: r.time });
  sessions.push({ key: "race", start: race, end: plus(race, 120) });
  sessions.sort((a, b) => a.start.localeCompare(b.start));
  return {
    id: `${r.season}-${r.round}`,
    round: Number(r.round),
    name: r.raceName,
    circuit: r.Circuit.circuitName,
    circuitId: r.Circuit.circuitId,
    place: r.Circuit.Location.locality,
    country: COUNTRY[r.Circuit.Location.country] ?? "",
    start: sessions[0].start,
    end: plus(race, 120),
    sessions,
    winner: finishers[0]?.get(r.round) ?? null,
    podium: finishers.slice(1).flatMap((m) => m.get(r.round) ?? []),
  };
}

const fullName = (d: JDriver) => `${d.givenName} ${d.familyName}`;

async function season(year: string) {
  // The driver finishing 1st, 2nd and 3rd in each round (round → name), for the calendar podium.
  const finishers = (pos: number) =>
    getJson<MR<{ RaceTable: { Races: (JRace & { Results: JResult[] })[] } }>>(`${API}/${year}/results/${pos}.json?limit=100`)
      .then((d) => new Map(d.MRData.RaceTable.Races.flatMap((r) => (r.Results[0] ? [[r.round, fullName(r.Results[0].Driver)] as const] : []))))
      .catch(() => new Map<string, string>());
  const [schedule, ...podium] = await Promise.all([
    getJson<MR<{ RaceTable: { season: string; Races: JRace[] } }>>(`${API}/${year}.json?limit=100`),
    finishers(1),
    finishers(2),
    finishers(3),
  ]);
  return { season: Number(schedule.MRData.RaceTable.season), races: schedule.MRData.RaceTable.Races.map((r) => toRace(r, podium)) };
}

/** Current F1 season (calendar, standings, last race), refreshed every 15 minutes. */
export async function cachedF1(): Promise<LiveSeries> {
  "use cache";
  cacheTag(LIVE_TAG);
  cacheLife(LIVE_CACHE);

  const current = await season("current");
  // Once the season is over, show next year's calendar as soon as it is published.
  let calendar = current;
  const lastEnd = current.races.at(-1)?.end;
  if (!lastEnd || new Date(lastEnd).getTime() < Date.now()) {
    const next = await season(String(current.season + 1)).catch(() => null);
    if (next && next.races.length) calendar = next;
  }

  const [drivers, teams, last] = await Promise.all([
    getJson<MR<{ StandingsTable: { StandingsLists: { DriverStandings: { position?: string; positionText: string; points: string; wins: string; Driver: JDriver; Constructors: { name: string }[] }[] }[] } }>>(
      `${API}/${current.season}/driverStandings.json`,
    ),
    getJson<MR<{ StandingsTable: { StandingsLists: { ConstructorStandings: { position?: string; positionText: string; points: string; wins: string; Constructor: { name: string } }[] }[] } }>>(
      `${API}/${current.season}/constructorStandings.json`,
    ),
    getJson<MR<{ RaceTable: { Races: (JRace & { Results: JResult[] })[] } }>>(`${API}/${current.season}/last/results.json`).catch(() => null),
  ]);

  const driverRows: LiveStanding[] = (drivers.MRData.StandingsTable.StandingsLists[0]?.DriverStandings ?? []).map((s, i) => ({
    pos: Number(s.position ?? i + 1),
    name: fullName(s.Driver),
    team: s.Constructors.at(-1)?.name ?? "",
    points: Number(s.points),
    wins: Number(s.wins),
    number: s.Driver.permanentNumber ? Number(s.Driver.permanentNumber) : null,
    country: "",
  }));
  const teamRows: LiveStanding[] = (teams.MRData.StandingsTable.StandingsLists[0]?.ConstructorStandings ?? []).map((s, i) => ({
    pos: Number(s.position ?? i + 1),
    name: s.Constructor.name,
    team: "",
    points: Number(s.points),
    wins: Number(s.wins),
    number: null,
    country: "",
  }));
  const lastRace = last?.MRData.RaceTable.Races[0];
  const lastResult: LiveResult | null = lastRace
    ? {
        name: lastRace.raceName,
        date: at({ date: lastRace.date, time: lastRace.time }),
        rows: lastRace.Results.map((r) => ({
          pos: /^\d+$/.test(r.positionText) ? Number(r.position) : null,
          name: fullName(r.Driver),
          team: r.Constructor.name,
          time: r.Time?.time ?? (r.status === "Finished" ? "" : r.status),
          points: Number(r.points),
          number: r.number ? Number(r.number) : null,
        })),
      }
    : null;

  return {
    id: "f1",
    calendarSeason: calendar.season,
    races: calendar.races,
    standingsSeason: current.season,
    drivers: driverRows,
    teams: teamRows,
    categories: [],
    last: lastResult,
    fetchedAt: new Date().toISOString(),
    source: { name: "Jolpica F1 API", url: "https://github.com/jolpica/jolpica-f1" },
  };
}
