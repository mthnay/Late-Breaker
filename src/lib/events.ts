import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import type { Locale } from "@/i18n/config";
import { crud } from "./crud";
import { query, withTransaction } from "./db";
import { DRIVERS_TAG } from "./drivers";

export const EVENTS_TAG = "events";

export const EVENT_KINDS = ["race", "trackday", "training", "other"] as const;
export type EventKind = (typeof EVENT_KINDS)[number];
export const isEventKind = (v: unknown): v is EventKind =>
  typeof v === "string" && (EVENT_KINDS as readonly string[]).includes(v);

export const EVENT_DISCIPLINES = ["moto", "auto", "both"] as const;
export type EventDiscipline = (typeof EVENT_DISCIPLINES)[number];
export const isEventDiscipline = (v: unknown): v is EventDiscipline =>
  typeof v === "string" && (EVENT_DISCIPLINES as readonly string[]).includes(v);

export const RESULT_STATUSES = ["finished", "dnf", "dns", "dsq"] as const;
export type ResultStatus = (typeof RESULT_STATUSES)[number];
export const isResultStatus = (v: unknown): v is ResultStatus =>
  typeof v === "string" && (RESULT_STATUSES as readonly string[]).includes(v);

export type PublicEvent = {
  id: number;
  slug: string;
  kind: EventKind;
  discipline: EventDiscipline;
  starts_at: Date;
  ends_at: Date | null;
  venue: string;
  city: string;
  country: string;
  title: string;
  summary: string;
  body: string;
  registration_url: string;
  image_id: string | null;
  result_count: number;
};

export type PublicResult = {
  position: number | null;
  status: ResultStatus;
  name: string;
  /** Set only for active team members, so the name can link to their profile. */
  driver_slug: string | null;
  number: number | null;
  team_name: string;
  class: string;
  time_text: string;
  points: number;
};

export type EventRow = {
  id: number;
  slug: string;
  kind: EventKind;
  discipline: EventDiscipline;
  starts_at: Date;
  ends_at: Date | null;
  venue: string;
  city: string;
  country: string;
  title_tr: string;
  title_en: string;
  summary_tr: string;
  summary_en: string;
  body_tr: string;
  body_en: string;
  registration_url: string;
  image_id: string | null;
  is_active: boolean;
  updated_at: Date;
};

export type EventInput = Omit<EventRow, "id" | "updated_at">;

export type ResultInput = {
  driver_id: number | null;
  driver_name: string;
  team_name: string;
  class: string;
  position: number | null;
  status: ResultStatus;
  time_text: string;
  points: number;
};

/** Event start/end compared with now: an event is upcoming until it has ended. */
export const eventEnd = (e: { starts_at: Date; ends_at: Date | null }) => new Date(e.ends_at ?? e.starts_at).getTime();

const RESULT_COLUMNS = `
  r.position, r.status, r.team_name, r.class, r.time_text, r.points::float AS points,
  COALESCE(d.first_name || ' ' || d.last_name, r.driver_name) AS name,
  CASE WHEN d.is_active THEN d.slug END AS driver_slug, d.number`;

const RESULT_ORDER = `r.class, (r.status = 'finished') DESC, r.position NULLS LAST, r.sort_order`;

/* ---------- Public site ---------- */

async function cachedEvents(locale: Locale): Promise<PublicEvent[]> {
  "use cache";
  cacheTag(EVENTS_TAG);
  cacheLife("days");
  const { rows } = await query<PublicEvent>(
    `SELECT e.id, e.slug, e.kind, e.discipline, e.starts_at, e.ends_at, e.venue, e.city, e.country,
            e.registration_url, e.image_id,
            e.title_${locale} AS title, e.summary_${locale} AS summary, e.body_${locale} AS body,
            (SELECT count(*)::int FROM results r WHERE r.event_id = e.id) AS result_count
       FROM events e WHERE e.is_active ORDER BY e.starts_at`,
  );
  return rows;
}

/** All published events (oldest first), split into upcoming and past at request time. */
export async function getEvents(locale: Locale) {
  await connection();
  const all = await cachedEvents(locale);
  const now = Date.now();
  return {
    all,
    upcoming: all.filter((e) => eventEnd(e) >= now),
    past: all.filter((e) => eventEnd(e) < now).reverse(),
  };
}

export async function getEvent(locale: Locale, slug: string) {
  const { all } = await getEvents(locale);
  return all.find((e) => e.slug === slug) ?? null;
}

