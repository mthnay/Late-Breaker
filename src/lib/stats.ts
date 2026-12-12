import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { query } from "./db";

/*
 * Cookie-free page statistics. Only daily totals are stored (page, source site, device type):
 * no IP addresses, no visitor ids, nothing in the visitor's browser.
 */

export const STATS_TAG = "stats";
const TZ = "Europe/Istanbul";

const BOT_RE = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|embedly|whatsapp|telegram|discord|curl|wget|python|node-fetch|go-http/i;

export const isBot = (ua: string) => !ua || BOT_RE.test(ua);

export function deviceOf(ua: string): "mobile" | "tablet" | "desktop" {
  if (/ipad|tablet|(android(?!.*mobile))/i.test(ua)) return "tablet";
  if (/mobi|iphone|ipod|android/i.test(ua)) return "mobile";
  return "desktop";
}

/**
 * Keeps only the public page path; private links (registration tokens) and unknown shapes are collapsed
 * so nothing personal ends up in the table.
 */
export function cleanPath(raw: string) {
  const path = raw.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  if (!/^\/(tr|en)(\/[a-z0-9\-/.]*)?$/i.test(path) || path.length > 160) return null;
  return path.replace(/^(\/(?:tr|en)\/registration)\/.+$/i, "$1/*").toLowerCase();
}

/** "https://www.google.com.tr/search?q=…" → "google"; other sites → their host name. */
export function sourceOf(referrer: string, ownHost: string) {
  if (!referrer) return "direct";
  try {
    const host = new URL(referrer).hostname.replace(/^www\./, "").toLowerCase();
    if (!host || host === ownHost.replace(/^www\./, "")) return null;
    for (const name of ["google", "bing", "yandex", "duckduckgo", "instagram", "facebook", "youtube", "linkedin", "tiktok"])
      if (host === `${name}.com` || host.startsWith(`${name}.`) || host.endsWith(`.${name}.com`)) return name;
    if (host === "t.co" || host === "x.com" || host === "twitter.com") return "x";
    return host.slice(0, 80);
  } catch {
    return "direct";
  }
}

export async function recordView(v: { path: string; entry: boolean; source: string | null; device: "mobile" | "tablet" | "desktop" }) {
  const day = `(now() AT TIME ZONE '${TZ}')::date`;
  await query(
    `INSERT INTO stats_pages (day, path, views, entries) VALUES (${day}, $1, 1, $2)
     ON CONFLICT (day, path) DO UPDATE SET views = stats_pages.views + 1, entries = stats_pages.entries + EXCLUDED.entries`,
    [v.path, v.entry ? 1 : 0],
  );
  await query(
    `INSERT INTO stats_devices (day, device, views) VALUES (${day}, $1, 1)
     ON CONFLICT (day, device) DO UPDATE SET views = stats_devices.views + 1`,
    [v.device],
  );
  if (v.entry && v.source)
    await query(
      `INSERT INTO stats_sources (day, source, visits) VALUES (${day}, $1, 1)
       ON CONFLICT (day, source) DO UPDATE SET visits = stats_sources.visits + 1`,
      [v.source],
    );
}

/* ---------- Reports ---------- */

export type StatsReport = {
  days: number;
  views: number;
  visits: number;
  previousViews: number;
  daily: { day: string; views: number; visits: number }[];
  pages: { path: string; views: number }[];
  sources: { source: string; visits: number }[];
  devices: { device: string; views: number }[];
  languages: { lang: string; views: number }[];
};

export async function getStatsReport(days: number): Promise<StatsReport> {
  const since = `(now() AT TIME ZONE '${TZ}')::date - ($1::int - 1)`;
  const [daily, prev, pages, sources, devices, languages] = await Promise.all([
    query<{ day: string; views: number; visits: number }>(
      `SELECT d::date::text AS day, COALESCE(sum(p.views), 0)::int AS views, COALESCE(sum(p.entries), 0)::int AS visits
         FROM generate_series(${since}, (now() AT TIME ZONE '${TZ}')::date, interval '1 day') d
         LEFT JOIN stats_pages p ON p.day = d::date
        GROUP BY d ORDER BY d`,
      [days],
    ),
    query<{ views: number }>(
      `SELECT COALESCE(sum(views), 0)::int AS views FROM stats_pages WHERE day >= ${since} - $1::int AND day < ${since}`,
      [days],
    ),
    query<{ path: string; views: number }>(
      `SELECT path, sum(views)::int AS views FROM stats_pages WHERE day >= ${since} GROUP BY path ORDER BY views DESC, path LIMIT 15`,
      [days],
    ),
    query<{ source: string; visits: number }>(
      `SELECT source, sum(visits)::int AS visits FROM stats_sources WHERE day >= ${since} GROUP BY source ORDER BY visits DESC, source LIMIT 10`,
      [days],
    ),
    query<{ device: string; views: number }>(
      `SELECT device, sum(views)::int AS views FROM stats_devices WHERE day >= ${since} GROUP BY device ORDER BY views DESC`,
      [days],
    ),
    query<{ lang: string; views: number }>(
      `SELECT substring(path from 2 for 2) AS lang, sum(views)::int AS views FROM stats_pages WHERE day >= ${since} GROUP BY 1 ORDER BY views DESC`,
      [days],
    ),
  ]);
  return {
    days,
    views: daily.rows.reduce((s, r) => s + r.views, 0),
    visits: daily.rows.reduce((s, r) => s + r.visits, 0),
    previousViews: prev.rows[0]?.views ?? 0,
    daily: daily.rows,
    pages: pages.rows,
    sources: sources.rows,
    devices: devices.rows,
    languages: languages.rows,
  };
}

/** Page views over the last 30 days, for the sponsorship page (refreshed hourly). */
async function cachedMonthlyViews() {
  "use cache";
  cacheTag(STATS_TAG);
  cacheLife("hours");
  const { rows } = await query<{ views: number }>(
    `SELECT COALESCE(sum(views), 0)::int AS views FROM stats_pages WHERE day > (now() AT TIME ZONE '${TZ}')::date - 30`,
  );
  return rows[0]?.views ?? 0;
}

export async function getMonthlyViews() {
  await connection();
  return cachedMonthlyViews();
}

/** Deletes daily rows older than the given number of days (kept small; run from the admin page). */
export async function pruneStats(keepDays = 730) {
  for (const table of ["stats_pages", "stats_sources", "stats_devices"])
    await query(`DELETE FROM ${table} WHERE day < (now() AT TIME ZONE '${TZ}')::date - $1::int`, [keepDays]);
}
