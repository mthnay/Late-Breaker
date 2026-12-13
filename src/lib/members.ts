import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { Locale } from "@/i18n/config";
import { hashPassword, secret, verifyPassword } from "./passwords";
import { hashRecoveryCode, openSecret, verifyTotp } from "./totp";
import { query, withTransaction, type TxQuery } from "./db";
import { memberPasswordProblem, type PasswordProblem } from "./member-rules";

/*
 * Site members: visitors with an account (separate from the admin panel's users and cookie).
 * Email + password; the address is proven by a link in an e-mail. Marketing permissions are
 * separate, optional and logged (member_consents). See db/migrations/021_members.sql.
 */

export const MEMBER_COOKIE = "lb_member";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
/** Admins are signed in for a working day at most: the panel holds personal data. */
const ADMIN_SESSION_TTL_SECONDS = 60 * 60 * 12;
const TICKET_TTL_SECONDS = 5 * 60; // between the password step and the code step

export type MemberRole = "user" | "admin";

export const MARKETING = ["newsletter", "race_alerts", "partners"] as const;
export type MarketingKind = (typeof MARKETING)[number];
export type Marketing = Record<MarketingKind, boolean>;
const COLUMN: Record<MarketingKind, string> = { newsletter: "mkt_newsletter", race_alerts: "mkt_race_alerts", partners: "mkt_partners" };

export type Member = {
  id: number;
  email: string;
  displayName: string;
  favoriteTeam: string;
  favoriteDriver: string;
  locale: Locale;
  verified: boolean;
  pendingEmail: string | null;
  marketing: Marketing;
  createdAt: Date;
  role: MemberRole;
  /** Two-step sign-in (authenticator app) is on. */
  twoFactor: boolean;
};

type MemberRow = {
  id: number;
  email: string;
  password_hash: string;
  display_name: string;
  favorite_team: string;
  favorite_driver: string;
  locale: Locale;
  email_verified_at: Date | null;
  pending_email: string | null;
  session_version: number;
  mkt_newsletter: boolean;
  mkt_race_alerts: boolean;
  mkt_partners: boolean;
  created_at: Date;
  role: MemberRole;
  totp_secret: string | null;
  totp_enabled_at: Date | null;
  totp_last_step: string;
};

const toMember = (r: MemberRow): Member => ({
  id: r.id,
  email: r.email,
  displayName: r.display_name,
  favoriteTeam: r.favorite_team,
  favoriteDriver: r.favorite_driver,
  locale: r.locale,
  verified: r.email_verified_at !== null,
  pendingEmail: r.pending_email,
  marketing: { newsletter: r.mkt_newsletter, race_alerts: r.mkt_race_alerts, partners: r.mkt_partners },
  createdAt: r.created_at,
  role: r.role,
  twoFactor: r.totp_enabled_at !== null,
});

export { EMAIL_RE, memberPasswordProblem, normEmail, safeNext, validEmail, type PasswordProblem } from "./member-rules";
/* ---------- Session cookie ---------- */

const sign = (kind: string, payload: string) => createHmac("sha256", secret()).update(`${kind}.${payload}`).digest("base64url");

function encodeToken(kind: string, data: { uid: number; sv: number }, ttl: number) {
  const payload = Buffer.from(JSON.stringify({ ...data, exp: Math.floor(Date.now() / 1000) + ttl })).toString("base64url");
  return `${payload}.${sign(kind, payload)}`;
}

function decodeToken(kind: string, token: string | undefined): { uid: number; sv: number } | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(kind, payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const d = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (typeof d.exp !== "number" || d.exp < Date.now() / 1000 || typeof d.uid !== "number" || typeof d.sv !== "number") return null;
    return { uid: d.uid, sv: d.sv };
  } catch {
    return null;
  }
}

const readCookie = (token: string | undefined) => decodeToken("member", token);

async function startSession(user: { id: number; session_version: number; role: MemberRole }) {
  const ttl = user.role === "admin" ? ADMIN_SESSION_TTL_SECONDS : SESSION_TTL_SECONDS;
  (await cookies()).set(MEMBER_COOKIE, encodeToken("member", { uid: user.id, sv: user.session_version }, ttl), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false",
    sameSite: "lax",
    path: "/",
    maxAge: ttl,
  });
}