async function cachedResults(eventId: number): Promise<PublicResult[]> {
  "use cache";
  cacheTag(EVENTS_TAG, DRIVERS_TAG);
  cacheLife("days");
  const { rows } = await query<PublicResult>(
    `SELECT ${RESULT_COLUMNS} FROM results r LEFT JOIN drivers d ON d.id = r.driver_id
      WHERE r.event_id = $1 ORDER BY ${RESULT_ORDER}`,
    [eventId],
  );
  return rows;
}

export async function getResults(eventId: number) {
  await connection();
  return cachedResults(eventId);
}

export type PodiumGroup = { slug: string; title: string; starts_at: Date; discipline: EventDiscipline; class: string; results: PublicResult[] };

async function cachedRecentPodiums(locale: Locale, events: number): Promise<PodiumGroup[]> {
  "use cache";
  cacheTag(EVENTS_TAG, DRIVERS_TAG);
  cacheLife("days");
  const { rows } = await query<PublicResult & { slug: string; title: string; starts_at: Date; discipline: EventDiscipline }>(
    `SELECT e.slug, e.title_${locale} AS title, e.starts_at, e.discipline, ${RESULT_COLUMNS}
       FROM results r JOIN events e ON e.id = r.event_id LEFT JOIN drivers d ON d.id = r.driver_id
      WHERE r.status = 'finished' AND r.position <= 3
        AND e.id IN (SELECT e2.id FROM events e2
                      WHERE e2.is_active AND e2.kind = 'race' AND EXISTS (SELECT 1 FROM results x WHERE x.event_id = e2.id)
                      ORDER BY e2.starts_at DESC LIMIT $1)
      ORDER BY e.starts_at DESC, ${RESULT_ORDER}`,
    [events],
  );
  const groups = new Map<string, PodiumGroup>();
  for (const { slug, title, starts_at, discipline, ...r } of rows) {
    const key = `${slug}|${r.class}`;
    if (!groups.has(key)) groups.set(key, { slug, title, starts_at, discipline, class: r.class, results: [] });
    groups.get(key)!.results.push(r);
  }
  return [...groups.values()];
}

/** Top three of each class in the latest races, for the results ticker. */
export async function getRecentPodiums(locale: Locale, events = 3) {
  await connection();
  return cachedRecentPodiums(locale, events);
}

export type StandingRow = {
  discipline: EventDiscipline;
  class: string;
  name: string;
  driver_slug: string | null;
  number: number | null;
  team_name: string;
  points: number;
  starts: number;
  wins: number;
  podiums: number;
  is_team: boolean;
};

async function cachedStandings(season: number): Promise<StandingRow[]> {
  "use cache";
  cacheTag(EVENTS_TAG, DRIVERS_TAG);
  cacheLife("days");
  const { rows } = await query<StandingRow>(
    `SELECT e.discipline, r.class,
            COALESCE(d.first_name || ' ' || d.last_name, r.driver_name) AS name,
            CASE WHEN d.is_active THEN d.slug END AS driver_slug, d.number,
            max(r.team_name) AS team_name,
            sum(r.points)::float AS points, count(*)::int AS starts,
            count(*) FILTER (WHERE r.status = 'finished' AND r.position = 1)::int AS wins,
            count(*) FILTER (WHERE r.status = 'finished' AND r.position <= 3)::int AS podiums,
            (r.driver_id IS NOT NULL) AS is_team
       FROM results r JOIN events e ON e.id = r.event_id LEFT JOIN drivers d ON d.id = r.driver_id
      WHERE e.is_active AND e.kind = 'race'
        AND EXTRACT(YEAR FROM e.starts_at AT TIME ZONE 'Europe/Istanbul') = $1
      GROUP BY e.discipline, r.class, COALESCE(r.driver_id::text, lower(r.driver_name)),
               2, 3, 4, 5, (r.driver_id IS NOT NULL)
      ORDER BY e.discipline, r.class, points DESC, wins DESC, podiums DESC, name`,
    [season],
  );
  return rows;
}

/** Season standings: points per rider/driver, grouped by discipline and class. */
export async function getStandings(season: number) {
  await connection();
  return cachedStandings(season);
}

async function cachedSeasons(): Promise<number[]> {
  "use cache";
  cacheTag(EVENTS_TAG);
  cacheLife("days");
  const { rows } = await query<{ season: number }>(
    `SELECT DISTINCT EXTRACT(YEAR FROM e.starts_at AT TIME ZONE 'Europe/Istanbul')::int AS season
       FROM events e
      WHERE e.is_active AND e.kind = 'race' AND EXISTS (SELECT 1 FROM results r WHERE r.event_id = e.id)
      ORDER BY season DESC`,
  );
  return rows.map((r) => r.season);
}

