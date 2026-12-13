import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Locale } from "@/i18n/config";
import { crud } from "./crud";
import { query } from "./db";
import { parseVideo, type Video } from "./video";

/** The F1 gossip corner and video corner (db/migrations/017_gossip_videos.sql). */

export const CORNER_TAG = "corner";

export type GossipRow = {
  id: number;
  title_tr: string;
  title_en: string;
  body_tr: string;
  body_en: string;
  source_name: string;
  source_url: string;
  published_on: string;
  is_active: boolean;
  updated_at: Date;
};
export type GossipInput = Omit<GossipRow, "id" | "updated_at">;

export const gossip = crud<GossipRow, GossipInput>({
  table: "gossip_items",
  columns: ["title_tr", "title_en", "body_tr", "body_en", "source_name", "source_url", "published_on", "is_active"],
  orderBy: "published_on DESC, id DESC",
});

export type VideoRow = { id: number; url: string; title_tr: string; title_en: string; published_on: string; is_active: boolean; updated_at: Date };
export type VideoInput = Omit<VideoRow, "id" | "updated_at">;

export const videos = crud<VideoRow, VideoInput>({
  table: "videos",
  columns: ["url", "title_tr", "title_en", "published_on", "is_active"],
  orderBy: "published_on DESC, id DESC",
});

const DATE = "to_char(published_on, 'YYYY-MM-DD') AS published_on";

/** Admin lists and forms read dates as YYYY-MM-DD too. */
export async function gossipList() {
  return (await query<GossipRow>(`SELECT *, ${DATE} FROM gossip_items ORDER BY gossip_items.published_on DESC, id DESC`)).rows;
}
export async function gossipGet(id: number) {
  if (!Number.isInteger(id)) return null;
  return (await query<GossipRow>(`SELECT *, ${DATE} FROM gossip_items WHERE id = $1`, [id])).rows[0] ?? null;
}
export async function videoList() {
  return (await query<VideoRow>(`SELECT *, ${DATE} FROM videos ORDER BY videos.published_on DESC, id DESC`)).rows;
}
export async function videoGet(id: number) {
  if (!Number.isInteger(id)) return null;
  return (await query<VideoRow>(`SELECT *, ${DATE} FROM videos WHERE id = $1`, [id])).rows[0] ?? null;
}

const pick = (tr: string, en: string, lang: Locale) => (lang === "tr" ? tr || en : en || tr);

export type PublicGossip = { id: number; title: string; body: string; source: { name: string; url: string } | null; date: string };
export type PublicVideo = { id: number; title: string; date: string; video: Video; url: string };

async function cachedGossip(): Promise<GossipRow[]> {
  "use cache";
  cacheTag(CORNER_TAG);
  cacheLife("hours");
  return (await query<GossipRow>(`SELECT *, ${DATE} FROM gossip_items WHERE is_active ORDER BY gossip_items.published_on DESC, id DESC LIMIT 60`)).rows;
}

async function cachedVideos(): Promise<VideoRow[]> {
  "use cache";
  cacheTag(CORNER_TAG);
  cacheLife("hours");
  return (await query<VideoRow>(`SELECT *, ${DATE} FROM videos WHERE is_active ORDER BY videos.published_on DESC, id DESC LIMIT 60`)).rows;
}

export async function getGossip(lang: Locale): Promise<PublicGossip[]> {
  return (await cachedGossip()).map((r) => ({
    id: r.id,
    title: pick(r.title_tr, r.title_en, lang),
    body: pick(r.body_tr, r.body_en, lang),
    source: r.source_url ? { name: r.source_name || new URL(r.source_url).hostname.replace(/^www\./, ""), url: r.source_url } : null,
    date: r.published_on,
  }));
}

export async function getVideos(lang: Locale): Promise<PublicVideo[]> {
  return (await cachedVideos()).flatMap((r) => {
    const video = parseVideo(r.url);
    return video ? [{ id: r.id, title: pick(r.title_tr, r.title_en, lang), date: r.published_on, video, url: r.url }] : [];
  });
}