/** Signs out every other browser of this member and keeps this one signed in. */
export async function rotateSession(memberId: number) {
  const { rows } = await query<MemberRow>("UPDATE members SET session_version = session_version + 1 WHERE id = $1 RETURNING *", [memberId]);
  if (rows[0]) await startSession(rows[0]);
}

export async function logoutMember() {
  (await cookies()).delete(MEMBER_COOKIE);
}

/* ---------- Data access ---------- */

async function memberRow(): Promise<MemberRow | null> {
  await connection(); // request-time only: never prerender anything behind the login
  const s = readCookie((await cookies()).get(MEMBER_COOKIE)?.value);
  if (!s) return null;
  const { rows } = await query<MemberRow>("SELECT * FROM members WHERE id = $1", [s.uid]);
  const r = rows[0];
  // The account must still exist; a password change or "sign out everywhere" ends older sessions.
  return r && r.session_version === s.sv ? r : null;
}

/** The signed-in member, or null. Request-time: call it behind a Suspense boundary. */
export async function getMember(): Promise<Member | null> {
  const r = await memberRow();
  return r ? toMember(r) : null;
}

/** For member pages and actions: the member, or a redirect to the sign-in page (and back afterwards). */
export async function requireMember(lang: Locale, back = `/${lang}/account`): Promise<Member> {
  const m = await getMember();
  if (!m) redirect(`/${lang}/account/login?next=${encodeURIComponent(back)}`);
  return m;
}

/* ---------- One-time e-mail links ---------- */

const TOKEN_TTL_HOURS = { verify: 72, reset: 1, email: 24 } as const;
type TokenPurpose = keyof typeof TOKEN_TTL_HOURS;
const hashToken = (raw: string) => createHash("sha256").update(raw).digest("hex");

/** A new link for this purpose (older unused ones stop working). Returns the raw token for the e-mail. */
async function issueToken(memberId: number, purpose: TokenPurpose, q: TxQuery | typeof query = query) {
  const raw = randomBytes(32).toString("base64url");
  await q("DELETE FROM member_tokens WHERE member_id = $1 AND purpose = $2", [memberId, purpose]);
  await q(
    `INSERT INTO member_tokens (member_id, purpose, token_hash, expires_at) VALUES ($1, $2, $3, now() + make_interval(hours => $4))`,
    [memberId, purpose, hashToken(raw), TOKEN_TTL_HOURS[purpose]],
  );
  return raw;
}

/** Uses up a link: the member it belongs to, or null if unknown, used or expired. */
async function consumeToken(raw: string, purpose: TokenPurpose, q: TxQuery | typeof query = query): Promise<number | null> {
  if (!/^[\w-]{20,100}$/.test(raw)) return null;
  const { rows } = await q(
    `UPDATE member_tokens SET used_at = now()
      WHERE token_hash = $1 AND purpose = $2 AND used_at IS NULL AND expires_at > now()
      RETURNING member_id`,
    [hashToken(raw), purpose],
  );
  return (rows[0]?.member_id as number | undefined) ?? null;
}

/* ---------- Sign up / sign in ---------- */

export type SignupInput = { email: string; password: string; displayName: string; locale: Locale; marketing: Marketing };

/** Creates the account and signs it in. Returns the verification token to e-mail, or "exists". */
export async function signUp(input: SignupInput): Promise<{ verifyToken: string } | "exists"> {
  const hash = await hashPassword(input.password);
  const result = await withTransaction(async (q) => {
    const { rows } = await q(
      `INSERT INTO members (email, password_hash, display_name, locale, mkt_newsletter, mkt_race_alerts, mkt_partners)
       VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (email) DO NOTHING RETURNING id, session_version`,
      [input.email, hash, input.displayName, input.locale, input.marketing.newsletter, input.marketing.race_alerts, input.marketing.partners],
    );
    const row = rows[0] as { id: number; session_version: number } | undefined;
    if (!row) return "exists" as const;
    // Proof of what was agreed to and when: the terms, and each marketing permission given.
    await q("INSERT INTO member_consents (member_id, kind, granted, source) VALUES ($1, 'terms', true, 'signup')", [row.id]);
    for (const k of MARKETING) {
      if (input.marketing[k]) await q("INSERT INTO member_consents (member_id, kind, granted, source) VALUES ($1, $2, true, 'signup')", [row.id, k]);
    }
    return { row, verifyToken: await issueToken(row.id, "verify", q) };
  });
  if (result === "exists") return "exists";
  await startSession({ ...result.row, role: "user" });
  return { verifyToken: result.verifyToken };
}

