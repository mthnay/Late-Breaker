import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import type { Locale } from "@/i18n/config";
import { crud } from "./crud";
import { query } from "./db";
import { LIVE_TAG, getJson } from "./live/http";
import { mediaImage } from "./media";
import {
  autoBio,
  cleanCategory,
  parseSeasonLines,
  parseWinLines,
  slugify,
  sortMilestones,
  titleCase,
  totalsOf,
  type MilestoneKind,
  type RiderMilestone,
  type RiderSeason,
  type RiderTotals,
} from "./riders-format";

/**
 * Riders page ("Sporcular"). Current MotoGP and Moto2 riders and their career numbers come from the public
 * (undocumented, unofficial) MotoGP API; the `riders` table adds photos the admin uploaded, written bios,
 * hides riders, and holds riders added by hand. Rider pictures from the API are never used.
 */
export const RIDERS_TAG = "riders";

const API = "https://api.motogp.pulselive.com/motogp/v1";
const SERIES = new Set(["MotoGP", "Moto2"]);

/* ---------- API shapes (only the fields we read) ---------- */

type ApiRider = {
  id: string;
  legacy_id: number;
  name: string;
  surname: string;
  birth_city: string | null;
  birth_date: string | null;
  start_year: number | null;
  country: { iso: string; name: string } | null;
  current_career_step: {
    season: number;
    number: number | null;
    sponsored_team: string | null;
    team: { name: string; color: string | null; text_color: string | null; constructor?: { name: string } | null } | null;
    category: { name: string } | null;
  } | null;
};
type ApiStatRow = {
  season: string;
  category: string;
  constructor: string;
  starts: number;
  first_position: number;
  podiums: number;
  poles: number;
  points: number;
  position: number | null;
};
type ApiEvent = {
  category: { name: string };
  event: { name: string; season: string; circuit?: { name: string; place?: string } | null; country?: { iso: string } | null };
};
type ApiStats = Partial<
  Record<"first_grand_prix" | "first_podiums" | "first_grand_prix_victories" | "first_pole_positions" | "last_wins", ApiEvent[]>
>;

/* ---------- Public types ---------- */

export type RiderPhoto = { src: string; srcSet: string; credit: string } | null;

export type RiderCard = {
  slug: string;
  source: "motogp" | "manual";
  name: string;
  firstName: string;
  lastName: string;
  nationality: string;
  series: string;
  team: string;
  teamColor: string;
  number: number | null;
  photo: RiderPhoto;
  wins: number;
  podiums: number;
  titles: number;
  sortOrder: number;
};

export type RiderDetail = RiderCard & {
  countryName: string;
  birthDate: string | null;
  birthPlace: string;
  bio: string;
  /** True when the bio was written from the numbers, not by the admin. */
  autoBio: boolean;
  totals: RiderTotals;
  seasons: RiderSeason[];
  milestones: RiderMilestone[];
};

/* ---------- MotoGP API (cached) ---------- */

type MotoGPRider = { api: ApiRider; slug: string; seasons: RiderSeason[] };

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const out = new Array<R>(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}

const toSeason = (r: ApiStatRow): RiderSeason => ({
  season: Number(r.season),
  category: cleanCategory(r.category),
  constructor: r.constructor ?? "",
  starts: r.starts ?? 0,
  wins: r.first_position ?? 0,
  podiums: r.podiums ?? 0,
  poles: r.poles ?? 0,
  points: typeof r.points === "number" ? r.points : null,
  position: typeof r.position === "number" && r.position > 0 ? r.position : null,
});

/** Current MotoGP + Moto2 riders with their season-by-season numbers. Refreshed every 6 hours. */
async function cachedMotoGPRiders(): Promise<MotoGPRider[]> {
  "use cache";
  cacheTag(LIVE_TAG, RIDERS_TAG);
  const all = await getJson<ApiRider[]>(`${API}/riders`);
  const current = all.filter((r) => SERIES.has(cleanCategory(r.current_career_step?.category?.name ?? "")));
  let failed = 0;
  const seasons = await mapLimit(current, 6, async (r) => {
    try {
      const rows = await getJson<ApiStatRow[]>(`${API}/riders/${r.legacy_id}/statistics`);
      return rows.map(toSeason).filter((s) => Number.isInteger(s.season));
    } catch (err) {
      failed++;
      console.error(`[riders] statistics for ${r.legacy_id} failed`, err);
      return [];
    }
  });
  // A partial result is kept only briefly, so the missing numbers come back soon.
  if (failed > 0) cacheLife({ stale: 300, revalidate: 600, expire: 86400 });
  else cacheLife({ stale: 3600, revalidate: 6 * 3600, expire: 7 * 86400 });
  const used = new Set<string>();
  return current.map((api, i) => {
    let slug = slugify(`${api.name} ${api.surname}`) || `rider-${api.legacy_id}`;
    if (used.has(slug)) slug = `${slug}-${api.legacy_id}`;
    used.add(slug);
    return { api, slug, seasons: seasons[i].sort((a, b) => a.season - b.season || a.category.localeCompare(b.category)) };
  });
}

