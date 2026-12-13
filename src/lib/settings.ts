import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import { query } from "./db";
import { SETTING_KEYS, type Settings } from "./settings-schema";

export const SETTINGS_TAG = "settings";

/** Photos managed outside the settings form, stored as media ids. */
export const IMAGE_SETTING_KEYS = ["hero_image", "pit_moto_image", "pit_car_image"] as const;
export type ImageSettingKey = (typeof IMAGE_SETTING_KEYS)[number];
export const isImageSettingKey = (v: unknown): v is ImageSettingKey =>
  typeof v === "string" && (IMAGE_SETTING_KEYS as readonly string[]).includes(v);

/** Settings plus the photo media ids. */
export type SiteSettings = Settings & Record<ImageSettingKey, string>;

function withDefaults(stored: Partial<SiteSettings>): SiteSettings {
  const s = Object.fromEntries([...SETTING_KEYS, ...IMAGE_SETTING_KEYS].map((k) => [k, stored[k as keyof SiteSettings] ?? ""])) as SiteSettings;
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

/** Stores (or clears) one of the photo settings (hero photo, pit lane bike / car). */
export async function setImageSetting(key: ImageSettingKey, id: string | null) {
  if (id) {
    await query(
      `INSERT INTO site_settings (key, value) VALUES ($1, $2)
       ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`,
      [key, id],
    );
  } else {
    await query("DELETE FROM site_settings WHERE key = $1", [key]);
  }
}