/** Seasons that have race results, newest first. */
export async function getSeasons() {
  await connection();
  return cachedSeasons();
}

export type TeamStats = { drivers: number; races: number; wins: number; podiums: number };

async function cachedTeamStats(): Promise<TeamStats> {
  "use cache";
  cacheTag(EVENTS_TAG, DRIVERS_TAG);
  cacheLife("days");
  const { rows } = await query<TeamStats>(
    `SELECT (SELECT count(*) FROM drivers WHERE is_active)::int AS drivers,
            (SELECT count(*) FROM events e WHERE e.is_active AND e.kind = 'race'
                AND EXISTS (SELECT 1 FROM results r WHERE r.event_id = e.id))::int AS races,
            count(*) FILTER (WHERE r.position = 1)::int AS wins,
            count(*) FILTER (WHERE r.position <= 3)::int AS podiums
       FROM results r JOIN events e ON e.id = r.event_id AND e.is_active AND e.kind = 'race'
      WHERE r.driver_id IS NOT NULL AND r.status = 'finished'`,
  );
  return rows[0];
}

/** Team totals computed from the entered results (only the team's own riders/drivers count). */
export async function getTeamStats() {
  await connection();
  return cachedTeamStats();
}

export type DriverResult = {
  slug: string;
  title: string;
  starts_at: Date;
  class: string;
  position: number | null;
  status: ResultStatus;
  time_text: string;
  points: number;
};

async function cachedDriverResults(locale: Locale, driverId: number): Promise<DriverResult[]> {
  "use cache";
  cacheTag(EVENTS_TAG);
  cacheLife("days");
  const { rows } = await query<DriverResult>(
    `SELECT e.slug, e.title_${locale} AS title, e.starts_at, r.class, r.position, r.status, r.time_text, r.points::float AS points
       FROM results r JOIN events e ON e.id = r.event_id
      WHERE r.driver_id = $1 AND e.is_active AND e.kind = 'race'
      ORDER BY e.starts_at DESC`,
    [driverId],
  );
  return rows;
}

export async function getDriverResults(locale: Locale, driverId: number) {
  await connection();
  return cachedDriverResults(locale, driverId);
}

export async function getEventSlugs() {
  await connection();
  const { rows } = await query<{ slug: string; updated_at: Date }>(
    "SELECT slug, updated_at FROM events WHERE is_active ORDER BY starts_at DESC",
  );
  return rows;
}

/* ---------- Admin ---------- */

const EVENT_COLUMNS = [
  "slug", "kind", "discipline", "starts_at", "ends_at", "venue", "city", "country",
  "title_tr", "title_en", "summary_tr", "summary_en", "body_tr", "body_en",
  "registration_url", "image_id", "is_active",
] as const satisfies readonly (keyof EventInput)[];

export const events = crud<EventRow, EventInput>({
  table: "events",
  columns: EVENT_COLUMNS,
  orderBy: "starts_at DESC, id DESC",
  mediaColumns: ["image_id"],
});

export async function listEventsWithCounts() {
  const { rows } = await query<EventRow & { result_count: number }>(
    `SELECT e.*, (SELECT count(*)::int FROM results r WHERE r.event_id = e.id) AS result_count
       FROM events e ORDER BY e.starts_at DESC, e.id DESC`,
  );
  return rows;
}

export async function listResultsForEdit(eventId: number) {
  const { rows } = await query<ResultInput & { id: number }>(
    `SELECT id, driver_id, driver_name, team_name, class, position, status, time_text, points::float AS points
       FROM results WHERE event_id = $1 ORDER BY sort_order, id`,
    [eventId],
  );
  return rows;
}

/** Saves an event and replaces its results, in one transaction. Returns the event id. */
export async function saveEventWithResults(id: number | null, input: EventInput, results: ResultInput[]) {
  return withTransaction(async (q) => {
    const eventId = id ?? (await events.create(input, q));
    if (id) await events.update(id, input, q);
    await q("DELETE FROM results WHERE event_id = $1", [eventId]);
    for (const [i, r] of results.entries()) {
      await q(
        `INSERT INTO results (event_id, driver_id, driver_name, team_name, class, position, status, time_text, points, sort_order)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [eventId, r.driver_id, r.driver_name, r.team_name, r.class, r.position, r.status, r.time_text, r.points, i],
      );
    }
    return eventId;
  });
}