const DUMMY_HASH = `scrypt$${"0".repeat(32)}$${"0".repeat(128)}`;

export type SignInResult = "ok" | "invalid" | { ticket: string };

/** Password step. Accounts with two-step sign-in get a short ticket for the code step instead of a session. */
export async function signIn(email: string, password: string): Promise<SignInResult> {
  const { rows } = await query<MemberRow>("SELECT * FROM members WHERE email = $1", [email]);
  const r = rows[0];
  // Hash even for unknown addresses, so the timing does not reveal who has an account.
  const ok = await verifyPassword(password, r?.password_hash ?? DUMMY_HASH);
  if (!r || !ok) return "invalid";
  if (r.totp_enabled_at) return { ticket: encodeToken("member-2fa", { uid: r.id, sv: r.session_version }, TICKET_TTL_SECONDS) };
  await finishSignIn(r);
  return "ok";
}

/** The account a 2FA ticket belongs to (for rate limiting), or null if it is invalid or expired. */
export const ticketMember = (ticket: string) => decodeToken("member-2fa", ticket)?.uid ?? null;

/** Code step: a code from the authenticator app, or one of the recovery codes. */
export async function completeTwoFactor(ticket: string, code: string): Promise<"ok" | "invalid" | "expired" | "recovery"> {
  const t = decodeToken("member-2fa", ticket);
  if (!t) return "expired";
  const { rows } = await query<MemberRow>("SELECT * FROM members WHERE id = $1", [t.uid]);
  const r = rows[0];
  if (!r || r.session_version !== t.sv || !r.totp_enabled_at || !r.totp_secret) return "expired";
  const plain = openSecret(r.totp_secret, secret());
  const step = plain ? verifyTotp(plain, code, Number(r.totp_last_step)) : null;
  if (step !== null) {
    // Conditional update: two requests racing with the same code cannot both pass.
    const u = await query("UPDATE members SET totp_last_step = $2 WHERE id = $1 AND totp_last_step < $2", [r.id, step]);
    if (u.rowCount !== 1) return "invalid";
    await finishSignIn(r);
    return "ok";
  }
  if (/[a-z]/i.test(code)) {
    const u = await query("UPDATE members SET recovery_codes = array_remove(recovery_codes, $2) WHERE id = $1 AND $2 = ANY (recovery_codes)", [
      r.id,
      hashRecoveryCode(code),
    ]);
    if (u.rowCount === 1) {
      await finishSignIn(r);
      return "recovery";
    }
  }
  return "invalid";
}

async function finishSignIn(r: MemberRow) {
  await query("UPDATE members SET last_login_at = now() WHERE id = $1", [r.id]);
  if (r.role === "admin") {
    await query("INSERT INTO admin_activity (admin_id, username, action) VALUES ($1, $2, 'Panele giriş yaptı')", [r.id, r.email]).catch(() => {});
  }
  await startSession(r);
}

/** A new verification link for the signed-in member (null if already verified). */
export async function newVerifyToken(m: Member) {
  return m.verified ? null : issueToken(m.id, "verify");
}

/** Confirms the address from a verification or e-mail-change link. */
export async function confirmEmailToken(raw: string): Promise<"ok" | "taken" | "invalid"> {
  return withTransaction(async (q) => {
    const verifyId = await consumeToken(raw, "verify", q);
    if (verifyId) {
      await q("UPDATE members SET email_verified_at = coalesce(email_verified_at, now()), updated_at = now() WHERE id = $1", [verifyId]);
      await syncNewsletter(verifyId, q);
      return "ok";
    }
    const changeId = await consumeToken(raw, "email", q);
    if (!changeId) return "invalid";
    const { rows } = await q("SELECT email, pending_email FROM members WHERE id = $1", [changeId]);
    const { email: old, pending_email: next } = rows[0] as { email: string; pending_email: string | null };
    if (!next) return "invalid";
    const taken = await q("SELECT 1 FROM members WHERE email = $1 AND id <> $2", [next, changeId]);
    if (taken.rows.length) return "taken";
    await q("UPDATE members SET email = $2, pending_email = NULL, email_verified_at = now(), updated_at = now() WHERE id = $1", [changeId, next]);
    // The newsletter follows the address: the old one leaves the list.
    await q("DELETE FROM newsletter_subscribers WHERE email = $1", [old]);
    await syncNewsletter(changeId, q);
    return "ok";
  });
}

