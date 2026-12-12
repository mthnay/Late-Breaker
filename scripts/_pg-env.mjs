// Turns DATABASE_URL into libpq environment variables for pg_dump / pg_restore,
// so the password never shows up in the process list.
for (const file of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(file);
  } catch {
    /* file missing: rely on real environment variables */
  }
}

export function pgEnv() {
  const raw = process.env.DATABASE_URL;
  if (!raw) {
    console.error("DATABASE_URL tanımlı değil. .env dosyasına veya panel ortam değişkenlerine ekleyin.");
    process.exit(1);
  }
  let url;
  try {
    url = new URL(raw);
  } catch {
    console.error("DATABASE_URL okunamadı (postgres://kullanici:sifre@sunucu:5432/veritabani biçiminde olmalı).");
    process.exit(1);
  }
  const env = { ...process.env };
  if (url.password) env.PGPASSWORD = decodeURIComponent(url.password);
  url.password = "";
  // node-pg accepts sslmode=no-verify; libpq does not. Its closest equivalent is "require".
  if (url.searchParams.get("sslmode") === "no-verify") url.searchParams.set("sslmode", "require");
  // Everything else (host, port, user, database, sslmode…) stays in the connection URI.
  return { env, dbname: url.toString() };
}
