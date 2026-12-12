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