/** Starts a password reset. Returns the e-mail to send, or null (same answer to the visitor either way). */
export async function startPasswordReset(email: string): Promise<{ email: string; locale: Locale; token: string } | null> {
  const { rows } = await query<{ id: number; locale: Locale }>("SELECT id, locale FROM members WHERE email = $1", [email]);
  const r = rows[0];
  if (!r) return null;
  return { email, locale: r.locale, token: await issueToken(r.id, "reset") };
}

/** Sets a new password from a reset link; every existing session ends, this browser is signed in. */
export async function finishPasswordReset(raw: string, password: string): Promise<"ok" | "invalid" | PasswordProblem> {
  const id = await peekResetToken(raw);
  if (!id) return "invalid";
  const problem = memberPasswordProblem(password, id.email);
  if (problem) return problem;
  const memberId = await consumeToken(raw, "reset");
  if (!memberId) return "invalid";
  const hash = await hashPassword(password);
  const { rows } = await query<MemberRow>(
    // Reaching the inbox also proves the address.
    `UPDATE members SET password_hash = $2, session_version = session_version + 1,
            email_verified_at = coalesce(email_verified_at, now()), updated_at = now()
      WHERE id = $1 RETURNING *`,
    [memberId, hash],
  );
  if (rows[0]) await startSession(rows[0]);
  return "ok";
}

/** Whether a reset link is still good (for showing the form), without using it up. */
export async function peekResetToken(raw: string): Promise<{ email: string } | null> {
  if (!/^[\w-]{20,100}$/.test(raw)) return null;
  const { rows } = await query<{ email: string }>(
    `SELECT m.email FROM member_tokens t JOIN members m ON m.id = t.member_id
      WHERE t.token_hash = $1 AND t.purpose = 'reset' AND t.used_at IS NULL AND t.expires_at > now()`,
    [hashToken(raw)],
  );
  return rows[0] ?? null;
}

/* ---------- Profile & settings ---------- */

export async function updateProfile(m: Member, p: { displayName: string; favoriteTeam: string; favoriteDriver: string; locale: Locale }) {
  await query(
    "UPDATE members SET display_name = $2, favorite_team = $3, favorite_driver = $4, locale = $5, updated_at = now() WHERE id = $1",
    [m.id, p.displayName, p.favoriteTeam, p.favoriteDriver, p.locale],
  );
  // The newsletter is sent in the member's language.
  await query("UPDATE newsletter_subscribers SET locale = $2 WHERE email = $1", [m.email, p.locale]);
}

/** Checks the current password (for changes that need it). */
export async function passwordMatches(m: Member, password: string) {
  const { rows } = await query<{ password_hash: string }>("SELECT password_hash FROM members WHERE id = $1", [m.id]);
  return rows[0] ? verifyPassword(password, rows[0].password_hash) : false;
}

/** New password: other sessions end, this one continues. */
export async function changePassword(m: Member, password: string) {
  const { rows } = await query<MemberRow>(
    "UPDATE members SET password_hash = $2, session_version = session_version + 1, updated_at = now() WHERE id = $1 RETURNING *",
    [m.id, await hashPassword(password)],
  );
  if (rows[0]) await startSession(rows[0]);
}

/** Ends every session of this member, on every device (including this one). */
export async function signOutEverywhere(m: Member) {
  await query("UPDATE members SET session_version = session_version + 1 WHERE id = $1", [m.id]);
  await logoutMember();
}

/** Starts an e-mail change: the new address gets a link; the old one stays until it is used. */
export async function requestEmailChange(m: Member, next: string): Promise<{ token: string } | "same" | "taken"> {
  if (next === m.email) return "same";
  const taken = await query("SELECT 1 FROM members WHERE email = $1", [next]);
  if (taken.rows.length) return "taken";
  await query("UPDATE members SET pending_email = $2, updated_at = now() WHERE id = $1", [m.id, next]);
  return { token: await issueToken(m.id, "email") };
}

