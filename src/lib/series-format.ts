/**
 * The racing series the site covers or will cover (rows of the `series` table, edited in /admin/series).
 * Plain data and helpers, safe anywhere. A series with `live` has its own section; the others get a
 * "coming soon" page with their followed athletes.
 */

type Text = { tr: string; en: string };

export type Series = {
  slug: string;
  name: Text;
  short: string;
  color: string;
  /** Path of the live section; absent while the series is "coming soon". */
  live?: string;
  /** Words that find an athlete's series in the free-text "series" field (lower case, Turkish-aware). */
  match: string[];
  blurb: Text;
};

const escape = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The series an athlete's free-text series name belongs to, if any. */
export function seriesOf(list: readonly Series[], text: string): Series | undefined {
  const t = text.toLocaleLowerCase("tr");
  // Whole words only, so "moto2" is not taken for "motogp" and "f1" does not match inside other words.
  return list.find((s) =>
    s.match.some((w) => w && new RegExp(`(^|[^a-z0-9])${escape(w.toLocaleLowerCase("tr"))}($|[^a-z0-9])`).test(t)),
  );
}

/** "ralli, rally, WRC" → ["ralli", "rally", "wrc"] (lower case, no blanks or repeats). */
export function parseMatchWords(text: string): string[] {
  return [...new Set(text.split(/[,\n]/).map((w) => w.trim().toLocaleLowerCase("tr")).filter(Boolean))];
}
