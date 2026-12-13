import "server-only";
import { getAdmin, type Admin } from "./auth";
import { query } from "./db";

/** One line in the panel's activity log (db/migrations/022_admin_tools.sql). Never throws: logging must not block the change. */
export async function logActivity(admin: Pick<Admin, "id" | "username">, action: string, target = "", detail = "") {
  try {
    await query("INSERT INTO admin_activity (admin_id, username, action, target, detail) VALUES ($1, $2, $3, $4, $5)", [
      admin.id,
      admin.username,
      action.slice(0, 120),
      target.slice(0, 300),
      detail.slice(0, 1000),
    ]);
  } catch (err) {
    console.error("[activity] could not log", err);
  }
}

/** Logs as whoever is signed in to the panel (nothing when called outside the panel). */
export async function logFromSession(action: string, target = "", detail = "") {
  try {
    const me = await getAdmin();
    if (me) await logActivity(me, action, target, detail);
  } catch {
    // Outside a request (jobs, scripts): there is no one to log as.
  }
}

export type ActivityRow = { id: number; username: string; action: string; target: string; detail: string; created_at: Date };

/** Escapes LIKE wildcards so a search for "50%" finds that text. */
export const likePattern = (q: string) => `%${q.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;

export async function listActivity(opts: { user?: string; q?: string; limit?: number } = {}) {
  const where: string[] = [];
  const params: unknown[] = [];
  if (opts.user) {
    params.push(opts.user);
    where.push(`username = $${params.length}`);
  }
  if (opts.q) {
    params.push(likePattern(opts.q));
    where.push(`(action ILIKE $${params.length} OR target ILIKE $${params.length} OR detail ILIKE $${params.length})`);
  }
  params.push(Math.min(opts.limit ?? 200, 500));
  const { rows } = await query<ActivityRow>(
    `SELECT id, username, action, target, detail, created_at FROM admin_activity
      ${where.length ? `WHERE ${where.join(" AND ")}` : ""}
      ORDER BY created_at DESC, id DESC LIMIT $${params.length}`,
    params,
  );
  return rows;
}

export async function activityUsers() {
  const { rows } = await query<{ username: string }>("SELECT DISTINCT username FROM admin_activity ORDER BY username");
  return rows.map((r) => r.username);
}