/** Career milestones for one rider. */
async function cachedMotoGPStats(legacyId: number): Promise<ApiStats> {
  "use cache";
  cacheTag(LIVE_TAG, RIDERS_TAG);
  cacheLife({ stale: 3600, revalidate: 6 * 3600, expire: 7 * 86400 });
  return getJson<ApiStats>(`${API}/riders/${legacyId}/stats`);
}

async function motoGPRiders(): Promise<MotoGPRider[]> {
  try {
    return await cachedMotoGPRiders();
  } catch (err) {
    console.error("[riders] MotoGP riders unavailable", err);
    return [];
  }
}

/* ---------- Database ---------- */

export type RiderRow = {
  id: number;
  slug: string;
  motogp_id: number | null;
  name: string;
  nationality: string;
  series: string;
  team_name: string;
  number: number | null;
  birth_date: string | null;
  birth_place: string;
  photo_id: string | null;
  photo_credit: string;
  bio_tr: string;
  bio_en: string;
  wins: string;
  seasons: string;
  is_active: boolean;
  sort_order: number;
  updated_at: Date;
};
export type RiderInput = Omit<RiderRow, "id" | "updated_at">;

export const riders = crud<RiderRow, RiderInput>({
  table: "riders",
  columns: [
    "slug", "motogp_id", "name", "nationality", "series", "team_name", "number", "birth_date", "birth_place",
    "photo_id", "photo_credit", "bio_tr", "bio_en", "wins", "seasons", "is_active", "sort_order",
  ],
  orderBy: "sort_order, name",
  mediaColumns: ["photo_id"],
});

export async function getRiderByMotoGPId(motogpId: number) {
  const { rows } = await query<RiderRow>("SELECT * FROM riders WHERE motogp_id = $1", [motogpId]);
  return rows[0] ?? null;
}

async function cachedRiderRows(): Promise<RiderRow[]> {
  "use cache";
  cacheTag(RIDERS_TAG);
  cacheLife("days");
  const { rows } = await query<RiderRow>(
    `SELECT id, slug, motogp_id, name, nationality, series, team_name, number, to_char(birth_date, 'YYYY-MM-DD') AS birth_date,
            birth_place, photo_id, photo_credit, bio_tr, bio_en, wins, seasons, is_active, sort_order, updated_at
       FROM riders ORDER BY sort_order, name`,
  );
  return rows;
}

/* ---------- Merge ---------- */

const photoOf = (row: RiderRow | undefined): RiderPhoto => {
  const img = mediaImage(row?.photo_id, 828);
  return img ? { ...img, credit: row?.photo_credit ?? "" } : null;
};

const splitName = (name: string) => {
  const parts = name.trim().split(/\s+/);
  return { firstName: parts.length > 1 ? parts.slice(0, -1).join(" ") : "", lastName: parts[parts.length - 1] ?? name };
};

function fromMotoGP(m: MotoGPRider, row: RiderRow | undefined): RiderCard {
  const step = m.api.current_career_step;
  const t = totalsOf(m.seasons);
  return {
    slug: m.slug,
    source: "motogp",
    name: `${m.api.name} ${m.api.surname}`,
    firstName: m.api.name,
    lastName: m.api.surname,
    nationality: m.api.country?.iso ?? "",
    series: cleanCategory(step?.category?.name ?? ""),
    team: step?.sponsored_team || step?.team?.name || "",
    teamColor: /^#[0-9a-f]{6}$/i.test(step?.team?.color ?? "") ? step!.team!.color! : "",
    number: step?.number ?? null,
    photo: photoOf(row),
    wins: t.wins,
    podiums: t.podiums,
    titles: t.titles,
    sortOrder: row?.sort_order ?? 0,
  };
}

