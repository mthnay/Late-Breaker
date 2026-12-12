import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import type { Locale } from "@/i18n/config";
import { crud } from "./crud";
import { query } from "./db";

export const GALLERY_TAG = "gallery";

export type PublicPhoto = { id: number; media_id: string; thumb_id: string | null; width: number; height: number; caption: string };

export type PublicAlbum = {
  id: number;
  slug: string;
  title: string;
  description: string;
  taken_on: string;
  credit: string;
  event_id: number | null;
  event_slug: string | null;
  event_title: string | null;
  cover: PublicPhoto | null;
  photo_count: number;
};

const ALBUM_SELECT = (locale: Locale) => `
  SELECT a.id, a.slug, a.title_${locale} AS title, a.description_${locale} AS description, a.taken_on, a.credit, a.event_id,
         CASE WHEN e.is_active THEN e.slug END AS event_slug, CASE WHEN e.is_active THEN e.title_${locale} END AS event_title,
         (SELECT count(*)::int FROM album_photos p WHERE p.album_id = a.id) AS photo_count,
         (SELECT json_build_object('id', p.id, 'media_id', p.media_id, 'thumb_id', p.thumb_id, 'width', p.width, 'height', p.height, 'caption', p.caption_${locale})
            FROM album_photos p WHERE p.album_id = a.id ORDER BY p.is_cover DESC, p.sort_order, p.id LIMIT 1) AS cover
    FROM albums a LEFT JOIN events e ON e.id = a.event_id
   WHERE a.is_active AND EXISTS (SELECT 1 FROM album_photos p WHERE p.album_id = a.id)`;

async function cachedAlbums(locale: Locale): Promise<PublicAlbum[]> {
  "use cache";
  cacheTag(GALLERY_TAG);
  cacheLife("days");
  const { rows } = await query<PublicAlbum>(`${ALBUM_SELECT(locale)} ORDER BY a.taken_on DESC, a.id DESC`);
  return rows;
}

/** Published albums that have at least one photo, newest first. */
export async function getAlbums(locale: Locale) {
  await connection();
  return cachedAlbums(locale);
}

async function cachedAlbumPhotos(albumId: number, locale: Locale): Promise<PublicPhoto[]> {
  "use cache";
  cacheTag(GALLERY_TAG);
  cacheLife("days");
  const { rows } = await query<PublicPhoto>(
    `SELECT id, media_id, thumb_id, width, height, caption_${locale} AS caption FROM album_photos WHERE album_id = $1 ORDER BY sort_order, id`,
    [albumId],
  );
  return rows;
}

export async function getAlbum(locale: Locale, slug: string) {
  const album = (await getAlbums(locale)).find((a) => a.slug === slug);
  if (!album) return null;
  return { album, photos: await cachedAlbumPhotos(album.id, locale) };
}

/** The album linked to an event, with its photos (for the event page). */
export async function getEventAlbum(locale: Locale, eventId: number) {
  const album = (await getAlbums(locale)).find((a) => a.event_id === eventId);
  if (!album) return null;
  return { album, photos: await cachedAlbumPhotos(album.id, locale) };
}

/* ---------- Admin ---------- */

export type AlbumRow = {
  id: number;
  slug: string;
  title_tr: string;
  title_en: string;
  description_tr: string;
  description_en: string;
  event_id: number | null;
  taken_on: string;
  credit: string;
  is_active: boolean;
  updated_at: Date;
};
export type AlbumInput = Omit<AlbumRow, "id" | "updated_at">;

const albumCrud = crud<AlbumRow, AlbumInput>({
  table: "albums",
  columns: ["slug", "title_tr", "title_en", "description_tr", "description_en", "event_id", "taken_on", "credit", "is_active"],
  orderBy: "taken_on DESC, id DESC",
});

export const albums = {
  ...albumCrud,
  /** Deletes the album and returns its photos' media ids, so the images can be removed too. */
  async remove(id: number): Promise<string[]> {
    const { rows } = await query<{ media_id: string; thumb_id: string | null }>("SELECT media_id, thumb_id FROM album_photos WHERE album_id = $1", [id]);
    await albumCrud.remove(id);
    return rows.flatMap((r) => [r.media_id, r.thumb_id]).filter((v): v is string => !!v);
  },
};

export async function listAlbumsWithCounts() {
  const { rows } = await query<AlbumRow & { photo_count: number; cover: string | null }>(
    `SELECT a.*, (SELECT count(*)::int FROM album_photos p WHERE p.album_id = a.id) AS photo_count,
            (SELECT COALESCE(p.thumb_id, p.media_id) FROM album_photos p WHERE p.album_id = a.id ORDER BY p.is_cover DESC, p.sort_order, p.id LIMIT 1) AS cover
       FROM albums a ORDER BY a.taken_on DESC, a.id DESC`,
  );
  return rows;
}

export type AdminPhoto = { id: number; media_id: string; thumb_id: string | null; width: number; height: number; caption_tr: string; caption_en: string; is_cover: boolean; sort_order: number };

export async function listPhotos(albumId: number) {
  const { rows } = await query<AdminPhoto>(
    "SELECT id, media_id, thumb_id, width, height, caption_tr, caption_en, is_cover, sort_order FROM album_photos WHERE album_id = $1 ORDER BY sort_order, id",
    [albumId],
  );
  return rows;
}

export async function addPhoto(albumId: number, p: { media_id: string; thumb_id: string | null; width: number; height: number }) {
  await query(
    `INSERT INTO album_photos (album_id, media_id, thumb_id, width, height, sort_order)
     VALUES ($1, $2, $3, $4, $5, (SELECT COALESCE(max(sort_order), 0) + 10 FROM album_photos WHERE album_id = $1))`,
    [albumId, p.media_id, p.thumb_id, p.width, p.height],
  );
}

export async function updatePhotos(albumId: number, photos: { id: number; caption_tr: string; caption_en: string; sort_order: number }[], coverId: number | null) {
  for (const p of photos)
    await query("UPDATE album_photos SET caption_tr = $1, caption_en = $2, sort_order = $3, is_cover = ($4::int IS NOT NULL AND id = $4) WHERE id = $5 AND album_id = $6", [
      p.caption_tr,
      p.caption_en,
      p.sort_order,
      coverId,
      p.id,
      albumId,
    ]);
}

/** Deletes a photo and returns its media ids. */
export async function removePhoto(albumId: number, photoId: number) {
  const { rows } = await query<{ media_id: string; thumb_id: string | null }>(
    "DELETE FROM album_photos WHERE id = $1 AND album_id = $2 RETURNING media_id, thumb_id",
    [photoId, albumId],
  );
  return rows.flatMap((r) => [r.media_id, r.thumb_id]).filter((v): v is string => !!v);
}

export async function listEventOptions() {
  const { rows } = await query<{ id: number; title: string; starts_at: Date }>("SELECT id, title_tr AS title, starts_at FROM events ORDER BY starts_at DESC LIMIT 200");
  return rows;
}

export async function getAlbumSlugs() {
  await connection();
  const { rows } = await query<{ slug: string; updated_at: Date }>(
    "SELECT slug, updated_at FROM albums a WHERE is_active AND EXISTS (SELECT 1 FROM album_photos p WHERE p.album_id = a.id) ORDER BY taken_on DESC",
  );
  return rows;
}
