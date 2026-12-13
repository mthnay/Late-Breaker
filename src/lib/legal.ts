import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import type { Locale } from "@/i18n/config";
import { query } from "./db";
import { buildLegalDoc, type LegalDoc, type LegalKind } from "./legal-format";
import type { Settings } from "./settings-schema";

/** Privacy notice and cookie policy (db/migrations/019_content_to_db.sql), edited in /admin/legal. */

export const LEGAL_TAG = "legal";

export type LegalRow = {
  kind: LegalKind;
  title_tr: string;
  title_en: string;
  intro_tr: string;
  intro_en: string;
  body_tr: string;
  body_en: string;
  updated_at: Date;
};
export type LegalInput = Omit<LegalRow, "kind" | "updated_at">;

async function cachedLegal(kind: LegalKind): Promise<LegalRow | null> {
  "use cache";
  cacheTag(LEGAL_TAG);
  cacheLife("days");
  return (await query<LegalRow>("SELECT * FROM legal_docs WHERE kind = $1", [kind])).rows[0] ?? null;
}

/** The page in the visitor's language (the other language if it is empty), with the settings filled in. */
export async function getLegalDoc(kind: LegalKind, lang: Locale, settings: Settings, siteName: string): Promise<LegalDoc | null> {
  await connection();
  const row = await cachedLegal(kind);
  if (!row) return null;
  const other: Locale = lang === "tr" ? "en" : "tr";
  const pick = (field: "title" | "intro" | "body") => row[`${field}_${lang}`] || row[`${field}_${other}`];
  return buildLegalDoc(
    { title: pick("title"), intro: pick("intro"), body: pick("body") },
    { company: settings.legal_name || siteName, address: settings.address.replace(/\s*\n\s*/g, ", "), email: settings.contact_email },
  );
}

/* ---------- Admin ---------- */

export async function listLegalDocs() {
  return (await query<LegalRow>("SELECT * FROM legal_docs ORDER BY kind DESC")).rows;
}

export async function saveLegalDoc(kind: LegalKind, input: LegalInput) {
  await query(
    `INSERT INTO legal_docs (kind, title_tr, title_en, intro_tr, intro_en, body_tr, body_en)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (kind) DO UPDATE SET title_tr = EXCLUDED.title_tr, title_en = EXCLUDED.title_en,
       intro_tr = EXCLUDED.intro_tr, intro_en = EXCLUDED.intro_en, body_tr = EXCLUDED.body_tr,
       body_en = EXCLUDED.body_en, updated_at = now()`,
    [kind, input.title_tr, input.title_en, input.intro_tr, input.intro_en, input.body_tr, input.body_en],
  );
}
