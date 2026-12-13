import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import type { Locale } from "@/i18n/config";
import { crud } from "./crud";
import { query } from "./db";
import type { Discipline } from "./drivers";
import { showDiscipline } from "./features";

/**
 * Athletes we follow: real riders and drivers who are NOT members of our team.
 * Shown as text only (no photos) with the source the info was checked against.
 */
export const ATHLETES_TAG = "athletes";

export type PublicAthlete = {
  slug: string;
  name: string;
  nationality: string;
  discipline: Discipline;
  series: string;
  team_name: string;
  number: number | null;
  note: string;
  source_url: string;
  checked_on: string | null;
};

export type AthleteRow = {
  id: number;
  slug: string;
  name: string;
  nationality: string;
  discipline: Discipline;
  series: string;
  team_name: string;
  number: number | null;
  note_tr: string;
  note_en: string;
  source_url: string;
  checked_on: string | null;
  is_active: boolean;
  sort_order: number;
  updated_at: Date;
};
export type AthleteInput = Omit<AthleteRow, "id" | "updated_at">;

async function cachedAthletes(lang: Locale): Promise<PublicAthlete[]> {
  "use cache";
  cacheTag(ATHLETES_TAG);
  cacheLife("days");
  const { rows } = await query<PublicAthlete>(
    `SELECT slug, name, nationality, discipline, series, team_name, number,
            CASE WHEN $1 = 'en' AND note_en <> '' THEN note_en ELSE note_tr END AS note,
            source_url, checked_on
       FROM athletes WHERE is_active ORDER BY sort_order, name`,
    [lang],
  );
  return rows;
}

export async function getAthletes(lang: Locale) {
  await connection();
  return (await cachedAthletes(lang)).filter((a) => showDiscipline(a.discipline));
}

export const athletes = crud<AthleteRow, AthleteInput>({
  table: "athletes",
  columns: [
    "slug", "name", "nationality", "discipline", "series", "team_name", "number",
    "note_tr", "note_en", "source_url", "checked_on", "is_active", "sort_order",
  ],
  orderBy: "sort_order, name",
});
