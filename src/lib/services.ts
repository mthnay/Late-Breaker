import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import type { Locale } from "@/i18n/config";
import { query } from "./db";

export const SERVICES_TAG = "services";

export type PublicService = {
  slug: string;
  icon: string;
  title: string;
  summary: string;
  features: string[];
  price: string;
};

export type ServiceRow = {
  id: number;
  slug: string;
  icon: string;
  sort_order: number;
  is_active: boolean;
  title_tr: string;
  title_en: string;
  summary_tr: string;
  summary_en: string;
  features_tr: string[];
  features_en: string[];
  price_tr: string;
  price_en: string;
  updated_at: Date;
};

export type ServiceInput = Omit<ServiceRow, "id" | "updated_at">;

/* ---------- Public site (cached, invalidated from the admin panel) ---------- */

async function cachedActiveServices(locale: Locale): Promise<PublicService[]> {
  "use cache";
  cacheTag(SERVICES_TAG);
  cacheLife("days");
  const { rows } = await query<PublicService>(
    `SELECT slug, icon,
            title_${locale} AS title, summary_${locale} AS summary, features_${locale} AS features,
            price_${locale} AS price
       FROM services WHERE is_active ORDER BY sort_order, id`,
  );
  return rows;
}

/**
 * Active services for the public site. Waits for a real request first, so the build
 * never needs a database connection; after that the result is served from cache.
 */
export async function getActiveServices(locale: Locale): Promise<PublicService[]> {
  await connection();
  return cachedActiveServices(locale);
}

export async function isActiveServiceSlug(slug: string) {
  const { rowCount } = await query("SELECT 1 FROM services WHERE slug = $1 AND is_active", [slug]);
  return (rowCount ?? 0) > 0;
}

/* ---------- Admin ---------- */

export async function listServices() {
  const { rows } = await query<ServiceRow>("SELECT * FROM services ORDER BY sort_order, id");
  return rows;
}

export async function getService(id: number) {
  const { rows } = await query<ServiceRow>("SELECT * FROM services WHERE id = $1", [id]);
  return rows[0] ?? null;
}

const COLUMNS = [
  "slug", "icon", "sort_order", "is_active",
  "title_tr", "title_en", "summary_tr", "summary_en", "features_tr", "features_en", "price_tr", "price_en",
] as const;

export async function createService(input: ServiceInput) {
  const values = COLUMNS.map((c) => input[c]);
  const { rows } = await query<{ id: number }>(
    `INSERT INTO services (${COLUMNS.join(", ")})
     VALUES (${COLUMNS.map((_, i) => `$${i + 1}`).join(", ")}) RETURNING id`,
    values,
  );
  return rows[0].id;
}

export async function updateService(id: number, input: ServiceInput) {
  const set = COLUMNS.map((c, i) => `${c} = $${i + 1}`).join(", ");
  await query(`UPDATE services SET ${set}, updated_at = now() WHERE id = $${COLUMNS.length + 1}`, [
    ...COLUMNS.map((c) => input[c]),
    id,
  ]);
}

export async function setServiceActive(id: number, active: boolean) {
  await query("UPDATE services SET is_active = $1, updated_at = now() WHERE id = $2", [active, id]);
}

export async function deleteService(id: number) {
  await query("DELETE FROM services WHERE id = $1", [id]);
}
