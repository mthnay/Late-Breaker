/**
 * News writing helpers shared by the editor (browser), the server and the unit tests:
 * the small formatting syntax used in news text, word counts and the pre-publish checks.
 * Nothing here talks to the database.
 */
import { parseVideo } from "./video";

/* ---------- Formatting ----------
 * Plain text with blank lines between paragraphs (as before), plus:
 *   ## Subheading        - list item        1. numbered item        > quote
 *   **bold**             [link text](https://… or /tr/…)
 */

export type Inline = { t: "text" | "bold"; text: string } | { t: "link"; text: string; href: string };
export type Block =
  | { t: "p"; lines: Inline[][] }
  | { t: "h"; text: string }
  | { t: "ul" | "ol"; items: Inline[][] }
  | { t: "quote"; lines: Inline[][] };

/** Only web links and links within the site; anything else stays plain text. */
export const safeHref = (href: string) => (/^https?:\/\/[^\s<>"]+$/i.test(href) || /^\/[^\s<>"/][^\s<>"]*$|^\/$/.test(href) ? href : null);

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  const re = /\*\*([^*\n]+)\*\*|\[([^\]\n]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    const href = m[3] ? safeHref(m[3]) : null;
    if (m[2] && !href) continue; // not a usable link: leave as typed
    if (m.index > last) out.push({ t: "text", text: text.slice(last, m.index) });
    out.push(m[1] ? { t: "bold", text: m[1] } : { t: "link", text: m[2], href: href! });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ t: "text", text: text.slice(last) });
  return out;
}

export function parseRich(text: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of text.replace(/\r\n/g, "\n").split(/\n\s*\n/)) {
    let lines = raw.split("\n").map((l) => l.trimEnd()).filter((l) => l.trim());
    if (!lines.length) continue;
    // A subheading may be followed directly by text on the next line.
    while (lines.length && /^#{2,3}\s+\S/.test(lines[0])) {
      blocks.push({ t: "h", text: lines[0].replace(/^#{2,3}\s+/, "").trim() });
      lines = lines.slice(1);
    }
    if (!lines.length) continue;
    if (lines.every((l) => /^\s*[-•*]\s+/.test(l))) blocks.push({ t: "ul", items: lines.map((l) => parseInline(l.replace(/^\s*[-•*]\s+/, ""))) });
    else if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) blocks.push({ t: "ol", items: lines.map((l) => parseInline(l.replace(/^\s*\d+[.)]\s+/, ""))) });
    else if (lines.every((l) => /^\s*>/.test(l))) blocks.push({ t: "quote", lines: lines.map((l) => parseInline(l.replace(/^\s*>\s?/, ""))) });
    else blocks.push({ t: "p", lines: lines.map((l) => parseInline(l.trim())) });
  }
  return blocks;
}

/** Text without the formatting marks (for counts and plain-text use). */
export const plainText = (text: string) =>
  text
    .replace(/^#{2,3}\s+/gm, "")
    .replace(/^\s*([-•*]|\d+[.)]|>)\s?/gm, "")
    .replace(/\*\*([^*\n]+)\*\*/g, "$1")
    .replace(/\[([^\]\n]+)\]\([^)\s]+\)/g, "$1");