function fromManual(row: RiderRow): RiderCard {
  const t = totalsOf(parseSeasonLines(row.seasons), parseWinLines(row.wins));
  return {
    slug: row.slug,
    source: "manual",
    name: row.name,
    ...splitName(row.name),
    nationality: row.nationality,
    series: row.series,
    team: row.team_name,
    teamColor: "",
    number: row.number,
    photo: photoOf(row),
    wins: t.wins,
    podiums: t.podiums,
    titles: t.titles,
    sortOrder: row.sort_order,
  };
}

const SERIES_RANK: Record<string, number> = { MotoGP: 0, Moto2: 1 };

function sortCards(cards: RiderCard[]) {
  return cards.sort(
    (a, b) =>
      a.sortOrder - b.sortOrder ||
      (SERIES_RANK[a.series] ?? 2) - (SERIES_RANK[b.series] ?? 2) ||
      b.titles - a.titles ||
      b.wins - a.wins ||
      b.podiums - a.podiums ||
      a.lastName.localeCompare(b.lastName),
  );
}

async function sources() {
  const [api, rows] = await Promise.all([motoGPRiders(), cachedRiderRows()]);
  const overlay = new Map(rows.filter((r) => r.motogp_id !== null).map((r) => [r.motogp_id!, r]));
  return { api, rows, overlay };
}

/** Every rider shown on the page: MotoGP + Moto2 from the API, then riders added by hand. */
export async function getRiders(): Promise<RiderCard[]> {
  await connection();
  const { api, rows, overlay } = await sources();
  const cards = api.filter((m) => overlay.get(m.api.legacy_id)?.is_active !== false).map((m) => fromMotoGP(m, overlay.get(m.api.legacy_id)));
  const taken = new Set(cards.map((c) => c.slug));
  for (const row of rows) if (row.motogp_id === null && row.is_active && !taken.has(row.slug)) cards.push(fromManual(row));
  return sortCards(cards);
}

const regionName = (iso: string, lang: Locale) => {
  try {
    return (iso && new Intl.DisplayNames([lang], { type: "region" }).of(iso)) || "";
  } catch {
    return "";
  }
};

function milestonesFromStats(stats: ApiStats): RiderMilestone[] {
  const kinds: [keyof ApiStats, MilestoneKind][] = [
    ["first_grand_prix", "first_gp"],
    ["first_pole_positions", "first_pole"],
    ["first_podiums", "first_podium"],
    ["first_grand_prix_victories", "first_win"],
    ["last_wins", "last_win"],
  ];
  const out: RiderMilestone[] = [];
  const seen = new Set<string>();
  for (const [key, kind] of kinds) {
    for (const e of stats[key] ?? []) {
      const yr = Number(e.event?.season);
      if (!Number.isInteger(yr)) continue;
      const m: RiderMilestone = {
        kind,
        year: yr,
        category: cleanCategory(e.category?.name ?? ""),
        event: titleCase(e.event.name ?? ""),
        circuit: e.event.circuit?.name ?? "",
        country: e.event.country?.iso ?? "",
      };
      // The last win is often the first one too; keep it once.
      const id = `${m.year}|${m.category}|${m.event}`;
      if (kind === "last_win" && seen.has(`first_win|${id}`)) continue;
      seen.add(`${kind}|${id}`);
      out.push(m);
    }
  }
  return out;
}

const titleMilestones = (seasons: RiderSeason[]): RiderMilestone[] =>
  seasons.filter((s) => s.position === 1).map((s) => ({ kind: "title", year: s.season, category: s.category, event: "", circuit: "", country: "" }));

