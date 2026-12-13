import "server-only";
import { getJson } from "./http";

/** Shared access to the Jolpica F1 API (the open successor of the Ergast API). */
export const API = "https://api.jolpi.ca/ergast/f1";

export type MR<T> = { MRData: T & { total: string } };

/* ---------- Gentle request pacing ---------- */

// Jolpica allows a few requests a second and a few hundred an hour, so every request from this module
// goes through one shared queue (on globalThis: route bundles each get their own module copy),
// and a "429 Too Many Requests" is retried after a pause instead of failing the page.
const GAP_MS = 350;
const RETRY_MS = [2_000, 6_000, 15_000];
const g = globalThis as typeof globalThis & { __jolpicaQueue?: Promise<unknown> };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchWithRetry<T>(url: string): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await getJson<T>(url);
    } catch (err) {
      if (attempt >= RETRY_MS.length || !String(err).includes("429")) throw err;
      await sleep(RETRY_MS[attempt]);
    }
  }
}

export function paced<T>(url: string): Promise<T> {
  const run = (g.__jolpicaQueue ?? Promise.resolve()).then(async () => {
    try {
      return await fetchWithRetry<T>(url);
    } finally {
      await sleep(GAP_MS);
    }
  });
  g.__jolpicaQueue = run.catch(() => undefined);
  return run;
}

/** Driver careers change only on race weekends: refresh every 6 hours, keep the last copy for a week. */
export const CAREER_CACHE = { stale: 300, revalidate: 6 * 3600, expire: 7 * 86400 } as const;

