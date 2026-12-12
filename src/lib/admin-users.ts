import "server-only";
import { hashPassword, secret, startSession, verifyPassword, type Role } from "./auth";
import { query } from "./db";
import { hashRecoveryCode, newRecoveryCodes, newTotpSecret, openSecret, sealSecret, verifyTotp } from "./totp";

/* Panel users: listing and management (admins), and each user's own account (password, 2FA). */

export const USERNAME_RE = /^[a-z0-9._-]{3,50}$/;

export type UserListRow = {
  id: number;
  username: string;
  role: Role;
  two_factor: boolean;
  recovery_left: number;
  created_at: Date;
  last_login_at: Date | null;
};

export async function listUsers() {
  const { rows } = await query<UserListRow>(
    `SELECT id, username, role, totp_enabled_at IS NOT NULL AS two_factor, cardinality(recovery_codes) AS recovery_left,
            created_at, last_login_at
       FROM admin_users ORDER BY role, username`,
  );
  return rows;
}

export async function getAccount(id: number) {
  const { rows } = await query<UserListRow & { password_changed_at: Date | null; totp_pending: boolean }>(
    `SELECT id, username, role, totp_enabled_at IS NOT NULL AS two_factor, cardinality(recovery_codes) AS recovery_left,
            created_at, last_login_at, password_changed_at,
            (totp_secret IS NOT NULL AND totp_enabled_at IS NULL) AS totp_pending
       FROM admin_users WHERE id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

export async function createUser(username: string, role: Role, password: string) {
  const { rows } = await query<{ id: number }>(
    "INSERT INTO admin_users (username, role, password_hash) VALUES ($1, $2, $3) RETURNING id",
    [username, role, await hashPassword(password)],
  );
  return rows[0].id;
}

/**
 * Role changes and deletions must leave at least one admin. The check and the change run in
 * one statement, so two admins demoting each other at the same moment cannot both succeed.
 */
export async function setRole(id: number, role: Role) {
  const r = await query(
    `UPDATE admin_users SET role = $2
      WHERE id = $1 AND ($2 = 'admin' OR (SELECT count(*) FROM admin_users WHERE role = 'admin' AND id <> $1) > 0)`,
    [id, role],
  );
  return r.rowCount === 1;
}

export async function deleteUser(id: number) {
  const r = await query(
    `DELETE FROM admin_users
      WHERE id = $1 AND (role <> 'admin' OR (SELECT count(*) FROM admin_users WHERE role = 'admin' AND id <> $1) > 0)`,
    [id],
  );
  return r.rowCount === 1;
}

/** Sets a new password and signs the user out everywhere. */
export async function resetPassword(id: number, password: string) {
  await query(
    "UPDATE admin_users SET password_hash = $2, password_changed_at = now(), session_version = session_version + 1 WHERE id = $1",
    [id, await hashPassword(password)],
  );
}

/** For a user who lost their phone and recovery codes: removes 2FA and signs them out. */
export async function resetTwoFactor(id: number) {
  await query(
    `UPDATE admin_users SET totp_secret = NULL, totp_enabled_at = NULL, recovery_codes = '{}',
            session_version = session_version + 1 WHERE id = $1`,
    [id],
  );
}

/* ---------- Own account ---------- */

async function checkPassword(id: number, password: string) {
  const { rows } = await query<{ password_hash: string }>("SELECT password_hash FROM admin_users WHERE id = $1", [id]);
  return rows[0] ? verifyPassword(password, rows[0].password_hash) : false;
}

/** Bumps the session version (signing out other browsers) and keeps this browser signed in. */
async function rotateSessions(id: number) {
  const { rows } = await query<{ id: number; session_version: number }>(
    "UPDATE admin_users SET session_version = session_version + 1 WHERE id = $1 RETURNING id, session_version",
    [id],
  );
  if (rows[0]) await startSession(rows[0]);
}

export async function changeOwnPassword(id: number, current: string, next: string) {
  if (!(await checkPassword(id, current))) return false;
  await query("UPDATE admin_users SET password_hash = $2, password_changed_at = now() WHERE id = $1", [id, await hashPassword(next)]);
  await rotateSessions(id);
  return true;
}

/** Step 1 of turning 2FA on: a new secret, kept until the user confirms a code from their app. */
export async function beginTotpSetup(id: number) {
  const plain = newTotpSecret();
  const r = await query("UPDATE admin_users SET totp_secret = $2 WHERE id = $1 AND totp_enabled_at IS NULL", [id, sealSecret(plain, secret())]);
  return r.rowCount === 1 ? plain : null;
}

/** The secret being set up (to show the QR code again after a reload), or null. */
export async function pendingTotpSecret(id: number) {
  const { rows } = await query<{ totp_secret: string | null }>(
    "SELECT totp_secret FROM admin_users WHERE id = $1 AND totp_enabled_at IS NULL",
    [id],
  );
  return rows[0]?.totp_secret ? openSecret(rows[0].totp_secret, secret()) : null;
}

/** Step 2: the first code proves the app is set up. Returns the recovery codes (shown once), or null. */
export async function confirmTotpSetup(id: number, code: string) {
  const plain = await pendingTotpSecret(id);
  const step = plain ? verifyTotp(plain, code) : null;
  if (step === null) return null;
  const codes = newRecoveryCodes();
  const r = await query(
    `UPDATE admin_users SET totp_enabled_at = now(), totp_last_step = $2, recovery_codes = $3
      WHERE id = $1 AND totp_enabled_at IS NULL AND totp_secret IS NOT NULL`,
    [id, step, codes.map(hashRecoveryCode)],
  );
  // Sessions are rotated by finishTotpSetup(), once the user has saved the codes: setting the
  // cookie here would re-render the page and lose the codes before they are seen.
  return r.rowCount === 1 ? codes : null;
}

/** After 2FA is turned on: signs out every other browser that signed in with the password alone. */
export async function finishTotpSetup(id: number) {
  await rotateSessions(id);
}

export async function disableTotp(id: number, password: string) {
  if (!(await checkPassword(id, password))) return false;
  await query("UPDATE admin_users SET totp_secret = NULL, totp_enabled_at = NULL, recovery_codes = '{}' WHERE id = $1", [id]);
  await rotateSessions(id);
  return true;
}

export async function regenerateRecoveryCodes(id: number, password: string) {
  if (!(await checkPassword(id, password))) return null;
  const codes = newRecoveryCodes();
  const r = await query("UPDATE admin_users SET recovery_codes = $2 WHERE id = $1 AND totp_enabled_at IS NOT NULL", [
    id,
    codes.map(hashRecoveryCode),
  ]);
  return r.rowCount === 1 ? codes : null;
}
