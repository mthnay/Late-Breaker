import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Locale } from "@/i18n/config";
import { LIVE_CACHE, LIVE_TAG, getText } from "./http";
import { MOTO_ENABLED } from "@/lib/features";

/**
 * Headlines from motorsport news RSS feeds. Only the title, date, source name and a link back are shown;
 * article text and photos stay on the publisher's site.
 */

export type Headline = { title: string; url: string; date: string; source: string };

/** Used when no feeds are set in /admin/settings. MotoGP feeds are left out while motorcycles are off. */
const ALL_FEEDS: Record<Locale, string[]> = {
  tr: ["https://tr.motorsport.com/rss/f1/news/", "https://tr.motorsport.com/rss/motogp/news/"],
  en: [
    "https://www.autosport.com/rss/f1/news/",
    "https://www.autosport.com/rss/motogp/news/",
    "https://www.crash.net/rss/f1",
    "https://www.crash.net/rss/motogp",
    "https://www.the-race.com/feed/",
  ],
};
const keep = (url: string) => MOTO_ENABLED || !url.includes("motogp");
export const DEFAULT_FEEDS: Record<Locale, string[]> = {
  tr: ALL_FEEDS.tr.filter(keep),
  en: ALL_FEEDS.en.filter(keep),
};

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decode(s: string) {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, e) => ENTITIES[e.toLowerCase()] ?? m)
    .replace(/\s+/g, " ")
    .trim();
}

const tag = (xml: string, name: string) => {
  const m = xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i"));
  return m ? decode(m[1]) : "";
};

/** Drops tracking parameters so the same story from two feeds is recognised as one. */
function cleanUrl(raw: string) {
  try {
    const u = new URL(raw);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    for (const k of [...u.searchParams.keys()]) if (k.startsWith("utm_")) u.searchParams.delete(k);
    return u.toString();
  } catch {
    return null;
  }
}

/** Parses RSS 2.0 (and simple Atom) into headlines. */
export function parseFeed(xml: string): Headline[] {
  const channel = xml.match(/<channel[\s\S]*?<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? xml.match(/<feed[\s\S]*?<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "";
  const source = decode(channel).replace(/\s+-\s+.*$/, "").trim();
  const items = xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) ?? [];
  const out: Headline[] = [];
  for (const item of items.slice(0, 40)) {
    const title = tag(item, "title");
    const link = tag(item, "link") || item.match(/<link[^>]*href="([^"]+)"/i)?.[1] || "";
    const dateRaw = tag(item, "pubDate") || tag(item, "published") || tag(item, "updated") || tag(item, "dc:date");
    const url = cleanUrl(decode(link));
    const date = new Date(dateRaw);
    if (!title || !url || Number.isNaN(date.getTime())) continue;
    out.push({ title: title.slice(0, 220), url, date: date.toISOString(), source: source || new URL(url).hostname.replace(/^www\./, "") });
  }
  return out;
}

/** Latest headlines from all feeds, newest first, duplicates removed. Feeds that fail are skipped. */
export async function cachedHeadlines(feeds: string[], limit = 18): Promise<Headline[]> {
  "use cache";
  cacheTag(LIVE_TAG);
  cacheLife(LIVE_CACHE);
  const results = await Promise.allSettled(feeds.map(async (f) => parseFeed(await getText(f))));
  const seen = new Set<string>();
  const all: Headline[] = [];
  for (const r of results) {
    if (r.status === "rejected") {
      console.error("[live:feeds]", r.reason instanceof Error ? r.reason.message : r.reason);
      continue;
    }
    for (const h of r.value) {
      const key = h.url.split("?")[0];
      if (seen.has(key)) continue;
      seen.add(key);
      all.push(h);
    }
  }
  if (all.length === 0 && results.every((r) => r.status === "rejected")) throw new Error("No feed could be read");
  return all.sort((a, b) => b.date.localeCompare(a.date)).slice(0, limit);
}
