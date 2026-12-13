import "server-only";
import { crud } from "./crud";
import { query, withTransaction, type TxQuery } from "./db";
import type { DraftEvent } from "./post-drafts";
import type { PostCategory, PostRow } from "./posts";
import { TIME_ZONE } from "./time";

/**
 * Newsroom workflow. A post is a draft, waiting for review, or published (is_active mirrors
 * "published" so the public queries stay as they are). Editors write and send for review;
 * admins approve, publish, unpublish and may publish directly. Every save keeps the previous
 * version, and every step is logged with an optional note.
 */
export const POST_STATUSES = ["draft", "review", "published"] as const;
export type PostStatus = (typeof POST_STATUSES)[number];

export type EditorialPost = PostRow & {
  status: PostStatus;
  created_by: string;
  updated_by: string;
  submitted_at: Date | null;
  approved_by: string;
  created_at: Date;
};

export type PostContent = {
  slug: string;
  category: PostCategory;
  published_at: Date;
  image_id: string | null;
  is_featured: boolean;
  video_url: string;
  title_tr: string;
  title_en: string;
  excerpt_tr: string;
  excerpt_en: string;
  body_tr: string;
  body_en: string;
};

const CONTENT = ["slug", "category", "published_at", "image_id", "is_featured", "video_url", "title_tr", "title_en", "excerpt_tr", "excerpt_en", "body_tr", "body_en"] as const;

type Q = TxQuery;
const direct: Q = (text, params) => query(text, params);

export async function getEditorialPost(id: number, q: Q = direct) {
  if (!Number.isInteger(id)) return null;
  const { rows } = await q("SELECT * FROM posts WHERE id = $1", [id]);
  return (rows[0] as EditorialPost | undefined) ?? null;
}

/** Creates a post; returns its id. */
export async function createPost(c: PostContent, status: PostStatus, author: string, q: Q) {
  const { rows } = await q(
    `INSERT INTO posts (${CONTENT.join(", ")}, status, is_active, created_by, updated_by, submitted_at, approved_by)
     VALUES (${CONTENT.map((_, i) => `$${i + 1}`).join(", ")}, $13, $14, $15, $15, $16, $17) RETURNING id`,
    [...CONTENT.map((k) => c[k]), status, status === "published", author, status === "review" ? new Date() : null, status === "published" ? author : ""],
  );
  return rows[0].id as number;
}

/** Saves the content and the new status, keeping the previous version as a revision. */
export async function updatePost(prev: EditorialPost, c: PostContent, status: PostStatus, author: string, q: Q) {
  await q("INSERT INTO post_revisions (post_id, author, data) VALUES ($1, $2, $3)", [prev.id, prev.updated_by || prev.created_by || "?", revisionData(prev)]);
  // Keep the last 30 versions of each post.
  await q(
    `DELETE FROM post_revisions WHERE post_id = $1 AND id NOT IN (SELECT id FROM post_revisions WHERE post_id = $1 ORDER BY created_at DESC, id DESC LIMIT 30)`,
    [prev.id],
  );
  await q(
    `UPDATE posts SET ${CONTENT.map((k, i) => `${k} = $${i + 1}`).join(", ")},
            status = $13, is_active = $14, updated_by = $15, updated_at = now(),
            submitted_at = CASE WHEN $13 = 'review' AND status <> 'review' THEN now() WHEN $13 = 'draft' THEN NULL ELSE submitted_at END,
            approved_by = CASE WHEN $13 = 'published' AND status <> 'published' THEN $15 WHEN $13 <> 'published' THEN '' ELSE approved_by END
      WHERE id = $16`,
    [...CONTENT.map((k) => c[k]), status, status === "published", author, prev.id],
  );
}

/** Changes only the status (approve, reject, unpublish …). */
export async function setPostStatus(id: number, status: PostStatus, author: string, q: Q) {
  await q(
    `UPDATE posts SET status = $1, is_active = $2, updated_by = $3, updated_at = now(),
            submitted_at = CASE WHEN $1 = 'review' THEN now() WHEN $1 = 'draft' THEN NULL ELSE submitted_at END,
            approved_by = CASE WHEN $1 = 'published' THEN $3 ELSE '' END
      WHERE id = $4`,
    [status, status === "published", author, id],
  );
}

const revisionData = (p: EditorialPost) => Object.fromEntries([...CONTENT, "status"].map((k) => [k, p[k as keyof EditorialPost]]));

/* ---------- Notes and history ---------- */

export const NOTE_KINDS = ["note", "created", "submitted", "approved", "rejected", "published", "unpublished", "restored"] as const;
export type NoteKind = (typeof NOTE_KINDS)[number];
export type PostNote = { id: number; author: string; kind: NoteKind; body: string; created_at: Date };

export async function addNote(postId: number, author: string, kind: NoteKind, body = "", q: Q = direct) {
  await q("INSERT INTO post_notes (post_id, author, kind, body) VALUES ($1, $2, $3, $4)", [postId, author, kind, body.slice(0, 2000)]);
}

