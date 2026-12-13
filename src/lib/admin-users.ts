import "server-only";
import { query } from "./db";
import { rotateSession } from "./members";
import { secret, verifyPassword } from "./passwords";
import { hashRecoveryCode, newRecoveryCodes, newTotpSecret, openSecret, sealSecret, verifyTotp } from "./totp";

/* Admins (members with the admin role): the list for the panel, and each admin's two-step sign-in. */

export type UserListRow = {
  id: number;
  username: string;
  display_name: string;
  two_factor: boolean;
  recovery_left: number;
  created_at: Date;
  last_login_at: Date | null;
  has_password: boolean;
};

const COLUMNS = `id, email AS username, display_name, totp_enabled_at IS NOT NULL AS two_factor, cardinality(recovery_codes) AS recovery_left,
                 created_at, last_login_at, password_hash LIKE 'scrypt$%' AS has_password`;

export async function listUsers() {
  const { rows } = await query<UserListRow>(`SELECT ${COLUMNS} FROM members WHERE role = 'admin' ORDER BY email`);
  return rows;
}

export async function getAccount(id: number) {
  const { rows } = await query<UserListRow>(`SELECT ${COLUMNS} FROM members WHERE id = $1 AND role = 'admin'`, [id]);
  return rows[0] ?? null;
}

async function checkPassword(id: number, password: string) {
  const { rows } = await query<{ password_hash: string }>("SELECT password_hash FROM members WHERE id = $1", [id]);
  return rows[0] ? verifyPassword(password, rows[0].password_hash) : false;
}

/** Step 1 of turning 2FA on: a new secret, kept until the admin confirms a code from their app. */
export async function beginTotpSetup(id: number) {
  const plain = newTotpSecret();
  const r = await query("UPDATE members SET totp_secret = $2 WHERE id = $1 AND totp_enabled_at IS NULL", [id, sealSecret(plain, secret())]);
  return r.rowCount === 1 ? plain : null;
}

/** The secret being set up (to show the QR code again after a reload), or null. */
export async function pendingTotpSecret(id: number) {
  const { rows } = await query<{ totp_secret: string | null }>("SELECT totp_secret FROM members WHERE id = $1 AND totp_enabled_at IS NULL", [id]);
  return rows[0]?.totp_secret ? openSecret(rows[0].totp_secret, secret()) : null;
}

/** Step 2: the first code proves the app is set up. Returns the recovery codes (shown once), or null. */
export async function confirmTotpSetup(id: number, code: string) {
  const plain = await pendingTotpSecret(id);
  const step = plain ? verifyTotp(plain, code) : null;
  if (step === null) return null;
  const codes = newRecoveryCodes();
  const r = await query(
    `UPDATE members SET totp_enabled_at = now(), totp_last_step = $2, recovery_codes = $3
      WHERE id = $1 AND totp_enabled_at IS NULL AND totp_secret IS NOT NULL`,
    [id, step, codes.map(hashRecoveryCode)],
  );
  // Sessions are rotated by finishTotpSetup(), once the codes are saved: setting the cookie here
  // would re-render the page and lose the codes before they are seen.
  return r.rowCount === 1 ? codes : null;
}

/** After 2FA is turned on: signs out every other browser that signed in with the password alone. */
export async function finishTotpSetup(id: number) {
  await rotateSession(id);
}

export async function disableTotp(id: number, password: string) {
  if (!(await checkPassword(id, password))) return false;
  await query("UPDATE members SET totp_secret = NULL, totp_enabled_at = NULL, recovery_codes = '{}' WHERE id = $1", [id]);
  await rotateSession(id);
  return true;
}

export async function regenerateRecoveryCodes(id: number, password: string) {
  if (!(await checkPassword(id, password))) return null;
  const codes = newRecoveryCodes();
  const r = await query("UPDATE members SET recovery_codes = $2 WHERE id = $1 AND totp_enabled_at IS NOT NULL", [id, codes.map(hashRecoveryCode)]);
  return r.rowCount === 1 ? codes : null;
}
