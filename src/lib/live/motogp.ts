import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { LIVE_CACHE, LIVE_TAG, getJson, toIso } from "./http";
import type { LiveCategory, LiveRace, LiveResult, LiveSeries, LiveSessionKey, LiveStanding } from "./types";

/**
 * MotoGP data from the public (undocumented) API that motogp.com and its apps use.
 * It has no published terms or stability promise: if it changes, the section shows "not available" until this file is updated.
 */
const API = "https://api.motogp.pulselive.com/motogp";

type Season = { id: string; year: number; current: boolean };
type Category = { id: string; name: string };
type ResultEvent = { id: string; name: string; test: boolean; date_start: string; date_end: string; status: string; short_name: string };
type Broadcast = { shortname: string; type: string; kind: string; date_start: string; date_end: string; category?: { acronym?: string } };
type CalendarEvent = {
  id: string;
  kind: string;
  name: string;
  sequence: number;
  date_start: string;
  date_end: string;
  country: string;
  circuit?: { name: string; city?: string; iso_code?: string };
  broadcasts?: Broadcast[];
};
type Rider = { full_name: string; number: number | null; country?: { iso: string } };
type StandingRow = { position: number | null; rider?: Rider; team_name?: string; team?: string; constructor?: { name: string } | string; points: number; race_wins?: number };
type ClassRow = { position: number | null; rider: Rider; team_name: string; constructor: { name: string }; time?: string; gap?: { first: string }; points: number; status: string };

const SESSION_KEYS: Record<string, LiveSessionKey> = {
  FP1: "fp1",
  FP2: "fp2",
  PR: "practice",
  Q1: "q1",
  Q2: "q2",
  SPR: "sprint",
  WUP: "warmup",
  RAC: "race",
};

/** "GRAND PRIX OF THAILAND " → "Grand Prix of Thailand" */
function title(s: string) {
  const small = new Set(["of", "the", "and", "de", "del", "di"]);
  return s
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((w, i) => (i > 0 && small.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

const teamOf = (r: StandingRow) => r.team_name ?? r.team ?? (typeof r.constructor === "string" ? r.constructor : (r.constructor?.name ?? ""));

function standings(rows: StandingRow[] | null | undefined, kind: "rider" | "constructor"): LiveStanding[] {
  return (rows ?? []).map((r, i) => ({
    pos: r.position ?? i + 1,
    name: kind === "rider" ? (r.rider?.full_name ?? "") : teamOf(r),
    team: kind === "rider" ? teamOf(r) : "",
    points: Number(r.points) || 0,
    wins: r.race_wins ?? null,
    number: r.rider?.number ?? null,
    country: r.rider?.country?.iso ?? "",
  }));
}

/** Current MotoGP season: calendar (with session times once published), standings for all classes, last race result. */
export async function cachedMotoGP(): Promise<LiveSeries> {
  "use cache";
  cacheTag(LIVE_TAG);
  cacheLife(LIVE_CACHE);

  const seasons = await getJson<Season[]>(`${API}/v1/results/seasons`);
  const current = seasons.find((s) => s.current) ?? seasons[0];

  // Calendar of the current season (grand prix weekends only, tests left out).
  const calendar = await getJson<CalendarEvent[]>(`${API}/v1/events?seasonYear=${current.year}`);
  const races: LiveRace[] = calendar
    .filter((e) => e.kind === "GP")
    .sort((a, b) => a.date_start.localeCompare(b.date_start))
    .map((e, i) => {
      const sessions = (e.broadcasts ?? [])
        .filter((b) => b.type === "SESSION" && b.category?.acronym === "MGP" && SESSION_KEYS[b.shortname])
        .map((b) => ({ key: SESSION_KEYS[b.shortname], start: toIso(b.date_start), end: toIso(b.date_end) }))
        .filter((s): s is { key: LiveSessionKey; start: string; end: string } => !!s.start && !!s.end)
        .sort((a, b) => a.start.localeCompare(b.start));
      return {
        id: e.id,
        round: i + 1,
        name: title(e.name),
        circuit: e.circuit?.name ?? "",
        place: e.circuit?.city ?? "",
        country: (e.circuit?.iso_code ?? e.country ?? "").slice(0, 2).toUpperCase(),
        start: toIso(e.date_start) ?? e.date_start,
        end: toIso(e.date_end) ?? e.date_end,
        sessions,
        winner: null,
        podium: [],
      };
    });

  // Standings: the latest season that has finished grands prix (last year's until the new one starts).
  let standingsSeason = current;
  let finished = (await getJson<ResultEvent[]>(`${API}/v1/results/events?seasonUuid=${current.id}&isFinished=true`)).filter((e) => !e.test);
  if (finished.length === 0) {
    const previous = seasons.filter((s) => s.year < current.year).sort((a, b) => b.year - a.year)[0];
    if (previous) {
      standingsSeason = previous;
      finished = (await getJson<ResultEvent[]>(`${API}/v1/results/events?seasonUuid=${previous.id}&isFinished=true`)).filter((e) => !e.test);
    }
  }
  const categories = await getJson<Category[]>(`${API}/v1/results/categories?seasonUuid=${standingsSeason.id}`);
  const main = categories.find((c) => /^motogp/i.test(c.name)) ?? categories[0];

  const ws = (category: string, type: "rider" | "constructor") =>
    getJson<{ classification: { rider?: StandingRow[] | null; constructor?: StandingRow[] | null } }>(
      `${API}/v2/results/world-standings?season=${standingsSeason.id}&category=${category}&type=${type}`,
    ).then((r) => r.classification[type]);

  const [riders, constructors, classes] = await Promise.all([
    ws(main.id, "rider"),
    ws(main.id, "constructor").catch(() => null),
    Promise.all(
      categories
        .filter((c) => c.id !== main.id)
        .map(async (c): Promise<LiveCategory> => ({ id: c.id, name: c.name.replace("™", ""), riders: standings(await ws(c.id, "rider").catch(() => []), "rider") })),
    ),
  ]);

  // Last grand prix: the main race classification.
  let last: LiveResult | null = null;
  const lastEvent = finished.sort((a, b) => a.date_start.localeCompare(b.date_start)).at(-1);
  if (lastEvent) {
    const sessions = await getJson<{ id: string; type: string; date: string }[]>(`${API}/v1/results/sessions?eventUuid=${lastEvent.id}&categoryUuid=${main.id}`).catch(() => []);
    const race = sessions.find((s) => s.type === "RAC");
    if (race) {
      const cls = await getJson<{ classification: ClassRow[] }>(`${API}/v2/results/classifications?session=${race.id}&test=false`).catch(() => null);
      if (cls) {
        last = {
          name: title(lastEvent.name),
          date: toIso(race.date) ?? race.date,
          rows: cls.classification.map((r) => ({
            pos: r.position,
            name: r.rider.full_name,
            team: r.team_name || r.constructor?.name || "",
            time: r.position === 1 ? (r.time ?? "") : r.position ? (r.gap?.first ? `+${r.gap.first}` : "") : r.status,
            points: r.points ?? 0,
            number: r.rider.number,
          })),
        };
      }
    }
  }

  return {
    id: "motogp",
    calendarSeason: current.year,
    races,
    standingsSeason: standingsSeason.year,
    drivers: standings(riders, "rider"),
    teams: standings(constructors, "constructor"),
    categories: classes.filter((c) => c.riders.length > 0),
    last,
    fetchedAt: new Date().toISOString(),
    source: { name: "MotoGP.com", url: "https://www.motogp.com" },
  };
}