/** Saves the marketing permissions, logging each change. */
export async function setMarketing(m: Member, next: Marketing, source: "settings" | "unsubscribe" | "admin" = "settings") {
  await withTransaction(async (q) => {
    for (const k of MARKETING) {
      if (next[k] === m.marketing[k]) continue;
      await q(`UPDATE members SET ${COLUMN[k]} = $2, updated_at = now() WHERE id = $1`, [m.id, next[k]]);
      await q("INSERT INTO member_consents (member_id, kind, granted, source) VALUES ($1, $2, $3, $4)", [m.id, k, next[k], source]);
    }
    await syncNewsletter(m.id, q);
  });
}

/**
 * Keeps the newsletter list in step with the account: a verified member who allows the newsletter is
 * on it (already confirmed: the address is proven and the permission given); otherwise they are not.
 */
async function syncNewsletter(memberId: number, q: TxQuery) {
  const { rows } = await q("SELECT email, locale, mkt_newsletter, email_verified_at FROM members WHERE id = $1", [memberId]);
  const r = rows[0] as { email: string; locale: Locale; mkt_newsletter: boolean; email_verified_at: Date | null } | undefined;
  if (!r) return;
  if (r.mkt_newsletter && r.email_verified_at) {
    await q(
      `INSERT INTO newsletter_subscribers (email, locale, confirmed_at, confirm_sent_at) VALUES ($1, $2, now(), now())
       ON CONFLICT (email) DO UPDATE SET locale = EXCLUDED.locale, confirmed_at = coalesce(newsletter_subscribers.confirmed_at, now())`,
      [r.email, r.locale],
    );
  } else if (!r.mkt_newsletter) {
    await q("DELETE FROM newsletter_subscribers WHERE email = $1", [r.email]);
  }
}

/** Called when someone leaves the newsletter with the link in an e-mail: the account follows. */
export async function newsletterLeft(email: string) {
  const { rows } = await query<MemberRow>("SELECT * FROM members WHERE email = $1 AND mkt_newsletter", [email]);
  if (rows[0]) await setMarketing(toMember(rows[0]), { ...toMember(rows[0]).marketing, newsletter: false }, "unsubscribe");
}

/** True when this is the only admin account: it may not be deleted or lose the role, or no one could open the panel. */
export async function isLastAdmin(id: number) {
  const { rows } = await query<{ last: boolean }>(
    "SELECT (SELECT role FROM members WHERE id = $1) = 'admin' AND (SELECT count(*) FROM members WHERE role = 'admin' AND id <> $1) = 0 AS last",
    [id],
  );
  return rows[0]?.last === true;
}

/** Deletes the account and everything tied to it (tokens, consent log, newsletter entry). */
export async function deleteMember(m: Member) {
  await withTransaction(async (q) => {
    await q("DELETE FROM newsletter_subscribers WHERE email = $1", [m.email]);
    await q("DELETE FROM members WHERE id = $1", [m.id]);
  });
  await logoutMember();
}

/** Everything stored about the member, for the "download my data" button (KVKK right of access). */
export async function exportMember(m: Member) {
  const [consents, newsletter] = await Promise.all([
    query<{ kind: string; granted: boolean; source: string; created_at: Date }>(
      "SELECT kind, granted, source, created_at FROM member_consents WHERE member_id = $1 ORDER BY created_at",
      [m.id],
    ),
    query<{ confirmed_at: Date | null }>("SELECT confirmed_at FROM newsletter_subscribers WHERE email = $1", [m.email]),
  ]);
  return {
    account: {
      email: m.email,
      displayName: m.displayName,
      favoriteTeam: m.favoriteTeam,
      favoriteDriver: m.favoriteDriver,
      language: m.locale,
      role: m.role,
      emailVerified: m.verified,
      pendingEmail: m.pendingEmail,
      createdAt: m.createdAt,
    },
    marketing: m.marketing,
    newsletter: newsletter.rows[0] ? { subscribed: true, confirmedAt: newsletter.rows[0].confirmed_at } : { subscribed: false },
    consentLog: consents.rows,
  };
}

/* ---------- Admin ---------- */

