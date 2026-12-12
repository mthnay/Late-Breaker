// Creates an admin user, or resets the password of an existing one.
// Usage: npm run admin:create -- <kullanici-adi>
// The password is asked interactively (or read from ADMIN_PASSWORD for non-interactive use).
import { randomBytes, scryptSync } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { connect } from "./_db.mjs";

const username = (process.argv[2] ?? "").trim().toLowerCase();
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
  await client.query(
    `INSERT INTO admin_users (username, password_hash) VALUES ($1, $2)
     ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
    [username, stored],
  );
  console.log(`✓ Yönetici "${username}" kaydedildi. Giriş: /admin/login`);
} finally {
  await client.end();
}
