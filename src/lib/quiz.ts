/**
 * "Which F1 driver are you?" — a light-hearted personality quiz (content in the quiz_drivers and
 * quiz_questions tables, edited in /admin/quiz). Each answer adds points to a few traits; the driver
 * whose trait profile matches the total best is the result. Plain data and helpers, safe in client components.
 */

export const TRAITS = ["attack", "cool", "craft", "flair", "fresh", "grit"] as const;
export type Trait = (typeof TRAITS)[number];
export type Points = Partial<Record<Trait, number>>;
type Text = { tr: string; en: string };

/** What each trait means, for the admin forms. */
export const TRAIT_LABELS: Record<Trait, string> = {
  attack: "atak",
  cool: "soğukkanlılık",
  craft: "ustalık / taktik",
  flair: "stil / gösteri",
  fresh: "genç / yeni",
  grit: "hırs / mücadele",
};

export type QuizDriver = { id: string; name: string; team: string; profile: Points; blurb: Text };
export type QuizQuestion = { q: Text; answers: { text: Text; points: Points }[] };
export type Quiz = { drivers: QuizDriver[]; questions: QuizQuestion[] };

const isTrait = (k: string): k is Trait => (TRAITS as readonly string[]).includes(k);

/** Adds up the chosen answers (one index per question). */
export function quizTotals(questions: readonly QuizQuestion[], choices: number[]): Record<Trait, number> {
  const t = Object.fromEntries(TRAITS.map((k) => [k, 0])) as Record<Trait, number>;
  choices.forEach((c, i) => {
    for (const [k, v] of Object.entries(questions[i]?.answers[c]?.points ?? {})) if (isTrait(k)) t[k] += v ?? 0;
  });
  return t;
}

/** The driver whose profile best matches the totals (dot product, normalised by profile size). */
export function quizResult(quiz: Quiz, choices: number[]): QuizDriver | undefined {
  const t = quizTotals(quiz.questions, choices);
  let best: QuizDriver | undefined;
  let bestScore = -Infinity;
  for (const d of quiz.drivers) {
    const entries = Object.entries(d.profile).filter(([k]) => isTrait(k)) as [Trait, number][];
    const norm = Math.sqrt(entries.reduce((s, [, v]) => s + v * v, 0)) || 1;
    const score = entries.reduce((s, [k, v]) => s + t[k] * v, 0) / norm;
    if (score > bestScore) {
      best = d;
      bestScore = score;
    }
  }
  return best;
}

/* ---------- Text formats for the admin forms ---------- */

/** {attack: 3, grit: 2} → "attack:3, grit:2" */
export const formatPoints = (p: Points) =>
  Object.entries(p)
    .map(([k, v]) => `${k}:${v}`)
    .join(", ");

/** "attack:3, grit:2" → {attack: 3, grit: 2}; null if a trait is unknown or a number is not 1–5. */
export function parsePoints(text: string): Points | null {
  const out: Points = {};
  for (const part of text.split(",").map((s) => s.trim()).filter(Boolean)) {
    const m = part.match(/^([a-z]+)\s*[:=]?\s*(\d+)$/i);
    if (!m) return null;
    const k = m[1].toLowerCase();
    const v = Number(m[2]);
    if (!isTrait(k) || v < 1 || v > 5) return null;
    out[k] = v;
  }
  return out;
}

export type AnswerRow = { tr: string; en: string; points: Points };

/** One answer per line: "Türkçe | English | attack:2, grit:1" */
export const formatAnswers = (answers: AnswerRow[]) => answers.map((a) => `${a.tr} | ${a.en} | ${formatPoints(a.points)}`).join("\n");

export function parseAnswers(text: string): { answers: AnswerRow[] } | { error: string } {
  const answers: AnswerRow[] = [];
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  for (const [i, line] of lines.entries()) {
    const [tr = "", en = "", pts = ""] = line.split("|").map((s) => s.trim());
    const points = parsePoints(pts);
    if (!tr || !en) return { error: `${i + 1}. satır: Türkçe ve İngilizce metin gerekli.` };
    if (!points || Object.keys(points).length === 0) return { error: `${i + 1}. satır: puanları "attack:2, grit:1" biçiminde yazın.` };
    if (tr.length > 200 || en.length > 200) return { error: `${i + 1}. satır: cevaplar en fazla 200 karakter.` };
    answers.push({ tr, en, points });
  }
  if (answers.length < 2 || answers.length > 6) return { error: "2 ile 6 arasında cevap yazın." };
  return { answers };
}
