// Creates an admin user, or resets the password of an existing one (signing out their sessions).
// Usage: npm run admin:create -- <kullanici-adi> [--reset-2fa]
// The password is asked interactively (or read from ADMIN_PASSWORD for non-interactive use).
// --reset-2fa also removes two-step sign-in, for an admin locked out without phone or recovery codes.
import { randomBytes, scryptSync } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { connect } from "./_db.mjs";

const args = process.argv.slice(2);
const reset2fa = args.includes("--reset-2fa");
const username = (args.find((a) => !a.startsWith("--")) ?? "").trim().toLowerCase();
if (!/^[a-z0-9._-]{3,50}$/.test(username)) {
  console.error("Kullanım: npm run admin:create -- <kullanici-adi>  (3–50 karakter: a-z 0-9 . _ -)");
  process.exit(1);
}

let password = process.env.ADMIN_PASSWORD;
if (!password) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  password = await rl.question("Şifre (en az 10 karakter): ");
  rl.close();
}
if (!password || password.length < 10) {
  console.error("Şifre en az 10 karakter olmalı.");
  process.exit(1);
}

// Must match verifyPassword() in src/lib/auth.ts
const salt = randomBytes(16);
const hash = scryptSync(password, salt, 64);
const stored = `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;

const client = connect();
await client.connect();
try {
  // New users made here are always admins; an existing user keeps their role.
  await client.query(
    `INSERT INTO admin_users (username, password_hash, role) VALUES ($1, $2, 'admin')
     ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash, password_changed_at = now(),
       session_version = admin_users.session_version + 1`,
    [username, stored],
  );
  if (reset2fa) {
    await client.query(
      `UPDATE admin_users SET totp_secret = NULL, totp_enabled_at = NULL, recovery_codes = '{}' WHERE username = $1`,
      [username],
    );
    console.log(`✓ "${username}" için iki adımlı doğrulama kaldırıldı.`);
  }
  console.log(`✓ Yönetici "${username}" kaydedildi. Giriş: /admin/login`);
} finally {
  await client.end();
}
