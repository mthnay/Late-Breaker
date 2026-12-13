import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { crud } from "./crud";
import { query } from "./db";
import type { Series } from "./series-format";

/** The racing series (db/migrations/019_content_to_db.sql), edited in /admin/series. */

export const SERIES_TAG = "series";

export type SeriesRow = {
  id: number;
  slug: string;
  sort_order: number;
  is_active: boolean;
  name_tr: string;
  name_en: string;
  short_name: string;
  color: string;
  live_path: string;
  match_words: string[];
  blurb_tr: string;
  blurb_en: string;
  updated_at: Date;
};
export type SeriesInput = Omit<SeriesRow, "id" | "updated_at">;

export const seriesRepo = crud<SeriesRow, SeriesInput>({
  table: "series",
  columns: ["slug", "sort_order", "is_active", "name_tr", "name_en", "short_name", "color", "live_path", "match_words", "blurb_tr", "blurb_en"],
  orderBy: "sort_order, id",
});

const toSeries = (r: SeriesRow): Series => ({
  slug: r.slug,
  name: { tr: r.name_tr || r.name_en, en: r.name_en || r.name_tr },
  short: r.short_name || r.name_tr,
  color: r.color,
  ...(r.live_path ? { live: r.live_path } : {}),
  match: r.match_words,
  blurb: { tr: r.blurb_tr || r.blurb_en, en: r.blurb_en || r.blurb_tr },
});

async function cachedSeries(): Promise<Series[]> {
  "use cache";
  cacheTag(SERIES_TAG);
  cacheLife("days");
  const { rows } = await query<SeriesRow>("SELECT * FROM series WHERE is_active ORDER BY sort_order, id");
  return rows.map(toSeries);
}

/** Active series in display order. Request-time (the build needs no database), then cached. */
export async function getSeries(): Promise<Series[]> {
  await connection();
  return cachedSeries();
}

export async function getSeriesBySlug(slug: string): Promise<Series | undefined> {
  return (await getSeries()).find((s) => s.slug === slug);
}
