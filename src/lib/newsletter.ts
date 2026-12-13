import "server-only";
import { query } from "./db";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** How long a confirmation link works; unconfirmed sign-ups are deleted after this. */
export const CONFIRM_DAYS = 7;
/** A new confirmation e-mail for the same address is sent at most this often (no mail bombing). */
const RESEND_MINUTES = 10;

export type Subscriber = {
  id: number;
  email: string;
  locale: "tr" | "en";
  token: string;
  created_at: Date;
  confirmed_at: Date | null;
  confirm_sent_at: Date | null;
};

/** Drops sign-ups whose confirmation link has expired. */
async function pruneUnconfirmed() {
  await query(
    `DELETE FROM newsletter_subscribers
      WHERE confirmed_at IS NULL AND coalesce(confirm_sent_at, created_at) < now() - make_interval(days => $1)`,
    [CONFIRM_DAYS],
  );
}

/**
 * Records a sign-up as unconfirmed. Returns the confirmation e-mail to send, or null when none
 * should go out (already confirmed, or one was sent a few minutes ago). The caller answers the
 * visitor the same way in every case, so the form never reveals whether an address is on the list.
 */
export async function subscribe(email: string, locale: "tr" | "en"): Promise<{ email: string; locale: "tr" | "en"; confirmToken: string } | null> {
  await pruneUnconfirmed();
  const { rows } = await query<{ email: string; locale: "tr" | "en"; confirm_token: string }>(
    `INSERT INTO newsletter_subscribers (email, locale, confirm_sent_at) VALUES ($1, $2, now())
     ON CONFLICT (email) DO UPDATE
       SET locale = EXCLUDED.locale, confirm_sent_at = now()
       WHERE newsletter_subscribers.confirmed_at IS NULL
         AND (newsletter_subscribers.confirm_sent_at IS NULL
              OR newsletter_subscribers.confirm_sent_at < now() - make_interval(mins => $3))
     RETURNING email, locale, confirm_token`,
    [email.toLowerCase(), locale, RESEND_MINUTES],
  );
  const r = rows[0];
  return r ? { email: r.email, locale: r.locale, confirmToken: r.confirm_token } : null;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ConfirmResult = "confirmed" | "already" | "invalid";

/** Confirms the sign-up with this token (from the confirmation e-mail). */
export async function confirmSubscription(token: string): Promise<ConfirmResult> {
  if (!UUID_RE.test(token)) return "invalid";
  const { rows } = await query<{ was: Date | null }>(
    `UPDATE newsletter_subscribers n SET confirmed_at = coalesce(n.confirmed_at, now())
       FROM (SELECT id, confirmed_at AS was FROM newsletter_subscribers WHERE confirm_token = $1) old
      WHERE n.id = old.id
        AND (old.was IS NOT NULL OR coalesce(n.confirm_sent_at, n.created_at) > now() - make_interval(days => $2))
      RETURNING old.was`,
    [token, CONFIRM_DAYS],
  );
  if (!rows[0]) return "invalid";
  return rows[0].was ? "already" : "confirmed";
}

/** Removes the subscriber with this unsubscribe token. Returns their address, or null if no such token. */
export async function unsubscribe(token: string): Promise<string | null> {
  if (!UUID_RE.test(token)) return null;
  const { rows } = await query<{ email: string }>("DELETE FROM newsletter_subscribers WHERE token = $1 RETURNING email", [token]);
  return rows[0]?.email ?? null;
}

export async function isSubscribedToken(token: string) {
  if (!UUID_RE.test(token)) return false;
  const { rowCount } = await query("SELECT 1 FROM newsletter_subscribers WHERE token = $1", [token]);
  return (rowCount ?? 0) > 0;
}

/** All sign-ups, confirmed first. Only confirmed ones may be sent newsletters. */
export async function listSubscribers() {
  await pruneUnconfirmed();
  const { rows } = await query<Subscriber>(
    `SELECT id, email, locale, token, created_at, confirmed_at, confirm_sent_at FROM newsletter_subscribers
      ORDER BY confirmed_at IS NULL, coalesce(confirmed_at, created_at) DESC, id DESC`,
  );
  return rows;
}

export async function listConfirmedSubscribers() {
  return (await listSubscribers()).filter((s) => s.confirmed_at);
}

export async function deleteSubscriber(id: number) {
  await query("DELETE FROM newsletter_subscribers WHERE id = $1", [id]);
}

export async function countSubscribers() {
  const { rows } = await query<{ n: number }>("SELECT count(*)::int AS n FROM newsletter_subscribers WHERE confirmed_at IS NOT NULL");
  return rows[0].n;
}