export type MemberListRow = {
  id: number;
  email: string;
  display_name: string;
  favorite_team: string;
  role: MemberRole;
  email_verified_at: Date | null;
  mkt_newsletter: boolean;
  mkt_race_alerts: boolean;
  mkt_partners: boolean;
  created_at: Date;
  last_login_at: Date | null;
};

export async function listMembers() {
  const { rows } = await query<MemberListRow>(
    `SELECT id, email, display_name, favorite_team, role, email_verified_at, mkt_newsletter, mkt_race_alerts, mkt_partners, created_at, last_login_at
       FROM members ORDER BY created_at DESC`,
  );
  return rows;
}

export async function countMembers() {
  const { rows } = await query<{ n: number }>("SELECT count(*)::int AS n FROM members");
  return rows[0].n;
}

/** Deletes a member from the panel. Never the last admin (checked in the same statement). */
export async function adminDeleteMember(id: number) {
  await withTransaction(async (q) => {
    const { rows } = await q(
      "DELETE FROM members WHERE id = $1 AND (role <> 'admin' OR (SELECT count(*) FROM members WHERE role = 'admin' AND id <> $1) > 0) RETURNING email",
      [id],
    );
    if (rows[0]) await q("DELETE FROM newsletter_subscribers WHERE email = $1", [rows[0].email]);
  });
}

/** Verified members who allowed this kind of marketing message (for exports). */
export async function marketingAudience(kind: MarketingKind) {
  const { rows } = await query<{ email: string; display_name: string; locale: Locale }>(
    `SELECT email, display_name, locale FROM members WHERE ${COLUMN[kind]} AND email_verified_at IS NOT NULL ORDER BY email`,
  );
  return rows;
}

/* ---------- Admin: one member ---------- */

export async function getMemberById(id: number): Promise<(Member & { lastLoginAt: Date | null }) | null> {
  if (!Number.isInteger(id)) return null;
  const { rows } = await query<MemberRow & { last_login_at: Date | null }>("SELECT * FROM members WHERE id = $1", [id]);
  return rows[0] ? { ...toMember(rows[0]), lastLoginAt: rows[0].last_login_at } : null;
}

export async function consentHistory(memberId: number) {
  const { rows } = await query<{ id: number; kind: string; granted: boolean; source: string; created_at: Date }>(
    "SELECT id, kind, granted, source, created_at FROM member_consents WHERE member_id = $1 ORDER BY created_at DESC, id DESC",
    [memberId],
  );
  return rows;
}

/** Marks the address as verified (e.g. the member proved it another way). */
export async function adminVerify(m: Member) {
  await withTransaction(async (q) => {
    await q("UPDATE members SET email_verified_at = coalesce(email_verified_at, now()), updated_at = now() WHERE id = $1", [m.id]);
    await syncNewsletter(m.id, q);
  });
}

/** A fresh verification link for this member (null when already verified). */
export async function adminVerifyToken(m: Member) {
  return m.verified ? null : issueToken(m.id, "verify");
}

/** Ends every session of the member (e.g. after a report of misuse). */
export async function adminSignOut(m: Member) {
  await query("UPDATE members SET session_version = session_version + 1 WHERE id = $1", [m.id]);
}

/* ---------- Admin: roles and two-step sign-in ---------- */

/** Gives or takes the admin role. Taking it from the last admin is refused (same statement, so two admins cannot demote each other at once). */
export async function setMemberRole(id: number, role: MemberRole) {
  const r = await query(
    `UPDATE members SET role = $2, session_version = session_version + 1, updated_at = now()
      WHERE id = $1 AND role <> $2 AND ($2 = 'admin' OR (SELECT count(*) FROM members WHERE role = 'admin' AND id <> $1) > 0)`,
    [id, role],
  );
  return r.rowCount === 1;
}

export async function findMemberByEmail(email: string) {
  const { rows } = await query<{ id: number }>("SELECT id FROM members WHERE email = $1", [email]);
  return rows[0]?.id ?? null;
}

/** For an admin who lost their phone and recovery codes: removes 2FA and signs them out. */
export async function resetMemberTwoFactor(id: number) {
  await query(
    `UPDATE members SET totp_secret = NULL, totp_enabled_at = NULL, recovery_codes = '{}', session_version = session_version + 1 WHERE id = $1`,
    [id],
  );
}
