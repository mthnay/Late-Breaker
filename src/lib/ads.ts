import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Locale } from "@/i18n/config";
import { crud } from "./crud";
import { query } from "./db";
import { mediaImage } from "./media";
import { TIME_ZONE } from "./time";

/**
 * Ads sold directly by the team: a few fixed places on the site, at most one banner each,
 * always labelled "Advertisement". No ad network and no cookies; only daily totals are counted.
 */
export const ADS_TAG = "ads";

export const AD_PLACEMENTS = ["home", "article", "news_list", "world"] as const;
export type AdPlacement = (typeof AD_PLACEMENTS)[number];
export const isAdPlacement = (v: unknown): v is AdPlacement => typeof v === "string" && (AD_PLACEMENTS as readonly string[]).includes(v);

export const AD_LANGS = ["all", "tr", "en"] as const;
export type AdLang = (typeof AD_LANGS)[number];
export const isAdLang = (v: unknown): v is AdLang => typeof v === "string" && (AD_LANGS as readonly string[]).includes(v);

export type AdRow = {
  id: number;
  name: string;
  placement: AdPlacement;
  image_id: string | null;
  image_mobile_id: string | null;
  url: string;
  alt_tr: string;
  alt_en: string;
  lang: AdLang;
  starts_on: string | null;
  ends_on: string | null;
  weight: number;
  is_active: boolean;
  sort_order: number;
  updated_at: Date;
};
export type AdInput = Omit<AdRow, "id" | "updated_at">;

export const ads = crud<AdRow, AdInput>({
  table: "ads",
  columns: ["name", "placement", "image_id", "image_mobile_id", "url", "alt_tr", "alt_en", "lang", "starts_on", "ends_on", "weight", "is_active", "sort_order"],
  orderBy: "is_active DESC, placement, sort_order, id DESC",
  mediaColumns: ["image_id", "image_mobile_id"],
});

type LiveAd = Pick<AdRow, "id" | "placement" | "image_id" | "image_mobile_id" | "alt_tr" | "alt_en" | "lang" | "starts_on" | "ends_on" | "weight">;

async function cachedLiveAds(): Promise<LiveAd[]> {
  "use cache";
  cacheTag(ADS_TAG);
  cacheLife("hours");
  const { rows } = await query<LiveAd>(
    `SELECT id, placement, image_id, image_mobile_id, alt_tr, alt_en, lang, starts_on, ends_on, weight
       FROM ads WHERE is_active AND image_id IS NOT NULL ORDER BY sort_order, id`,
  );
  return rows;
}

/** Today in Istanbul as YYYY-MM-DD (campaign dates are whole days in Turkish time). */
export const todayIstanbul = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);

/** Whether an ad runs on `day` (both dates inclusive, either may be empty). */
export const runsOn = (ad: Pick<AdRow, "starts_on" | "ends_on">, day: string) => (!ad.starts_on || ad.starts_on <= day) && (!ad.ends_on || ad.ends_on >= day);

/** Picks one ad by weight from those that may run here today; `rand` is in [0, 1). */
export function pickWeighted<T extends { weight: number }>(items: T[], rand: number): T | null {
  const total = items.reduce((s, a) => s + Math.max(1, a.weight), 0);
  let r = rand * total;
  for (const a of items) {
    r -= Math.max(1, a.weight);
    if (r < 0) return a;
  }
  return items[items.length - 1] ?? null;
}

export type PublicAd = {
  id: number;
  alt: string;
  desktop: { src: string; srcSet: string };
  mobile: { src: string; srcSet: string } | null;
};

/** The ad to show in a placement for this request, or null. Call only below connection() (it is random per request). */
export async function adFor(placement: AdPlacement, lang: Locale): Promise<PublicAd | null> {
  const day = todayIstanbul();
  const candidates = (await cachedLiveAds()).filter((a) => a.placement === placement && (a.lang === "all" || a.lang === lang) && runsOn(a, day));
  const ad = pickWeighted(candidates, Math.random());
  const desktop = ad && mediaImage(ad.image_id, 1920);
  if (!ad || !desktop) return null;
  return {
    id: ad.id,
    alt: (lang === "en" && ad.alt_en) || ad.alt_tr || ad.alt_en,
    desktop,
    mobile: mediaImage(ad.image_mobile_id, 1080),
  };
}

/** The link target for a click, or null if the ad is unknown or switched off. */
export async function adTarget(id: number) {
  if (!Number.isInteger(id)) return null;
  const { rows } = await query<{ url: string }>("SELECT url FROM ads WHERE id = $1 AND is_active", [id]);
  return rows[0]?.url ?? null;
}

export async function recordAdEvent(id: number, kind: "view" | "click") {
  const col = kind === "view" ? "views" : "clicks";
  await query(
    `INSERT INTO ad_stats (ad_id, day, ${col})
     SELECT id, (now() AT TIME ZONE '${TIME_ZONE}')::date, 1 FROM ads WHERE id = $1
     ON CONFLICT (ad_id, day) DO UPDATE SET ${col} = ad_stats.${col} + 1`,
    [id],
  );
}

export type AdTotals = { views: number; clicks: number; views30: number; clicks30: number };

/** View and click totals per ad (all time and the last 30 days), for the admin. */
export async function adTotals(): Promise<Map<number, AdTotals>> {
  const { rows } = await query<{ ad_id: number; views: string; clicks: string; views30: string; clicks30: string }>(
    `SELECT ad_id, sum(views) AS views, sum(clicks) AS clicks,
            sum(views)  FILTER (WHERE day > (now() AT TIME ZONE '${TIME_ZONE}')::date - 30) AS views30,
            sum(clicks) FILTER (WHERE day > (now() AT TIME ZONE '${TIME_ZONE}')::date - 30) AS clicks30
       FROM ad_stats GROUP BY ad_id`,
  );
  return new Map(rows.map((r) => [r.ad_id, { views: Number(r.views), clicks: Number(r.clicks), views30: Number(r.views30 ?? 0), clicks30: Number(r.clicks30 ?? 0) }]));
}
