// Creates a site account or changes one: its role (user / admin) and its password.
// There is one sign-in for everyone; only accounts with the admin role may open /admin.
//
// Usage: npm run account -- <e-posta> [--role admin|user] [--name "Görünen ad"] [--password] [--reset-2fa]
//   --password   asks for a new password (or reads ACCOUNT_PASSWORD), and signs the account out everywhere
//   --reset-2fa  removes two-step sign-in, for an admin locked out without phone or recovery codes
// A new account made without --password cannot sign in until a password is set.
import { randomBytes, scryptSync } from "node:crypto";
import { createInterface } from "node:readline/promises";
import { connect } from "./_db.mjs";

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const value = (name) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
};
const email = (args.find((a, i) => !a.startsWith("--") && !["--role", "--name"].includes(args[i - 1])) ?? "").trim().toLowerCase();
const role = value("--role");
const name = value("--name");

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || (role && !["admin", "user"].includes(role))) {
  console.error('Kullanım: npm run account -- <e-posta> [--role admin|user] [--name "Ad"] [--password] [--reset-2fa]');
  process.exit(1);
}

let hash = null;
if (flag("--password")) {
  let password = process.env.ACCOUNT_PASSWORD;
  if (!password) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    password = await rl.question("Yeni şifre (en az 10 karakter): ");
    rl.close();
  }
  if (!password || password.length < 10) {
    console.error("Şifre en az 10 karakter olmalı.");
    process.exit(1);
  }
  // Must match verifyPassword() in src/lib/passwords.ts
  const salt = randomBytes(16);
  hash = `scrypt$${salt.toString("hex")}$${scryptSync(password, salt, 64).toString("hex")}`;
}

const client = connect();
await client.connect();
try {
  await client.query("BEGIN");
  const { rows } = await client.query("SELECT id, role FROM members WHERE email = $1 FOR UPDATE", [email]);
  let id = rows[0]?.id;
  if (!id) {
    // "locked$" matches no password: the account exists but cannot sign in until one is set.
    const r = await client.query(
      `INSERT INTO members (email, password_hash, display_name, role, email_verified_at)
       VALUES ($1, $2, $3, $4, now()) RETURNING id`,
      [email, hash ?? "locked$", (name ?? email.split("@")[0]).slice(0, 60), role ?? "user"],
    );
    id = r.rows[0].id;
    console.log(`✓ Hesap oluşturuldu: ${email} (${role ?? "user"})`);
  } else {
    if (role && role !== rows[0].role) {
      if (role === "user") {
        const { rows: a } = await client.query("SELECT count(*)::int AS n FROM members WHERE role = 'admin' AND id <> $1", [id]);
        if (a[0].n === 0) throw new Error("Bu tek admin hesabı; rolü kaldırılamaz. Önce başka birini admin yapın.");
      }
      await client.query("UPDATE members SET role = $2, session_version = session_version + 1, updated_at = now() WHERE id = $1", [id, role]);
      console.log(`✓ Rol: ${role}`);
    }
    if (name) await client.query("UPDATE members SET display_name = $2, updated_at = now() WHERE id = $1", [id, name.slice(0, 60)]);
    if (hash) {
      await client.query("UPDATE members SET password_hash = $2, session_version = session_version + 1, updated_at = now() WHERE id = $1", [id, hash]);
    }
  }
  if (hash) console.log("✓ Şifre kaydedildi; açık oturumlar kapatıldı.");
  if (flag("--reset-2fa")) {
    await client.query(
      "UPDATE members SET totp_secret = NULL, totp_enabled_at = NULL, recovery_codes = '{}', session_version = session_version + 1 WHERE id = $1",
      [id],
    );
    console.log("✓ İki adımlı doğrulama kaldırıldı.");
  }
  await client.query("COMMIT");
  console.log("Giriş: /tr/account/login (admin ise ardından /admin)");
} catch (err) {
  await client.query("ROLLBACK");
  console.error(err.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
