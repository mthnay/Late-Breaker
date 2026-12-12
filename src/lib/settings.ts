import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { query } from "./db";
import { SETTING_KEYS, type Settings } from "./settings-schema";

export const SETTINGS_TAG = "settings";

/** Settings plus values managed outside the settings form (e.g. the hero photo's media id). */
export type SiteSettings = Settings & { hero_image: string };

function withDefaults(stored: Partial<SiteSettings>): SiteSettings {
  const s = Object.fromEntries([...SETTING_KEYS, "hero_image"].map((k) => [k, stored[k as keyof SiteSettings] ?? ""])) as SiteSettings;
  if (!s.contact_email) s.contact_email = process.env.NEXT_PUBLIC_CONTACT_EMAIL ?? "";
  return s;
}

async function loadSettings(): Promise<SiteSettings> {
  const { rows } = await query<{ key: string; value: string }>("SELECT key, value FROM site_settings");
  return withDefaults(Object.fromEntries(rows.map((r) => [r.key, r.value])));
}

async function cachedSettings() {
  "use cache";
  cacheTag(SETTINGS_TAG);
  cacheLife("days");
  return loadSettings();
}

/**
 * Settings for the public site: request-time (no DB needed at build), then cached.
 * Falls back to defaults if the database is unreachable, so the page still renders.
 */
export async function getSettings(): Promise<SiteSettings> {
  await connection();
  try {
    return await cachedSettings();
  } catch (err) {
    console.error("[settings] could not load settings", err);
    return withDefaults({});
  }
}

/** Uncached, for the admin form and server-side jobs. */
export const getSettingsFresh = loadSettings;

export async function saveSettings(values: Settings) {
  const keys = SETTING_KEYS;
  await query(
    `INSERT INTO site_settings (key, value)
     SELECT * FROM unnest($1::text[], $2::text[])
     ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
    [keys, keys.map((k) => values[k])],
  );
}

/** Stores (or clears) the home page hero photo's media id. */
export async function setHeroImage(id: string | null) {
  if (id) {
    await query(
      `INSERT INTO site_settings (key, value) VALUES ('hero_image', $1)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
      [id],
    );
  } else {
    await query("DELETE FROM site_settings WHERE key = 'hero_image'");
  }
}
