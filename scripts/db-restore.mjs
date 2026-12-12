// Restore a backup made with `npm run db:backup`.
//
//   npm run db:restore -- backups/latebreaker-20261212-031500.dump --yes
//
// This REPLACES the current content of the database in DATABASE_URL with the backup.
// Without --yes it only lists what the file contains and changes nothing.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { pgEnv } from "./_pg-env.mjs";

const args = process.argv.slice(2);
const confirmed = args.includes("--yes");
const file = args.find((a) => !a.startsWith("--"));

if (!file || !existsSync(file)) {
  console.error("Kullanım: npm run db:restore -- <yedek-dosyası.dump> --yes");
  process.exit(1);
}

function run(cmd, cmdArgs, env, stdout = "inherit") {
  return new Promise((resolve) => {
    const child = spawn(cmd, cmdArgs, { env, stdio: ["ignore", stdout, "inherit"] });
    let out = "";
    if (stdout === "pipe") child.stdout.on("data", (d) => (out += d));
    child.on("error", (err) => {
      console.error(
        err.code === "ENOENT"
          ? `${cmd} bulunamadı. PostgreSQL istemci araçlarını kurun (ör. apt install postgresql-client).`
          : `${cmd} başlatılamadı: ${err.message}`,
      );
      resolve({ code: 1, out });
    });
    child.on("exit", (c) => resolve({ code: c ?? 1, out }));
  });
}

// Check the file is a readable pg_dump archive before touching the database.
const list = await run("pg_restore", ["--list", file], process.env, "pipe");
if (list.code !== 0) {
  console.error("Bu dosya geçerli bir yedek değil (pg_restore okuyamadı).");
  process.exit(1);
}
const tables = list.out.split("\n").filter((l) => / TABLE DATA /.test(l)).length;

const { env, dbname } = pgEnv();
const target = new URL(dbname);
const where = `${target.hostname}${target.port ? ":" + target.port : ""}${target.pathname}`;

if (!confirmed) {
  console.log(`Yedek dosyası geçerli: ${tables} tablonun verisi var.`);
  console.log(`Geri yüklenirse ${where} veritabanındaki mevcut içerik bu yedekle DEĞİŞTİRİLİR.`);
  console.log("Devam etmek için komutu --yes ile yeniden çalıştırın.");
  process.exit(0);
}

console.log(`Geri yükleniyor → ${where}`);
const res = await run(
  "pg_restore",
  ["--clean", "--if-exists", "--no-owner", "--no-acl", "--single-transaction", "--exit-on-error", "--dbname", dbname, file],
  env,
);
if (res.code !== 0) {
  console.error("Geri yükleme başarısız; tek işlem içinde çalıştığı için veritabanı değişmedi.");
  process.exit(1);
}
console.log("Geri yükleme tamamlandı. Uygulamayı yeniden başlatmanız önerilir (önbellekler temizlensin).");
