// Applies every db/migrations/*.sql file that has not been applied yet.
// Usage: npm run db:migrate
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { connect } from "./_db.mjs";

const dir = path.resolve("db/migrations");
const client = connect();
await client.connect();

try {
  await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
  const { rows } = await client.query("SELECT name FROM schema_migrations");
  const applied = new Set(rows.map((r) => r.name));
  const files = (await readdir(dir)).filter((f) => f.endsWith(".sql")).sort();

  let count = 0;
  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = await readFile(path.join(dir, file), "utf8");
    await client.query("BEGIN");
    try {
      await client.query(sql);
      await client.query("INSERT INTO schema_migrations (name) VALUES ($1)", [file]);
      await client.query("COMMIT");
      console.log(`✓ ${file}`);
      count++;
    } catch (err) {
      await client.query("ROLLBACK");
      throw new Error(`${file} uygulanamadı: ${err.message}`);
    }
  }
  console.log(count ? `${count} migration uygulandı.` : "Veritabanı güncel.");
} finally {
  await client.end();
}
