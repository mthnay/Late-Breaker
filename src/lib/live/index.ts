import "server-only";
import { connection } from "next/server";
import type { Locale } from "@/i18n/config";
import { load } from "@/lib/load";
import { getSettings } from "@/lib/settings";
import { cachedF1 } from "./f1";
import { DEFAULT_FEEDS, cachedHeadlines } from "./feeds";
import { normName } from "./http";
import { cachedMotoGP } from "./motogp";
import type { LiveSeries, LiveSeriesId } from "./types";
import { MOTO_ENABLED } from "@/lib/features";

export { LIVE_TAG } from "./http";
export type * from "./types";
export type { Headline } from "./feeds";

const LOADERS: Record<LiveSeriesId, () => Promise<LiveSeries>> = { f1: cachedF1, motogp: cachedMotoGP };

/** One series' live data, or null if its source is unreachable (the page then shows a notice). */
export async function getLiveSeries(id: LiveSeriesId) {
  // MotoGP is switched off with the rest of the motorcycle pages (see lib/features.ts).
  if (id === "motogp" && !MOTO_ENABLED) {
    await connection(); // request time, as load() does, so Date.now() is allowed
    return { data: null, now: Date.now() };
  }
  const data = await load(`live:${id}`, LOADERS[id], null);
  return { data, now: Date.now() };
}

/** Feed URLs from /admin/settings (one per line), or the defaults for the language. */
export async function getHeadlines(lang: Locale, limit = 18) {
  const settings = await getSettings();
  const custom = (settings[`feeds_${lang}`] ?? "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const feeds = custom.length ? custom : DEFAULT_FEEDS[lang];
  return load(`live:feeds:${lang}`, () => cachedHeadlines(feeds, limit), []);
}

export type LiveStandingMatch = { id: LiveSeriesId; series: string; season: number; pos: number; points: number; total: number };

/**
 * Finds a person in the live championship tables by name ("Marc Márquez" ↔ "Marc Marquez", "Kimi Antonelli" ↔ "Andrea Kimi Antonelli").
 * Returns their current position and points, or null.
 */
export function findStanding(name: string, series: (LiveSeries | null)[]): LiveStandingMatch | null {
  const wanted = normName(name).split(" ");
  const last = wanted.at(-1)!;
  const first = wanted[0];
  for (const s of series) {
    if (!s) continue;
    const tables = [
      { label: s.id === "f1" ? "Formula 1" : "MotoGP", rows: s.drivers },
      ...s.categories.map((c) => ({ label: c.name, rows: c.riders })),
    ];
    for (const t of tables) {
      const hit = t.rows.find((r) => {
        const parts = normName(r.name).split(" ");
        return parts.at(-1) === last && parts.includes(first);
      });
      if (hit) return { id: s.id, series: t.label, season: s.standingsSeason, pos: hit.pos, points: hit.points, total: t.rows.length };
    }
  }
  return null;
}
