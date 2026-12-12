import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { locales } from "@/i18n/config";
import { getProjectSlugs } from "@/lib/projects";
import { site } from "@/lib/site";

const STATIC_PAGES = ["", "/services", "/projects", "/about", "/contact", "/privacy", "/cookies"];

/** /sitemap.xml: every page in both languages, with hreflang alternates. Built per request (projects come from the DB). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const base = site.url.replace(/\/$/, "");

  let projects: { slug: string; updated_at: Date }[] = [];
  try {
    projects = await getProjectSlugs();
  } catch (err) {
    console.error("[sitemap] could not load projects", err);
  }

  const entry = (path: string, lastModified?: Date): MetadataRoute.Sitemap =>
    locales.map((l) => ({
      url: `${base}/${l}${path}`,
      ...(lastModified ? { lastModified } : {}),
      alternates: { languages: Object.fromEntries(locales.map((x) => [x, `${base}/${x}${path}`])) },
    }));

  return [
    ...STATIC_PAGES.flatMap((p) => entry(p)),
    ...projects.flatMap((p) => entry(`/projects/${p.slug}`, new Date(p.updated_at))),
  ];
}
