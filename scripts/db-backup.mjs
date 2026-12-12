// Database backup: pg_dump in custom format, with simple retention.
//
//   npm run db:backup                  → backups/latebreaker-YYYYMMDD-HHMMSS.dump
//   BACKUP_DIR=/var/backups/lb npm run db:backup
//   BACKUP_KEEP=30 npm run db:backup   (default 14 files kept; 0 = keep all)
//
// Needs the PostgreSQL client tools (pg_dump), with a version equal to or newer than the server's.
// Images live in the database (media table), so this one file is a full backup of the site's content.
import { spawn } from "node:child_process";
import { mkdirSync, readdirSync, rmSync, statSync, renameSync } from "node:fs";
import path from "node:path";
import { pgEnv } from "./_pg-env.mjs";

const dir = path.resolve(process.env.BACKUP_DIR || "backups");
const keep = Number.parseInt(process.env.BACKUP_KEEP ?? "14", 10);
const PREFIX = "latebreaker-";

mkdirSync(dir, { recursive: true, mode: 0o700 });

const stamp = new Date().toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 15);
const file = path.join(dir, `${PREFIX}${stamp}.dump`);
const partial = `${file}.part`;

const { env, dbname } = pgEnv();
const code = await new Promise((resolve) => {
  const child = spawn(
    "pg_dump",
    [
      "--format=custom", "--no-owner", "--no-acl", "--compress=6",
      // Resized image copies are rebuilt on demand after a restore; no need to store them twice.
      "--exclude-table-data=media_variants",
      "--file", partial, "--dbname", dbname,
    ],
    { env, stdio: ["ignore", "inherit", "inherit"] },
  );
  child.on("error", (err) => {
    console.error(
      err.code === "ENOENT"
        ? "pg_dump bulunamadı. PostgreSQL istemci araçlarını kurun (ör. apt install postgresql-client)."
        : `pg_dump başlatılamadı: ${err.message}`,
    );
    resolve(1);
  });
  child.on("exit", (c) => resolve(c ?? 1));
});

if (code !== 0) {
  rmSync(partial, { force: true });
  console.error("Yedek alınamadı.");
  process.exit(1);
}

// Only a finished dump gets its final name, so a crash never leaves a broken file that looks valid.
renameSync(partial, file);
const size = statSync(file).size;
console.log(`Yedek alındı: ${file} (${(size / 1024 / 1024).toFixed(2)} MB)`);

if (keep > 0) {
  const old = readdirSync(dir)
    .filter((f) => f.startsWith(PREFIX) && f.endsWith(".dump"))
    .sort()
    .reverse()
    .slice(keep);
  for (const f of old) {
    rmSync(path.join(dir, f));
    console.log(`Eski yedek silindi: ${f}`);
  }
}