/** One rider with bio, milestones and seasons, or null if unknown or hidden. */
export async function getRiderDetail(slug: string, lang: Locale): Promise<RiderDetail | null> {
  await connection();
  const { api, rows, overlay } = await sources();
  const m = api.find((r) => r.slug === slug);
  if (m) {
    const row = overlay.get(m.api.legacy_id);
    if (row && !row.is_active) return null;
    const card = fromMotoGP(m, row);
    let stats: ApiStats = {};
    try {
      stats = await cachedMotoGPStats(m.api.legacy_id);
    } catch (err) {
      console.error(`[riders] stats for ${m.api.legacy_id} failed`, err);
    }
    const milestones = sortMilestones([...milestonesFromStats(stats), ...titleMilestones(m.seasons)]);
    const totals = totalsOf(m.seasons);
    const countryName = regionName(card.nationality, lang);
    const own = (lang === "en" && row?.bio_en) || row?.bio_tr || "";
    const step = m.api.current_career_step;
    const positions = m.seasons.map((s) => s.position).filter((p): p is number => p !== null);
    const bio =
      own ||
      autoBio(lang, {
        name: card.name,
        countryName,
        birthDate: m.api.birth_date,
        birthPlace: m.api.birth_city ?? "",
        startYear: m.api.start_year,
        firstGp: milestones.find((x) => x.kind === "first_gp") ?? null,
        totals,
        titleYears: m.seasons.filter((s) => s.position === 1).map((s) => ({ year: s.season, category: s.category })),
        worldTitles: true,
        bestPosition: positions.length ? Math.min(...positions) : null,
        current: step ? { season: step.season, team: card.team, category: card.series, number: step.number } : null,
      });
    return {
      ...card,
      countryName,
      birthDate: m.api.birth_date,
      birthPlace: m.api.birth_city ?? "",
      bio,
      autoBio: !own,
      totals,
      seasons: m.seasons,
      milestones,
    };
  }

  const row = rows.find((r) => r.motogp_id === null && r.slug === slug && r.is_active);
  if (!row) return null;
  const card = fromManual(row);
  const seasons = parseSeasonLines(row.seasons);
  const wins = parseWinLines(row.wins);
  const totals = totalsOf(seasons, wins);
  const countryName = regionName(row.nationality, lang);
  const own = (lang === "en" && row.bio_en) || row.bio_tr;
  const positions = seasons.map((s) => s.position).filter((p): p is number => p !== null);
  const bio =
    own ||
    autoBio(lang, {
      name: row.name,
      countryName,
      birthDate: row.birth_date,
      birthPlace: row.birth_place,
      startYear: null,
      firstGp: null,
      totals,
      titleYears: seasons.filter((s) => s.position === 1).map((s) => ({ year: s.season, category: s.category })),
      worldTitles: false,
      bestPosition: positions.length ? Math.min(...positions) : null,
      current: null,
    });
  return {
    ...card,
    countryName,
    birthDate: row.birth_date,
    birthPlace: row.birth_place,
    bio,
    autoBio: !own,
    totals,
    seasons,
    milestones: sortMilestones([...wins, ...titleMilestones(seasons)]),
  };
}

/* ---------- Admin ---------- */

export type AdminRiderItem = {
  key: string;
  source: "motogp" | "manual";
  motogpId: number | null;
  rowId: number | null;
  name: string;
  series: string;
  team: string;
  nationality: string;
  hasPhoto: boolean;
  hasBio: boolean;
  active: boolean;
};

/** MotoGP riders (with their overlay, if any) and riders added by hand, for the admin list. */
export async function adminRiderList(): Promise<{ items: AdminRiderItem[]; apiOk: boolean }> {
  const [api, rows] = await Promise.all([motoGPRiders(), riders.list()]);
  const overlay = new Map(rows.filter((r) => r.motogp_id !== null).map((r) => [r.motogp_id!, r]));
  const items: AdminRiderItem[] = api.map((m) => {
    const row = overlay.get(m.api.legacy_id);
    const step = m.api.current_career_step;
    return {
      key: `m${m.api.legacy_id}`,
      source: "motogp",
      motogpId: m.api.legacy_id,
      rowId: row?.id ?? null,
      name: `${m.api.name} ${m.api.surname}`,
      series: cleanCategory(step?.category?.name ?? ""),
      team: step?.sponsored_team || step?.team?.name || "",
      nationality: m.api.country?.iso ?? "",
      hasPhoto: !!row?.photo_id,
      hasBio: !!(row?.bio_tr || row?.bio_en),
      active: row?.is_active ?? true,
    };
  });
  for (const row of rows) {
    if (row.motogp_id !== null) continue;
    items.push({
      key: `r${row.id}`,
      source: "manual",
      motogpId: null,
      rowId: row.id,
      name: row.name,
      series: row.series,
      team: row.team_name,
      nationality: row.nationality,
      hasPhoto: !!row.photo_id,
      hasBio: !!(row.bio_tr || row.bio_en),
      active: row.is_active,
    });
  }
  return { items, apiOk: api.length > 0 };
}

/** The API rider an overlay belongs to (for the admin edit page). */
export async function motoGPRiderInfo(motogpId: number) {
  const api = await motoGPRiders();
  const m = api.find((r) => r.api.legacy_id === motogpId);
  if (!m) return null;
  const step = m.api.current_career_step;
  return {
    slug: m.slug,
    name: `${m.api.name} ${m.api.surname}`,
    nationality: m.api.country?.iso ?? "",
    series: cleanCategory(step?.category?.name ?? ""),
    team: step?.sponsored_team || step?.team?.name || "",
    number: step?.number ?? null,
  };
}
