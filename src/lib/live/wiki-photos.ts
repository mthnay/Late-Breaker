import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getJson, LIVE_TAG } from "./http";

/**
 * Driver photos from Wikimedia Commons: the main image of each driver's Wikipedia article, kept only
 * when Commons lists it under a free licence (CC BY, CC BY-SA, CC0, public domain). Each photo carries
 * its author and licence, shown under it as the licences require. Photos uploaded in the admin panel win.
 */
export type WikiPhoto = { src: string; srcSet: string; credit: string; href: string };

const API = "https://en.wikipedia.org/w/api.php";
const FREE = /^(cc[ -]by|cc0|public domain|pd\b)/i;
const BATCH = 40;

type Pages = { query?: { normalized?: { from: string; to: string }[]; redirects?: { from: string; to: string }[]; pages?: Page[] } };
type Page = {
  title: string;
  missing?: boolean;
  pageimage?: string;
  imageinfo?: { width?: number; thumburl?: string; descriptionurl?: string; extmetadata?: Record<string, { value?: string }> }[];
};

/** "http://en.wikipedia.org/wiki/Max_Verstappen" → "Max Verstappen" (English articles only). */
export function wikiTitle(url: string | null | undefined) {
  const m = url?.match(/^https?:\/\/en\.wikipedia\.org\/wiki\/([^#?]+)/);
  if (!m) return null;
  try {
    return decodeURIComponent(m[1]).replace(/_/g, " ");
  } catch {
    return null;
  }
}

/** Plain text from the HTML Commons gives for the author ("<a …>Jen Ross</a>" → "Jen Ross"). */
export function plainText(html: string) {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** The same Commons thumbnail at another of its standard widths ("…/500px-Name.jpg?…" → "…/960px-Name.jpg?…"). */
export const atWidth = (thumb: string, w: number) => thumb.replace(/\/\d+px-([^/?]+)(\?.*)?$/, `/${w}px-$1$2`);

const chunks = <T,>(list: T[], n: number) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));

async function query(params: Record<string, string>) {
  const qs = new URLSearchParams({ action: "query", format: "json", formatversion: "2", origin: "*", ...params });
  return getJson<Pages>(`${API}?${qs}`);
}

/** Wikipedia article URL → its free photo. Articles without one (or with a non-free one) are left out. */
export async function cachedWikiPhotos(urls: string[]): Promise<Record<string, WikiPhoto>> {
  "use cache";
  cacheTag(LIVE_TAG);
  // Article photos rarely change: check weekly, keep the last answer for a month if Wikipedia is unreachable.
  cacheLife({ stale: 3600, revalidate: 7 * 86400, expire: 30 * 86400 });

  const byTitle = new Map<string, string>(); // article title → the URL it came from
  for (const url of urls) {
    const title = wikiTitle(url);
    if (title) byTitle.set(title, url);
  }
  if (byTitle.size === 0) return {};

  // 1. Each article's main image.
  const fileOf = new Map<string, string>(); // URL → "File:…"
  for (const titles of chunks([...byTitle.keys()], BATCH)) {
    const data = await query({ redirects: "1", prop: "pageimages", piprop: "name", titles: titles.join("|") });
    const q = data.query ?? {};
    // Follow the API's renames (spelling normalised, redirects) back to the title we asked for.
    const back = new Map<string, string>();
    for (const r of [...(q.normalized ?? []), ...(q.redirects ?? [])]) back.set(r.to, back.get(r.from) ?? r.from);
    for (const page of q.pages ?? []) {
      if (!page.pageimage) continue;
      const asked = back.get(page.title) ?? page.title;
      const url = byTitle.get(asked);
      if (url) fileOf.set(url, `File:${page.pageimage}`);
    }
  }
  if (fileOf.size === 0) return {};

  // 2. Each image's licence, author and a thumbnail.
  const info = new Map<string, WikiPhoto>();
  for (const files of chunks([...new Set(fileOf.values())], BATCH)) {
    const data = await query({
      prop: "imageinfo",
      iiprop: "url|size|extmetadata",
      iiurlwidth: "500", // Commons serves fixed widths (…, 330, 500, 960, …)
      iiextmetadatafilter: "Artist|LicenseShortName",
      titles: files.join("|"),
    });
    const q = data.query ?? {};
    const back = new Map((q.normalized ?? []).map((r) => [r.to, r.from]));
    for (const page of q.pages ?? []) {
      const ii = page.imageinfo?.[0];
      const licence = plainText(ii?.extmetadata?.LicenseShortName?.value ?? "");
      if (!ii?.thumburl || !ii.descriptionurl || !FREE.test(licence)) continue;
      const author = plainText(ii.extmetadata?.Artist?.value ?? "").replace(/\s+;/g, ";");
      info.set(back.get(page.title) ?? page.title, {
        src: ii.thumburl,
        // A larger copy for sharp screens, only where the original is big enough (Commons does not scale up).
        srcSet: [500, 960]
          .filter((w) => w === 500 || (ii.width ?? 0) >= w)
          .map((w) => `${atWidth(ii.thumburl!, w)} ${w}w`)
          .join(", "),
        credit: [author, licence, "Wikimedia Commons"].filter(Boolean).join(" · "),
        href: ii.descriptionurl,
      });
    }
  }

  const out: Record<string, WikiPhoto> = {};
  for (const [url, file] of fileOf) {
    const photo = info.get(file);
    if (photo) out[url] = photo;
  }
  return out;
}
