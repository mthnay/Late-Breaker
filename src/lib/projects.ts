import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import type { Locale } from "@/i18n/config";
import { query } from "./db";

export const PROJECTS_TAG = "projects";

export type PublicProject = {
  slug: string;
  client: string;
  year: number | null;
  url: string;
  tags: string[];
  image_id: string | null;
  title: string;
  summary: string;
  body: string;
};

export type ProjectRow = {
  id: number;
  slug: string;
  client: string;
  year: number | null;
  url: string;
  tags: string[];
  image_id: string | null;
  is_active: boolean;
  is_featured: boolean;
  sort_order: number;
  title_tr: string;
  title_en: string;
  summary_tr: string;
  summary_en: string;
  body_tr: string;
  body_en: string;
  updated_at: Date;
};

export type ProjectInput = Omit<ProjectRow, "id" | "updated_at">;

const publicColumns = (locale: Locale) =>
  `slug, client, year, url, tags, image_id,
   title_${locale} AS title, summary_${locale} AS summary, body_${locale} AS body`;

/* ---------- Public site (request-time, then cached; invalidated by the admin panel) ---------- */

async function cachedProjects(locale: Locale, featuredOnly: boolean): Promise<PublicProject[]> {
  "use cache";
  cacheTag(PROJECTS_TAG);
  cacheLife("days");
  const { rows } = await query<PublicProject>(
    `SELECT ${publicColumns(locale)} FROM projects
      WHERE is_active ${featuredOnly ? "AND is_featured" : ""}
      ORDER BY sort_order, id`,
  );
  return rows;
}

async function cachedProject(locale: Locale, slug: string): Promise<PublicProject | null> {
  "use cache";
  cacheTag(PROJECTS_TAG);
  cacheLife("days");
  const { rows } = await query<PublicProject>(
    `SELECT ${publicColumns(locale)} FROM projects WHERE is_active AND slug = $1`,
    [slug],
  );
  return rows[0] ?? null;
}

export async function getProjects(locale: Locale, { featuredOnly = false } = {}) {
  await connection();
  return cachedProjects(locale, featuredOnly);
}

export async function getProject(locale: Locale, slug: string) {
  await connection();
  if (!/^[a-z0-9-]{1,60}$/.test(slug)) return null;
  return cachedProject(locale, slug);
}

/** Slugs + dates for the sitemap. */
export async function getProjectSlugs() {
  await connection();
  const { rows } = await query<{ slug: string; updated_at: Date }>(
    "SELECT slug, updated_at FROM projects WHERE is_active ORDER BY sort_order, id",
  );
  return rows;
}

/* ---------- Admin ---------- */

export async function listProjects() {
  const { rows } = await query<ProjectRow>("SELECT * FROM projects ORDER BY sort_order, id");
  return rows;
}

export async function getProjectById(id: number) {
  const { rows } = await query<ProjectRow>("SELECT * FROM projects WHERE id = $1", [id]);
  return rows[0] ?? null;
}

const COLUMNS = [
  "slug", "client", "year", "url", "tags", "image_id", "is_active", "is_featured", "sort_order",
  "title_tr", "title_en", "summary_tr", "summary_en", "body_tr", "body_en",
] as const;

export async function createProject(input: ProjectInput) {
  const { rows } = await query<{ id: number }>(
    `INSERT INTO projects (${COLUMNS.join(", ")})
     VALUES (${COLUMNS.map((_, i) => `$${i + 1}`).join(", ")}) RETURNING id`,
    COLUMNS.map((c) => input[c]),
  );
  return rows[0].id;
}

export async function updateProject(id: number, input: ProjectInput) {
  const set = COLUMNS.map((c, i) => `${c} = $${i + 1}`).join(", ");
  await query(`UPDATE projects SET ${set}, updated_at = now() WHERE id = $${COLUMNS.length + 1}`, [
    ...COLUMNS.map((c) => input[c]),
    id,
  ]);
}

export async function setProjectActive(id: number, active: boolean) {
  await query("UPDATE projects SET is_active = $1, updated_at = now() WHERE id = $2", [active, id]);
}

/** Deletes the project and returns its image id so the caller can remove the image too. */
export async function deleteProject(id: number) {
  const { rows } = await query<{ image_id: string | null }>(
    "DELETE FROM projects WHERE id = $1 RETURNING image_id",
    [id],
  );
  return rows[0]?.image_id ?? null;
}
