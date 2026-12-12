import "server-only";
import { query } from "./db";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export type Subscriber = { id: number; email: string; locale: "tr" | "en"; token: string; created_at: Date };

/** Adds an address; signing up twice is not an error (and never reveals whether it was already there). */
export async function subscribe(email: string, locale: "tr" | "en") {
  await query(
    `INSERT INTO newsletter_subscribers (email, locale) VALUES ($1, $2)
     ON CONFLICT (email) DO UPDATE SET locale = EXCLUDED.locale`,
    [email.toLowerCase(), locale],
  );
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Removes the subscriber with this unsubscribe token. Returns false if no such token. */
export async function unsubscribe(token: string) {
  if (!UUID_RE.test(token)) return false;
  const { rowCount } = await query("DELETE FROM newsletter_subscribers WHERE token = $1", [token]);
  return (rowCount ?? 0) > 0;
}

export async function isSubscribedToken(token: string) {
  if (!UUID_RE.test(token)) return false;
  const { rowCount } = await query("SELECT 1 FROM newsletter_subscribers WHERE token = $1", [token]);
  return (rowCount ?? 0) > 0;
}

export async function listSubscribers() {
  const { rows } = await query<Subscriber>(
    "SELECT id, email, locale, token, created_at FROM newsletter_subscribers ORDER BY created_at DESC, id DESC",
  );
  return rows;
}

export async function deleteSubscriber(id: number) {
  await query("DELETE FROM newsletter_subscribers WHERE id = $1", [id]);
}

export async function countSubscribers() {
  const { rows } = await query<{ n: number }>("SELECT count(*)::int AS n FROM newsletter_subscribers");
  return rows[0].n;
}
