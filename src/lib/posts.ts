import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import type { Locale } from "@/i18n/config";
import { crud } from "./crud";
import { query } from "./db";

export const POSTS_TAG = "posts";

export const POST_CATEGORIES = ["race", "team", "academy", "general"] as const;
export type PostCategory = (typeof POST_CATEGORIES)[number];
export const isPostCategory = (v: unknown): v is PostCategory =>
  typeof v === "string" && (POST_CATEGORIES as readonly string[]).includes(v);

export type PublicPost = {
  slug: string;
  category: PostCategory;
  published_at: Date;
  image_id: string | null;
  is_featured: boolean;
  video_url: string;
  title: string;
  excerpt: string;
  body: string;
};

export type PostRow = {
  id: number;
  slug: string;
  category: PostCategory;
  published_at: Date;
  image_id: string | null;
  is_active: boolean;
  is_featured: boolean;
  video_url: string;
  title_tr: string;
  title_en: string;
  excerpt_tr: string;
  excerpt_en: string;
  body_tr: string;
  body_en: string;
  updated_at: Date;
};

export type PostInput = Omit<PostRow, "id" | "updated_at">;

/* ---------- Public site ---------- */

async function cachedPosts(locale: Locale): Promise<PublicPost[]> {
  "use cache";
  cacheTag(POSTS_TAG);
  cacheLife("days");
  const { rows } = await query<PublicPost>(
    `SELECT slug, category, published_at, image_id, is_featured, video_url,
            title_${locale} AS title, excerpt_${locale} AS excerpt, body_${locale} AS body
       FROM posts WHERE is_active ORDER BY published_at DESC, id DESC`,
  );
  return rows;
}

/** Published posts, newest first. Posts dated in the future appear once their time comes. */
export async function getPosts(locale: Locale, opts: { category?: PostCategory; limit?: number } = {}) {
  await connection();
  const now = Date.now();
  let posts = (await cachedPosts(locale)).filter((p) => new Date(p.published_at).getTime() <= now);
  if (opts.category) posts = posts.filter((p) => p.category === opts.category);
  return opts.limit ? posts.slice(0, opts.limit) : posts;
}

export async function getPost(locale: Locale, slug: string) {
  const posts = await getPosts(locale);
  return posts.find((p) => p.slug === slug) ?? null;
}

export async function getPostSlugs() {
  await connection();
  const { rows } = await query<{ slug: string; updated_at: Date }>(
    "SELECT slug, updated_at FROM posts WHERE is_active AND published_at <= now() ORDER BY published_at DESC",
  );
  return rows;
}

/* ---------- Admin ---------- */

export const posts = crud<PostRow, PostInput>({
  table: "posts",
  columns: [
    "slug", "category", "published_at", "image_id", "is_active", "is_featured", "video_url",
    "title_tr", "title_en", "excerpt_tr", "excerpt_en", "body_tr", "body_en",
  ],
  orderBy: "published_at DESC, id DESC",
  mediaColumns: ["image_id"],
});