export const wordCount = (text: string) => (plainText(text).match(/[\p{L}\p{N}][\p{L}\p{N}'’.-]*/gu) ?? []).length;
export const readingMinutes = (words: number) => Math.max(1, Math.round(words / 200));

/* ---------- Placeholders ---------- */

/** "[PİST]", "[RIDER 2]" … — capital words in square brackets left by a template (not markdown links). */
const PLACEHOLDER_RE = /\[([A-ZÇĞİÖŞÜ0-9][A-ZÇĞİÖŞÜ0-9 _/.,'’:-]{0,60})\](?!\()/g;

export function findPlaceholders(text: string) {
  return [...new Set([...text.matchAll(PLACEHOLDER_RE)].map((m) => m[0]))].filter((p) => /[A-ZÇĞİÖŞÜ]{2}/.test(p));
}

/* ---------- Pre-publish checks ---------- */

export type PostDraft = {
  slug: string;
  category: string;
  published_at: string;
  image_id: string | null;
  video_url: string;
  title_tr: string;
  title_en: string;
  excerpt_tr: string;
  excerpt_en: string;
  body_tr: string;
  body_en: string;
};

export type CheckLevel = "error" | "warn" | "ok";
export type Check = { id: string; level: CheckLevel; text: string; field?: string };

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const LANGS = [
  ["tr", "Türkçe"],
  ["en", "İngilizce"],
] as const;

/**
 * What a post needs before it goes out. Errors block sending for review and publishing;
 * warnings are advice. `duplicateTitle` is filled in by the server (another post has the same title).
 */
export function checkPost(p: PostDraft, opts: { duplicateTitle?: string | null; now?: number } = {}): Check[] {
  const out: Check[] = [];
  const add = (id: string, level: CheckLevel, text: string, field?: string) => out.push({ id, level, text, field });

  if (!SLUG_RE.test(p.slug) || p.slug.length > 80) add("slug", "error", "Kısa ad (URL) yalnızca küçük harf, rakam ve tire içermeli.", "slug");

  for (const [l, name] of LANGS) {
    const title = p[`title_${l}`].trim();
    const excerpt = p[`excerpt_${l}`].trim();
    const body = p[`body_${l}`];
    if (!title) add(`title_${l}`, "error", `${name} başlık yok.`, `title_${l}`);
    else if (title.length > 140) add(`title_${l}`, "error", `${name} başlık çok uzun (${title.length}/140).`, `title_${l}`);
    else if (title.length > 70) add(`title_${l}_long`, "warn", `${name} başlık ${title.length} karakter; arama sonuçlarında kesilebilir (70'e kadar önerilir).`, `title_${l}`);
    else if (title.length < 15) add(`title_${l}_short`, "warn", `${name} başlık çok kısa; okuru içeri çekecek bir ayrıntı ekleyin.`, `title_${l}`);
    else add(`title_${l}`, "ok", `${name} başlık uzunluğu iyi.`);
    if (title && title.length > 12 && title === title.toLocaleUpperCase(l) && /\p{L}/u.test(title))
      add(`title_${l}_caps`, "warn", `${name} başlık tamamen büyük harf; normal yazım daha kolay okunur.`, `title_${l}`);
    if (/[!?]{2,}/.test(title)) add(`title_${l}_punct`, "warn", `${name} başlıkta art arda ünlem/soru işareti var.`, `title_${l}`);

    if (!excerpt) add(`excerpt_${l}`, "error", `${name} özet yok (haber kartlarında ve arama sonuçlarında görünür).`, `excerpt_${l}`);
    else if (excerpt.length > 400) add(`excerpt_${l}`, "error", `${name} özet çok uzun (${excerpt.length}/400).`, `excerpt_${l}`);
    else if (excerpt.length < 50 || excerpt.length > 220)
      add(`excerpt_${l}_len`, "warn", `${name} özet ${excerpt.length} karakter; 50–220 arası önerilir.`, `excerpt_${l}`);
    else add(`excerpt_${l}`, "ok", `${name} özet uzunluğu iyi.`);
    if (excerpt && title && excerpt.toLocaleLowerCase(l) === title.toLocaleLowerCase(l))
      add(`excerpt_${l}_same`, "warn", `${name} özet başlıkla aynı; habere bir bilgi ekleyin.`, `excerpt_${l}`);

    const words = wordCount(body);
    if (body.length > 20000) add(`body_${l}`, "error", `${name} metin çok uzun (${body.length}/20000 karakter).`, `body_${l}`);
    else if (words === 0) add(`body_${l}_empty`, "warn", `${name} haber metni boş; yalnızca özet görünecek.`, `body_${l}`);
    else if (words < 80) add(`body_${l}_short`, "warn", `${name} metin kısa (${words} kelime).`, `body_${l}`);
    else add(`body_${l}`, "ok", `${name} metin ${words} kelime.`);
    const long = parseRich(body).filter((b) => b.t === "p" && wordCount(b.lines.map((x) => x.map((i) => i.text).join("")).join(" ")) > 150).length;
    if (long) add(`body_${l}_para`, "warn", `${name} metinde ${long} çok uzun paragraf var (150+ kelime); bölmek okumayı kolaylaştırır.`, `body_${l}`);
    if (/\[[^\]\n]+\]\((?!https?:\/\/|\/)[^)]*\)/.test(body)) add(`body_${l}_link`, "warn", `${name} metinde geçersiz bir bağlantı var (https:// ya da / ile başlamalı).`, `body_${l}`);

    const holes = findPlaceholders(`${title}\n${excerpt}\n${body}`);
    if (holes.length)
      add(`placeholders_${l}`, "error", `${name} metinde doldurulmamış şablon alanları var: ${holes.slice(0, 6).join(", ")}${holes.length > 6 ? " …" : ""}`, `body_${l}`);
  }

  const trWords = wordCount(p.body_tr);
  const enWords = wordCount(p.body_en);
  if (trWords >= 80 && enWords > 0 && enWords < trWords * 0.4) add("body_balance", "warn", `İngilizce metin (${enWords} kelime) Türkçenin (${trWords}) çok gerisinde; çeviri eksik olabilir.`, "body_en");

  if (!p.image_id && !p.video_url) add("image", "warn", "Kapak fotoğrafı yok; haber kartı fotoğrafsız görünecek.", "image");
  else add("image", "ok", p.image_id ? "Kapak fotoğrafı var." : "Video kapağı kullanılacak.");
  if (p.video_url && !parseVideo(p.video_url)) add("video", "error", "Video bağlantısı YouTube ya da Vimeo bağlantısı değil.", "video_url");

  const when = new Date(p.published_at).getTime();
  if (!p.published_at || Number.isNaN(when)) add("date", "error", "Yayın tarihi seçin.", "published_at");
  else if (when > (opts.now ?? Date.now()) + 60_000) add("date", "ok", "İleri tarihli: o saatte kendiliğinden yayına girer.");

  if (opts.duplicateTitle) add("duplicate", "warn", `Aynı başlıkta başka bir haber var: "${opts.duplicateTitle}".`, "title_tr");
  return out;
}

export const blocking = (checks: Check[]) => checks.filter((c) => c.level === "error");
