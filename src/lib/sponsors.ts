import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { crud } from "./crud";
import { query } from "./db";

export const SPONSORS_TAG = "sponsors";

export const SPONSOR_TIERS = ["title", "gold", "partner"] as const;
export type SponsorTier = (typeof SPONSOR_TIERS)[number];
export const isSponsorTier = (v: unknown): v is SponsorTier =>
  typeof v === "string" && (SPONSOR_TIERS as readonly string[]).includes(v);

export type PublicSponsor = { id: number; name: string; url: string; tier: SponsorTier; logo_id: string | null };

export type SponsorRow = PublicSponsor & { is_active: boolean; sort_order: number; updated_at: Date };
export type SponsorInput = Omit<SponsorRow, "id" | "updated_at">;

async function cachedSponsors(): Promise<PublicSponsor[]> {
  "use cache";
  cacheTag(SPONSORS_TAG);
  cacheLife("days");
  const { rows } = await query<PublicSponsor>(
    `SELECT id, name, url, tier, logo_id FROM sponsors WHERE is_active
      ORDER BY array_position(ARRAY['title','gold','partner'], tier), sort_order, id`,
  );
  return rows;
}

export async function getSponsors() {
  await connection();
  return cachedSponsors();
}

export const sponsors = crud<SponsorRow, SponsorInput>({
  table: "sponsors",
  columns: ["name", "url", "tier", "logo_id", "is_active", "sort_order"],
  orderBy: "array_position(ARRAY['title','gold','partner'], tier), sort_order, id",
  mediaColumns: ["logo_id"],
});

/* ---------- Sponsorship packages (shown on /partners) ---------- */

export type PublicPackage = { id: number; name: string; price: string; benefits: string[]; is_featured: boolean };

export type PackageRow = {
  id: number;
  name_tr: string;
  name_en: string;
  price_tr: string;
  price_en: string;
  benefits_tr: string;
  benefits_en: string;
  is_featured: boolean;
  sort_order: number;
  is_active: boolean;
  updated_at: Date;
};
export type PackageInput = Omit<PackageRow, "id" | "updated_at">;

async function cachedPackages(locale: "tr" | "en"): Promise<PublicPackage[]> {
  "use cache";
  cacheTag(SPONSORS_TAG);
  cacheLife("days");
  const { rows } = await query<{ id: number; name: string; price: string; benefits: string; is_featured: boolean }>(
    `SELECT id, name_${locale} AS name, price_${locale} AS price, benefits_${locale} AS benefits, is_featured
       FROM sponsor_packages WHERE is_active ORDER BY sort_order, id`,
  );
  return rows.map((r) => ({ ...r, benefits: r.benefits.split(/\r?\n/).map((l) => l.trim()).filter(Boolean) }));
}

export async function getPackages(locale: "tr" | "en") {
  await connection();
  return cachedPackages(locale);
}

export const packages = crud<PackageRow, PackageInput>({
  table: "sponsor_packages",
  columns: ["name_tr", "name_en", "price_tr", "price_en", "benefits_tr", "benefits_en", "is_featured", "sort_order", "is_active"],
  orderBy: "sort_order, id",
});