export async function listNotes(postId: number) {
  const { rows } = await query<PostNote>("SELECT id, author, kind, body, created_at FROM post_notes WHERE post_id = $1 ORDER BY created_at DESC, id DESC LIMIT 100", [postId]);
  return rows;
}

export type RevisionSummary = { id: number; author: string; created_at: Date; title: string; status: PostStatus; words: number };

export async function listRevisions(postId: number) {
  const { rows } = await query<RevisionSummary>(
    `SELECT id, author, created_at, data->>'title_tr' AS title, data->>'status' AS status,
            coalesce(array_length(regexp_split_to_array(trim(data->>'body_tr'), '\\s+'), 1), 0) AS words
       FROM post_revisions WHERE post_id = $1 ORDER BY created_at DESC, id DESC`,
    [postId],
  );
  return rows;
}

export async function getRevision(postId: number, revisionId: number) {
  const { rows } = await query<{ data: Record<string, unknown>; created_at: Date; author: string }>(
    "SELECT data, created_at, author FROM post_revisions WHERE id = $1 AND post_id = $2",
    [revisionId, postId],
  );
  return rows[0] ?? null;
}

/** Content of a revision, in the shape the editor saves (missing keys fall back to the current post). */
export function revisionContent(data: Record<string, unknown>, current: EditorialPost): PostContent {
  const pick = <K extends keyof PostContent>(k: K) => (k in data && data[k] !== undefined ? data[k] : current[k]) as PostContent[K];
  return {
    slug: pick("slug"),
    category: pick("category"),
    published_at: new Date(pick("published_at") as unknown as string),
    image_id: pick("image_id"),
    is_featured: pick("is_featured"),
    video_url: pick("video_url"),
    title_tr: pick("title_tr"),
    title_en: pick("title_en"),
    excerpt_tr: pick("excerpt_tr"),
    excerpt_en: pick("excerpt_en"),
    body_tr: pick("body_tr"),
    body_en: pick("body_en"),
  };
}

export { withTransaction };

/* ---------- Lists ---------- */

export type NewsFilter = "all" | "draft" | "review" | "scheduled" | "published";

export type NewsListRow = {
  id: number;
  slug: string;
  category: PostCategory;
  status: PostStatus;
  published_at: Date;
  updated_at: Date;
  image_id: string | null;
  is_featured: boolean;
  title_tr: string;
  title_en: string;
  created_by: string;
  updated_by: string;
  notes: number;
  views30: number;
};

const FILTER_SQL: Record<NewsFilter, string> = {
  all: "TRUE",
  draft: "p.status = 'draft'",
  review: "p.status = 'review'",
  scheduled: "p.status = 'published' AND p.published_at > now()",
  published: "p.status = 'published' AND p.published_at <= now()",
};

export async function listNews(opts: { filter: NewsFilter; q?: string; category?: string; author?: string }) {
  const params: unknown[] = [];
  const where = [FILTER_SQL[opts.filter]];
  if (opts.q) {
    params.push(`%${opts.q.replace(/[\\%_]/g, (m) => `\\${m}`)}%`);
    where.push(`(p.title_tr ILIKE $${params.length} OR p.title_en ILIKE $${params.length} OR p.slug ILIKE $${params.length})`);
  }
  if (opts.category) {
    params.push(opts.category);
    where.push(`p.category = $${params.length}`);
  }
  if (opts.author) {
    params.push(opts.author);
    where.push(`(p.created_by = $${params.length} OR p.updated_by = $${params.length})`);
  }
  const { rows } = await query<NewsListRow>(
    `SELECT p.id, p.slug, p.category, p.status, p.published_at, p.updated_at, p.image_id, p.is_featured, p.title_tr, p.title_en,
            p.created_by, p.updated_by,
            (SELECT count(*)::int FROM post_notes n WHERE n.post_id = p.id AND n.kind = 'note') AS notes,
            (SELECT coalesce(sum(s.views), 0)::int FROM stats_pages s
              WHERE s.path IN ('/tr/news/' || p.slug, '/en/news/' || p.slug)
                AND s.day > (now() AT TIME ZONE '${TIME_ZONE}')::date - 30) AS views30
       FROM posts p WHERE ${where.join(" AND ")}
      ORDER BY CASE p.status WHEN 'review' THEN 0 WHEN 'draft' THEN 1 ELSE 2 END, p.published_at DESC, p.id DESC
      LIMIT 300`,
    params,
  );
  return rows;
}

export async function newsCounts(): Promise<Record<NewsFilter, number>> {
  const { rows } = await query<Record<NewsFilter, number>>(
    `SELECT count(*)::int AS all,
            count(*) FILTER (WHERE ${FILTER_SQL.draft.replace(/p\./g, "")})::int AS draft,
            count(*) FILTER (WHERE ${FILTER_SQL.review.replace(/p\./g, "")})::int AS review,
            count(*) FILTER (WHERE ${FILTER_SQL.scheduled.replace(/p\./g, "")})::int AS scheduled,
            count(*) FILTER (WHERE ${FILTER_SQL.published.replace(/p\./g, "")})::int AS published
       FROM posts`,
  );
  return rows[0];
}

