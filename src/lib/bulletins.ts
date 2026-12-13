import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Locale } from "@/i18n/config";
import { crud } from "./crud";
import { query } from "./db";

/** Members-only bulletin issues (db/migrations/021_members.sql), written in /admin/bulletins. */

export const BULLETINS_TAG = "bulletins";

export type BulletinRow = {
  id: number;
  slug: string;
  title_tr: string;
  title_en: string;
  summary_tr: string;
  summary_en: string;
  body_tr: string;
  body_en: string;
  published_at: Date;
  is_active: boolean;
  updated_at: Date;
};
export type BulletinInput = Omit<BulletinRow, "id" | "updated_at">;

export const bulletinsRepo = crud<BulletinRow, BulletinInput>({
  table: "member_bulletins",
  columns: ["slug", "title_tr", "title_en", "summary_tr", "summary_en", "body_tr", "body_en", "published_at", "is_active"],
  orderBy: "published_at DESC, id DESC",
});

export type Bulletin = { slug: string; title: string; summary: string; body: string; publishedAt: string };

const pick = (a: string, b: string) => a || b;
const toBulletin = (r: BulletinRow, lang: Locale): Bulletin => ({
  slug: r.slug,
  title: lang === "en" ? pick(r.title_en, r.title_tr) : pick(r.title_tr, r.title_en),
  summary: lang === "en" ? pick(r.summary_en, r.summary_tr) : pick(r.summary_tr, r.summary_en),
  body: lang === "en" ? pick(r.body_en, r.body_tr) : pick(r.body_tr, r.body_en),
  publishedAt: r.published_at.toISOString(),
});

/** Published issues, newest first (scheduled ones appear once their date has come). Callers check the member first. */
export async function getBulletins(lang: Locale): Promise<Bulletin[]> {
  "use cache";
  cacheTag(BULLETINS_TAG);
  cacheLife("minutes");
  const { rows } = await query<BulletinRow>(
    "SELECT * FROM member_bulletins WHERE is_active AND published_at <= now() ORDER BY published_at DESC, id DESC LIMIT 100",
  );
  return rows.map((r) => toBulletin(r, lang));
}

export async function getBulletin(lang: Locale, slug: string) {
  return (await getBulletins(lang)).find((b) => b.slug === slug) ?? null;
}
