// Shared helpers for the CLI scripts (migrate, seed, create-admin).
import pg from "pg";

for (const file of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(file);
  } catch {
    /* file missing: rely on real environment variables */
  }
}

export function connect() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL tanımlı değil. .env dosyasına veya panel ortam değişkenlerine ekleyin.");
    process.exit(1);
  }
  return new pg.Client({ connectionString: process.env.DATABASE_URL });
}
