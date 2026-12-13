import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { locales } from "@/i18n/config";
import { getDriverSlugs } from "@/lib/drivers";
import { getEventSlugs } from "@/lib/events";
import { MOTO_ENABLED } from "@/lib/features";
import { getAlbumSlugs } from "@/lib/gallery";
import { getPostSlugs } from "@/lib/posts";
import { getSeries } from "@/lib/series";
import { site } from "@/lib/site";

const STATIC_PAGES = ["", "/calendar", "/results", "/team", ...(MOTO_ENABLED ? ["/riders"] : []), "/athletes", "/f1", "/f1/weekend", "/f1/drivers", "/f1/circuits", "/f1/videos", "/f1/play", "/f1/paper", "/series", "/turkiye", "/partners", "/gallery", "/academy", "/news", "/contact", "/privacy", "/cookies"];

/** /sitemap.xml: every page in both languages, with hreflang alternates. Built per request (content comes from the DB). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const base = site.url.replace(/\/$/, "");

  type Row = { slug: string; updated_at: Date };
  let events: Row[] = [], drivers: Row[] = [], posts: Row[] = [], albums: Row[] = [];
  let comingSeries: string[] = [];
  try {
    const [e, d, p, a, s] = await Promise.all([getEventSlugs(), getDriverSlugs(), getPostSlugs(), getAlbumSlugs(), getSeries()]);
    [events, drivers, posts, albums] = [e, d, p, a];
    comingSeries = s.filter((x) => !x.live).map((x) => x.slug);
  } catch (err) {
    console.error("[sitemap] could not load content", err);
  }

  const entry = (path: string, lastModified?: Date): MetadataRoute.Sitemap =>
    locales.map((l) => ({
      url: `${base}/${l}${path}`,
      ...(lastModified ? { lastModified } : {}),
      alternates: { languages: Object.fromEntries(locales.map((x) => [x, `${base}/${x}${path}`])) },
    }));

  return [
    ...STATIC_PAGES.flatMap((p) => entry(p)),
    ...comingSeries.flatMap((slug) => entry(`/series/${slug}`)),
    ...events.flatMap((p) => entry(`/calendar/${p.slug}`, new Date(p.updated_at))),
    ...drivers.flatMap((p) => entry(`/team/${p.slug}`, new Date(p.updated_at))),
    ...posts.flatMap((p) => entry(`/news/${p.slug}`, new Date(p.updated_at))),
    ...albums.flatMap((p) => entry(`/gallery/${p.slug}`, new Date(p.updated_at))),
  ];
}
