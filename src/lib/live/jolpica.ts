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
const g = globalThis as typeof globalThis & { __jolpicaQueue?: Promise<unknown>; __jolpicaBusy?: number; __jolpicaLow?: Promise<unknown> };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const isRateLimit = (err: unknown) => String(err).includes("429");

async function fetchWithRetry<T>(url: string): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await getJson<T>(url);
    } catch (err) {
      if (attempt >= RETRY_MS.length || !isRateLimit(err)) throw err;
      await sleep(RETRY_MS[attempt]);
    }
  }
}

/** One request through the shared queue; `once` makes a single attempt (the caller retries outside the queue). */
function enqueue<T>(url: string, once = false): Promise<T> {
  const run = (g.__jolpicaQueue ?? Promise.resolve()).then(async () => {
    try {
      return await (once ? getJson<T>(url) : fetchWithRetry<T>(url));
    } finally {
      await sleep(GAP_MS);
    }
  });
  g.__jolpicaQueue = run.catch(() => undefined);
  return run;
}

/**
 * Queues one request. Background loads (long histories that no page waits on) pass `low`: they go one
 * at a time and only while no normal request is waiting, so they never hold up a page.
 */
export function paced<T>(url: string, opts: { low?: boolean } = {}): Promise<T> {
  if (opts.low) {
    const run = (g.__jolpicaLow ?? Promise.resolve()).then(async () => {
      // A rate-limited background request waits outside the shared queue, so page requests never queue behind its pauses.
      for (let attempt = 0; ; attempt++) {
        while ((g.__jolpicaBusy ?? 0) > 0) await sleep(GAP_MS);
        try {
          return await enqueue<T>(url, true);
        } catch (err) {
          if (attempt >= RETRY_MS.length || !isRateLimit(err)) throw err;
          await sleep(RETRY_MS[attempt]);
        }
      }
    });
    g.__jolpicaLow = run.catch(() => undefined);
    return run;
  }
  g.__jolpicaBusy = (g.__jolpicaBusy ?? 0) + 1;
  return enqueue<T>(url).finally(() => {
    g.__jolpicaBusy = (g.__jolpicaBusy ?? 1) - 1;
  });
}

/** Driver careers change only on race weekends: refresh every 6 hours, keep the last copy for a week. */
export const CAREER_CACHE = { stale: 300, revalidate: 6 * 3600, expire: 7 * 86400 } as const;

