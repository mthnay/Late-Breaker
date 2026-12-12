import "server-only";
import { createHmac, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { query } from "./db";

const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export const SESSION_COOKIE = "lb_admin";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

export type Admin = { id: number; username: string };

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    throw new Error("SESSION_SECRET must be set to a random string of at least 32 characters.");
  }
  return s;
}

/* ---------- Passwords (format shared with scripts/create-admin.mjs) ---------- */

export async function verifyPassword(password: string, stored: string) {
  const [algo, saltHex, hashHex] = stored.split("$");
  if (algo !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scrypt(password, Buffer.from(saltHex, "hex"), expected.length);
  return timingSafeEqual(actual, expected);
}

/* ---------- Signed session cookie ---------- */

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

function encodeSession(admin: Admin) {
  const payload = Buffer.from(
    JSON.stringify({ uid: admin.id, u: admin.username, exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS }),
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function decodeSession(token: string | undefined): Admin | null {
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = Buffer.from(sign(payload));
  const given = Buffer.from(sig);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (typeof data.exp !== "number" || data.exp < Date.now() / 1000) return null;
    return { id: data.uid, username: data.u };
  } catch {
    return null;
  }
}

/* ---------- Data Access Layer ---------- */

/** The signed-in admin, or null. Request-time: call it behind a Suspense boundary. */
export async function getAdmin(): Promise<Admin | null> {
  await connection(); // always request-time: never prerender anything behind the login
  const session = decodeSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return null;
  // Make sure the account still exists (deleted users lose access immediately).
  const { rows } = await query<Admin>("SELECT id, username FROM admin_users WHERE id = $1", [session.id]);
  return rows[0] ?? null;
}

/** Use at the top of every admin page and Server Action. */
export async function requireAdmin(): Promise<Admin> {
  const admin = await getAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export async function login(username: string, password: string): Promise<boolean> {
  const { rows } = await query<{ id: number; username: string; password_hash: string }>(
    "SELECT id, username, password_hash FROM admin_users WHERE username = $1",
    [username.trim().toLowerCase()],
  );
  const user = rows[0];
  // Hash even when the user does not exist, so timing does not reveal valid usernames.
  const ok = await verifyPassword(password, user?.password_hash ?? `scrypt$${"0".repeat(32)}$${"0".repeat(128)}`);
  if (!user || !ok) return false;

  await query("UPDATE admin_users SET last_login_at = now() WHERE id = $1", [user.id]);
  (await cookies()).set(SESSION_COOKIE, encodeSession(user), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "false",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return true;
}

export async function logout() {
  (await cookies()).delete(SESSION_COOKIE);
}
