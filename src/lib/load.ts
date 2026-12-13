import "server-only";
import { connection } from "next/server";

/**
 * Loads data for a page section, falling back (and logging) if the database fails,
 * so one broken query never takes down the whole page.
 * connection() runs first and outside the try: during the build it stops prerendering here.
 */
export async function load<T>(label: string, fn: () => Promise<T>, fallback: T): Promise<T> {
  await connection();
  try {
    return await fn();
  } catch (err) {
    console.error(`[${label}] could not load data`, err);
    return fallback;
  }
}

/** The current time at request time (after connection(), so it is never frozen into a prerender). */
export async function requestNow() {
  await connection();
  return Date.now();
}