/** Another post with the same Turkish or English title (case-insensitive), for the checks. */
export async function duplicateTitle(title_tr: string, title_en: string, exceptId: number | null) {
  const { rows } = await query<{ title_tr: string }>(
    `SELECT title_tr FROM posts WHERE id <> $3 AND ((lower(title_tr) = lower($1) AND $1 <> '') OR (lower(title_en) = lower($2) AND $2 <> '')) LIMIT 1`,
    [title_tr.trim(), title_en.trim(), exceptId ?? 0],
  );
  return rows[0]?.title_tr ?? null;
}

export async function slugTaken(slug: string, exceptId: number | null) {
  const { rows } = await query("SELECT 1 FROM posts WHERE slug = $1 AND id <> $2", [slug, exceptId ?? 0]);
  return rows.length > 0;
}

/** A free slug based on `base` ("haber", "haber-2", …). */
export async function freeSlug(base: string, exceptId: number | null = null) {
  const root = (base || "haber").slice(0, 70).replace(/-+$/, "");
  for (let i = 1; i < 50; i++) {
    const s = i === 1 ? root : `${root}-${i}`;
    if (!(await slugTaken(s, exceptId))) return s;
  }
  return `${root}-${Date.now() % 100000}`;
}

/** Posts waiting for review, for the dashboard. */
export async function reviewQueue(limit = 6) {
  const { rows } = await query<{ id: number; title_tr: string; created_by: string; updated_by: string; submitted_at: Date | null }>(
    `SELECT id, title_tr, created_by, updated_by, submitted_at FROM posts WHERE status = 'review' ORDER BY submitted_at NULLS LAST LIMIT $1`,
    [limit],
  );
  return rows;
}

export async function draftsBy(author: string, limit = 6) {
  const { rows } = await query<{ id: number; title_tr: string; updated_at: Date; status: PostStatus }>(
    `SELECT id, title_tr, updated_at, status FROM posts WHERE status <> 'published' AND (created_by = $1 OR updated_by = $1) ORDER BY updated_at DESC LIMIT $2`,
    [author, limit],
  );
  return rows;
}

/* ---------- Templates ---------- */

export type TemplateRow = {
  id: number;
  name: string;
  description: string;
  category: PostCategory;
  title_tr: string;
  title_en: string;
  excerpt_tr: string;
  excerpt_en: string;
  body_tr: string;
  body_en: string;
  sort_order: number;
  updated_by: string;
  updated_at: Date;
};
export type TemplateInput = Omit<TemplateRow, "id" | "updated_at">;

export const templates = crud<TemplateRow & { is_active?: boolean }, TemplateInput>({
  table: "post_templates",
  columns: ["name", "description", "category", "title_tr", "title_en", "excerpt_tr", "excerpt_en", "body_tr", "body_en", "sort_order", "updated_by"],
  orderBy: "sort_order, name",
});

/* ---------- Drafts from the calendar ---------- */

export type DraftableEvent = { id: number; title: string; starts_at: Date; venue: string; results: number; past: boolean };

/** Recent events (for a report) and the next few (for a preview). */
export async function draftableEvents() {
  const { rows } = await query<DraftableEvent>(
    `(SELECT e.id, e.title_tr AS title, e.starts_at, e.venue, (SELECT count(*)::int FROM results r WHERE r.event_id = e.id) AS results, TRUE AS past
        FROM events e WHERE e.is_active AND e.starts_at <= now() ORDER BY e.starts_at DESC LIMIT 6)
     UNION ALL
     (SELECT e.id, e.title_tr, e.starts_at, e.venue, 0, FALSE FROM events e WHERE e.is_active AND e.starts_at > now() ORDER BY e.starts_at LIMIT 4)`,
  );
  return rows;
}

export async function loadDraftEvent(id: number): Promise<DraftEvent | null> {
  if (!Number.isInteger(id)) return null;
  const { rows } = await query<Omit<DraftEvent, "sessions" | "results"> & { id: number }>(
    `SELECT id, slug, kind, title_tr, title_en, starts_at, venue, city, track_length_m, track_turns, laps,
            broadcast_tr, broadcast_en, stream_url, reg_open, reg_price::float AS reg_price FROM events WHERE id = $1`,
    [id],
  );
  const e = rows[0];
  if (!e) return null;
  const [sessions, results] = await Promise.all([
    query<DraftEvent["sessions"][number]>("SELECT kind, label_tr, label_en, starts_at FROM event_sessions WHERE event_id = $1 ORDER BY starts_at, sort_order", [id]),
    query<DraftEvent["results"][number]>(
      `SELECT coalesce(nullif(r.driver_name, ''), d.first_name || ' ' || d.last_name) AS name, r.team_name AS team, r.class, r.position, r.status, r.time_text,
              (r.driver_id IS NOT NULL) AS team_member
         FROM results r LEFT JOIN drivers d ON d.id = r.driver_id WHERE r.event_id = $1
        ORDER BY r.class, r.position NULLS LAST, r.sort_order`,
      [id],
    ),
  ]);
  return { ...e, sessions: sessions.rows, results: results.rows };
}
