import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { Locale } from "@/i18n/config";
import { crud } from "./crud";
import { query } from "./db";

/** The weekly newspaper corner (db/migrations/018_weekly_papers.sql). */

export const PAPER_TAG = "paper";

export type PaperRow = {
  id: number;
  week_of: string;
  title_tr: string;
  title_en: string;
  lead_tr: string;
  lead_en: string;
  items_tr: string;
  items_en: string;
  image_id: string | null;
  is_active: boolean;
  updated_at: Date;
};
export type PaperInput = Omit<PaperRow, "id" | "updated_at">;

export const papers = crud<PaperRow, PaperInput>({
  table: "weekly_papers",
  columns: [
    "week_of",
    "title_tr",
    "title_en",
    "lead_tr",
    "lead_en",
    "items_tr",
    "items_en",
    "image_id",
    "is_active",
  ],
  orderBy: "week_of DESC, id DESC",
  mediaColumns: ["image_id"],
});

const WEEK = "to_char(week_of, 'YYYY-MM-DD') AS week_of";

export async function paperList(): Promise<PaperRow[]> {
  return (
    await query<PaperRow>(
      `SELECT *, ${WEEK} FROM weekly_papers ORDER BY weekly_papers.week_of DESC, id DESC`,
    )
  ).rows;
}

export async function paperGet(id: number): Promise<PaperRow | null> {
  return (
    (
      await query<PaperRow>(
        `SELECT *, ${WEEK} FROM weekly_papers WHERE id = $1`,
        [id],
      )
    ).rows[0] ?? null
  );
}

export type PaperStory = { title: string; text: string };

/** One story per line: "Title | text", or just a title. */
export function parseStories(raw: string): PaperStory[] {
  return raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const i = l.indexOf("|");
      return i < 0
        ? { title: l, text: "" }
        : { title: l.slice(0, i).trim(), text: l.slice(i + 1).trim() };
    })
    .filter((s) => s.title);
}

export type PublicPaper = {
  id: number;
  weekOf: string;
  title: string;
  lead: string;
  stories: PaperStory[];
  imageId: string | null;
};

async function cachedPapers(): Promise<PaperRow[]> {
  "use cache";
  cacheTag(PAPER_TAG);
  cacheLife("hours");
  return (
    await query<PaperRow>(
      `SELECT *, ${WEEK} FROM weekly_papers WHERE is_active ORDER BY weekly_papers.week_of DESC, id DESC LIMIT 104`,
    )
  ).rows;
}

const pick = (tr: string, en: string, lang: Locale) =>
  lang === "en" ? en || tr : tr || en;

export async function getPapers(lang: Locale): Promise<PublicPaper[]> {
  return (await cachedPapers()).map((r) => ({
    id: r.id,
    weekOf: r.week_of,
    title: pick(r.title_tr, r.title_en, lang),
    lead: pick(r.lead_tr, r.lead_en, lang),
    stories: parseStories(
      lang === "en" ? r.items_en || r.items_tr : r.items_tr || r.items_en,
    ),
    imageId: r.image_id,
  }));
}
