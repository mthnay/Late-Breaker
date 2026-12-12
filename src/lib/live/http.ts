import "server-only";

/** Live data from public motorsport APIs and RSS feeds. Nothing here is official or guaranteed. */

export const LIVE_TAG = "live";

/** Refresh live data every 15 minutes in the background; keep serving the last copy for up to 3 days if a source is down. */
export const LIVE_CACHE = { stale: 300, revalidate: 900, expire: 3 * 86400 } as const;

const UA = "LateBreakerSite/1.0 (motorsport team website; live calendar widget)";

async function get(url: string, accept: string) {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: accept },
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} — ${url}`);
  return res;
}

export const getJson = async <T>(url: string): Promise<T> => (await get(url, "application/json")).json() as Promise<T>;
export const getText = async (url: string): Promise<string> => (await get(url, "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.5")).text();

/** "2026-12-01T10:00:00+0100" → ISO (some APIs omit the colon in the offset). */
export function toIso(value: string) {
  const fixed = value.replace(/([+-]\d{2})(\d{2})$/, "$1:$2");
  const d = new Date(fixed);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

/** Lower-case, accent-free form for matching names across sources ("Márquez" = "Marquez", "Razgatlıoğlu" = "Razgatlioglu"). */
export const normName = (s: string) =>
  s
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
