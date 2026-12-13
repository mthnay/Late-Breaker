import "server-only";
import { redirect } from "next/navigation";
import { getMember, logoutMember } from "./members";

/**
 * Panel access. There is one sign-in for everyone (the site's account pages); an account has the
 * role "user" or "admin", and only admins may open /admin. There is no other way into the panel.
 */

export { hashPassword, PASSWORD_MIN, secret, verifyPassword } from "./passwords";

export const ROLES = ["admin"] as const;
export type Role = (typeof ROLES)[number];
export const isRole = (v: unknown): v is Role => ROLES.includes(v as Role);
export const ROLE_LABELS: Record<Role, string> = { admin: "Admin" };

/** The signed-in admin as the panel uses it. `username` is the account's e-mail address. */
export type Admin = { id: number; username: string; role: Role; twoFactor: boolean };

/** The signed-in admin, or null (signed out, or signed in without the admin role). Request-time. */
export async function getAdmin(): Promise<Admin | null> {
  const m = await getMember();
  if (!m || m.role !== "admin") return null;
  return { id: m.id, username: m.email, role: "admin", twoFactor: m.twoFactor };
}

/**
 * Use at the top of every admin page and Server Action. Signed out: to the sign-in page (and back).
 * Signed in without the admin role: to the member's own account page. The argument is kept for
 * older call sites; every admin may do everything.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function requireAdmin(_role?: "admin"): Promise<Admin> {
  const m = await getMember();
  if (!m) redirect(`/tr/account/login?next=${encodeURIComponent("/admin")}`);
  if (m.role !== "admin") redirect(`/${m.locale}/account`);
  return { id: m.id, username: m.email, role: "admin", twoFactor: m.twoFactor };
}

export async function logout() {
  await logoutMember();
}
