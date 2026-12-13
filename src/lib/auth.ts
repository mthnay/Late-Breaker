import "server-only";
import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { query } from "./db";
import { hashRecoveryCode, openSecret, verifyTotp } from "./totp";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export const SESSION_COOKIE = "lb_admin";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours
const TICKET_TTL_SECONDS = 5 * 60; // between the password step and the code step

export const ROLES = ["admin", "editor"] as const;
export type Role = (typeof ROLES)[number];
export const isRole = (v: unknown): v is Role => ROLES.includes(v as Role);
export const ROLE_LABELS: Record<Role, string> = { admin: "Yönetici", editor: "Editör" };

export type Admin = { id: number; username: string; role: Role; twoFactor: boolean };

type UserRow = {
  id: number;
  username: string;
  role: Role;
  password_hash: string;
  session_version: number;
  totp_secret: string | null;
  totp_enabled_at: Date | null;
  totp_last_step: string;
};

export function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    throw new Error("SESSION_SECRET must be set to a random string of at least 32 characters.");
  }
  return s;
}

/* ---------- Passwords (format shared with scripts/create-admin.mjs) ---------- */

export const PASSWORD_MIN = 10;

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string) {
  const [algo, saltHex, hashHex] = stored.split("$");
  if (algo !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(actual, expected);
}

/** Checks a password that is not used for signing in (e.g. strength on change). */
export function passwordProblem(password: string, username: string): string | null {
  if (password.length < PASSWORD_MIN) return `En az ${PASSWORD_MIN} karakter olmalı.`;
  if (password.length > 200) return "En fazla 200 karakter.";
  if (password.toLowerCase().includes(username.toLowerCase())) return "Şifre kullanıcı adını içermemeli.";
  if (new Set(password).size < 5) return "Daha çeşitli karakterler kullanın.";
  return null;
}

/* ---------- Signed tokens: the session cookie and the short 2FA ticket ---------- */

const sign = (kind: string, payload: string) => createHmac("sha256", secret()).update(`${kind}.${payload}`).digest("base64url");

function encode(kind: string, data: Record<string, unknown>, ttl: number) {
  const payload = Buffer.from(JSON.stringify({ ...data, exp: Math.floor(Date.now() / 1000) + ttl })).toString("base64url");
  return `${payload}.${sign(kind, payload)}`;
}

function decode(kind: string, token: string | undefined): { uid: number; sv: number } | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(kind, payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (typeof data.exp !== "number" || data.exp < Date.now() / 1000) return null;
    if (typeof data.uid !== "number" || typeof data.sv !== "number") return null;
    return { uid: data.uid, sv: data.sv };
  } catch {
    return null;
  }
}

/** Signs the user in on this browser (also used to keep the current session after a password change). */
export async function startSession(user: { id: number; session_version: number }) {
  (await cookies()).set(SESSION_COOKIE, encode("session", { uid: user.id, sv: user.session_version }, SESSION_TTL_SECONDS), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

/* ---------- Data Access Layer ---------- */

/** The signed-in user, or null. Request-time: call it behind a Suspense boundary. */
export async function getAdmin(): Promise<Admin | null> {
  await connection(); // always request-time: never prerender anything behind the login
  const session = decode("session", (await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return null;
  // The account must still exist, and a password / 2FA change signs out older sessions.
  const { rows } = await query<{ id: number; username: string; role: Role; session_version: number; two_factor: boolean }>(
    "SELECT id, username, role, session_version, totp_enabled_at IS NOT NULL AS two_factor FROM admin_users WHERE id = $1",
    [session.uid],
  );
  const u = rows[0];
  if (!u || u.session_version !== session.sv) return null;
  return { id: u.id, username: u.username, role: u.role, twoFactor: u.two_factor };
}

/**
 * Use at the top of every admin page and Server Action.
 * With "admin", editors are sent to the dashboard: requests, registrations, subscribers,
 * settings and users hold personal data or site-wide configuration.
 */
export async function requireAdmin(role?: "admin"): Promise<Admin> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  if (role === "admin" && admin.role !== "admin") redirect("/admin");
  return admin;
}

export type LoginResult = { ok: true } | { ok: false } | { ticket: string };

const DUMMY_HASH = `scrypt$${"0".repeat(32)}$${"0".repeat(128)}`;

export async function login(username: string, password: string): Promise<LoginResult> {
  const { rows } = await query<UserRow>("SELECT * FROM admin_users WHERE username = $1", [username.trim().toLowerCase()]);
  const user = rows[0];
  // Hash even when the user does not exist, so timing does not reveal valid usernames.
  const ok = await verifyPassword(password, user?.password_hash ?? DUMMY_HASH);
  if (!user || !ok) return { ok: false };
  if (user.totp_enabled_at) {
    return { ticket: encode("2fa", { uid: user.id, sv: user.session_version }, TICKET_TTL_SECONDS) };
  }
  await finishLogin(user);
  return { ok: true };
}

/** The user a 2FA ticket belongs to (for rate limiting), or null if it is invalid or expired. */
export const ticketUser = (ticket: string) => decode("2fa", ticket)?.uid ?? null;

/** Second step: a code from the authenticator app, or one of the recovery codes. */
export async function completeTwoFactor(ticket: string, code: string): Promise<"ok" | "invalid" | "expired" | "recovery"> {
  const t = decode("2fa", ticket);
  if (!t) return "expired";
  const { rows } = await query<UserRow>("SELECT * FROM admin_users WHERE id = $1", [t.uid]);
  const user = rows[0];
  if (!user || user.session_version !== t.sv || !user.totp_enabled_at || !user.totp_secret) return "expired";

  const plain = openSecret(user.totp_secret, secret());
  const step = plain ? verifyTotp(plain, code, Number(user.totp_last_step)) : null;
  if (step !== null) {
    // Conditional update: two requests racing with the same code cannot both pass.
    const r = await query("UPDATE admin_users SET totp_last_step = $2 WHERE id = $1 AND totp_last_step < $2", [user.id, step]);
    if (r.rowCount !== 1) return "invalid";
    await finishLogin(user);
    return "ok";
  }

  if (/[a-z]/i.test(code)) {
    const r = await query(
      "UPDATE admin_users SET recovery_codes = array_remove(recovery_codes, $2) WHERE id = $1 AND $2 = ANY (recovery_codes)",
      [user.id, hashRecoveryCode(code)],
    );
    if (r.rowCount === 1) {
      await finishLogin(user);
      return "recovery";
    }
  }
  return "invalid";
}

async function finishLogin(user: UserRow) {
  await query("UPDATE admin_users SET last_login_at = now() WHERE id = $1", [user.id]);
  // Written here (not with logActivity) because the new session is not readable until the next request.
  await query("INSERT INTO admin_activity (admin_id, username, action) VALUES ($1, $2, 'Panele giriş yaptı')", [user.id, user.username]).catch(() => {});
  await startSession(user);
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
}
