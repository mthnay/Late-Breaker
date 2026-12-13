import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import type { Locale } from "@/i18n/config";
import { crud } from "./crud";
import { query } from "./db";
import { showDiscipline } from "./features";

export const DRIVERS_TAG = "drivers";

export const DISCIPLINES = ["moto", "auto"] as const;
export type Discipline = (typeof DISCIPLINES)[number];
export const isDiscipline = (v: unknown): v is Discipline =>
  typeof v === "string" && (DISCIPLINES as readonly string[]).includes(v);

export type PublicDriver = {
  id: number;
  slug: string;
  first_name: string;
  last_name: string;
  number: number | null;
  nationality: string;
  discipline: Discipline;
  role: string;
  vehicle: string;
  bio: string;
  instagram: string;
  image_id: string | null;
};

export type DriverRow = {
  id: number;
  slug: string;
  first_name: string;
  last_name: string;
  number: number | null;
  nationality: string;
  discipline: Discipline;
  role_tr: string;
  role_en: string;
  vehicle: string;
  bio_tr: string;
  bio_en: string;
  instagram: string;
  image_id: string | null;
  is_active: boolean;
  sort_order: number;
  updated_at: Date;
};

export type DriverInput = Omit<DriverRow, "id" | "updated_at">;

export const fullName = (d: { first_name: string; last_name: string }) => `${d.first_name} ${d.last_name}`;

/* ---------- Public site ---------- */

async function cachedDrivers(locale: Locale): Promise<PublicDriver[]> {
  "use cache";
  cacheTag(DRIVERS_TAG);
  cacheLife("days");
  const { rows } = await query<PublicDriver>(
    `SELECT id, slug, first_name, last_name, number, nationality, discipline, vehicle, instagram, image_id,
            role_${locale} AS role, bio_${locale} AS bio
       FROM drivers WHERE is_active ORDER BY sort_order, id`,
  );
  return rows;
}

export async function getDrivers(locale: Locale, discipline?: Discipline) {
  await connection();
  const drivers = (await cachedDrivers(locale)).filter((d) => showDiscipline(d.discipline));
  return discipline ? drivers.filter((d) => d.discipline === discipline) : drivers;
}

export async function getDriver(locale: Locale, slug: string) {
  return (await getDrivers(locale)).find((d) => d.slug === slug) ?? null;
}

export async function getDriverSlugs() {
  await connection();
  const { rows } = await query<{ slug: string; updated_at: Date; discipline: string }>(
    "SELECT slug, updated_at, discipline FROM drivers WHERE is_active ORDER BY sort_order, id",
  );
  return rows.filter((r) => showDiscipline(r.discipline));
}

/* ---------- Admin ---------- */

export const drivers = crud<DriverRow, DriverInput>({
  table: "drivers",
  columns: [
    "slug", "first_name", "last_name", "number", "nationality", "discipline", "role_tr", "role_en",
    "vehicle", "bio_tr", "bio_en", "instagram", "image_id", "is_active", "sort_order",
  ],
  orderBy: "sort_order, id",
  mediaColumns: ["image_id"],
});

/** For the results editor's driver picker. */
export async function listDriverOptions() {
  const { rows } = await query<{ id: number; first_name: string; last_name: string; number: number | null; discipline: Discipline }>(
    "SELECT id, first_name, last_name, number, discipline FROM drivers ORDER BY first_name, last_name",
  );
  return rows;
}
