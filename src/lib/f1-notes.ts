import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Locale } from "@/i18n/config";
import { crud } from "./crud";
import { query } from "./db";
import { mediaImage } from "./media";

/** Editor-written extras for F1 driver pages (see db/migrations/015_f1_driver_notes.sql). */

export const F1_NOTES_TAG = "f1-notes";
export const F1_DRIVER_ID_RE = /^[a-z0-9_]{2,40}$/;

export type F1NoteRow = {
  id: number;
  driver_id: string;
  photo_id: string | null;
  photo_credit: string;
  bio_tr: string;
  bio_en: string;
  highlight_tr: string;
  highlight_en: string;
  news_title_tr: string;
  news_title_en: string;
  news_url: string;
  press_title_tr: string;
  press_title_en: string;
  press_url: string;
  press_date: string | null;
  video_url: string;
  junior_series: string;
  updated_at: Date;
};
export type F1NoteInput = Omit<F1NoteRow, "id" | "updated_at">;

export const f1Notes = crud<F1NoteRow, F1NoteInput>({
  table: "f1_driver_notes",
  columns: [
    "driver_id", "photo_id", "photo_credit", "bio_tr", "bio_en", "highlight_tr", "highlight_en",
    "news_title_tr", "news_title_en", "news_url", "press_title_tr", "press_title_en", "press_url", "press_date",
    "video_url", "junior_series",
  ],
  orderBy: "driver_id",
  mediaColumns: ["photo_id"],
});

const SELECT = `SELECT id, driver_id, photo_id, photo_credit, bio_tr, bio_en, highlight_tr, highlight_en,
  news_title_tr, news_title_en, news_url, press_title_tr, press_title_en, press_url,
  to_char(press_date, 'YYYY-MM-DD') AS press_date, video_url, junior_series, updated_at
  FROM f1_driver_notes`;

export async function getF1NoteFresh(driverId: string) {
  const { rows } = await query<F1NoteRow>(`${SELECT} WHERE driver_id = $1`, [driverId]);
  return rows[0] ?? null;
}

async function cachedNotes(): Promise<F1NoteRow[]> {
  "use cache";
  cacheTag(F1_NOTES_TAG);
  cacheLife("days");
  const { rows } = await query<F1NoteRow>(`${SELECT} ORDER BY driver_id`);
  return rows;
}

export type JuniorSeason = { year: string; series: string; team: string; result: string };

/** "2019 | Formula 2 | ART | 3." lines → rows; lines without a series are skipped. */
export function parseJuniorLines(text: string): JuniorSeason[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.split("|").map((p) => p.trim()))
    .filter((p) => p.length >= 2 && p[1])
    .map(([year, series, team = "", result = ""]) => ({ year, series, team, result }));
}

export type F1DriverNote = {
  /** The editors' photo, else a free one from Wikimedia Commons (`href`: its page, with the licence). */
  photo: { src: string; srcSet: string; credit: string; href?: string } | null;
  bio: string;
  highlight: string;
  news: { title: string; url: string } | null;
  press: { title: string; url: string; date: string | null } | null;
  video: string;
  junior: JuniorSeason[];
};

const pick = (tr: string, en: string, lang: Locale) => (lang === "tr" ? tr || en : en || tr);

export function noteFor(row: F1NoteRow | undefined, lang: Locale): F1DriverNote | null {
  if (!row) return null;
  const img = mediaImage(row.photo_id, 828);
  return {
    photo: img ? { ...img, credit: row.photo_credit } : null,
    bio: pick(row.bio_tr, row.bio_en, lang),
    highlight: pick(row.highlight_tr, row.highlight_en, lang),
    news: row.news_url ? { title: pick(row.news_title_tr, row.news_title_en, lang) || row.news_url, url: row.news_url } : null,
    press: row.press_url ? { title: pick(row.press_title_tr, row.press_title_en, lang) || row.press_url, url: row.press_url, date: row.press_date } : null,
    video: row.video_url,
    junior: parseJuniorLines(row.junior_series),
  };
}

/** All notes by driver id (cached; refreshed when the admin saves). */
export async function getF1Notes(): Promise<Map<string, F1NoteRow>> {
  return new Map((await cachedNotes()).map((r) => [r.driver_id, r]));
}

/* ---------- Circuits ---------- */

export type F1CircuitNoteRow = { id: number; circuit_id: string; intro_tr: string; intro_en: string; hotspots: string; updated_at: Date };
export type F1CircuitNoteInput = Omit<F1CircuitNoteRow, "id" | "updated_at">;
export const F1_CIRCUIT_RE = /^[a-z0-9_-]{2,40}$/;

export const f1CircuitNotes = crud<F1CircuitNoteRow, F1CircuitNoteInput>({
  table: "f1_circuit_notes",
  columns: ["circuit_id", "intro_tr", "intro_en", "hotspots"],
  orderBy: "circuit_id",
});

export async function getCircuitNoteFresh(circuitId: string) {
  const { rows } = await query<F1CircuitNoteRow>("SELECT * FROM f1_circuit_notes WHERE circuit_id = $1", [circuitId]);
  return rows[0] ?? null;
}

async function cachedCircuitNotes(): Promise<F1CircuitNoteRow[]> {
  "use cache";
  cacheTag(F1_NOTES_TAG);
  cacheLife("days");
  const { rows } = await query<F1CircuitNoteRow>("SELECT * FROM f1_circuit_notes ORDER BY circuit_id");
  return rows;
}

export async function getCircuitNotes(): Promise<Map<string, F1CircuitNoteRow>> {
  return new Map((await cachedCircuitNotes()).map((r) => [r.circuit_id, r]));
}

export type Hotspot = { name: string; at: number; tr: string; en: string };

/** "Turn 8 | 42 | metin | text" lines → hot spots; a line needs a name and a position 0–100. */
export function parseHotspots(text: string): Hotspot[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.split("|").map((p) => p.trim()))
    .filter((p) => p[0] && p[1] !== undefined && /^\d{1,3}(\.\d+)?$/.test(p[1]) && Number(p[1]) <= 100)
    .map(([name, at, tr = "", en = ""]) => ({ name, at: Number(at), tr, en }));
}

/** The note with a fallback photo (from Wikimedia Commons) when the editors have not uploaded one. */
export function withPhoto(note: F1DriverNote | null, photo: F1DriverNote["photo"] | undefined): F1DriverNote | null {
  if (note?.photo || !photo) return note;
  return { ...(note ?? { bio: "", highlight: "", news: null, press: null, video: "", junior: [] }), photo };
}
