/**
 * The racing series the site covers or will cover. Only Formula 1 has its own section today; the
 * others get a "coming soon" page and their followed Turkish athletes until their sections are built.
 * `match` words find an athlete's series in the free-text "series" field (lower case, Turkish-aware).
 */

type Text = { tr: string; en: string };

export type Series = {
  slug: string;
  name: Text;
  short: string;
  color: string;
  /** Path of the live section; absent while the series is "coming soon". */
  live?: string;
  match: string[];
  blurb: Text;
};

export const SERIES: Series[] = [
  {
    slug: "f1",
    name: { tr: "Formula 1", en: "Formula 1" },
    short: "F1",
    color: "#e10600",
    live: "/f1",
    match: ["formula 1", "f1"],
    blurb: {
      tr: "Takvim, sonuçlar, pilotlar, pistler ve yarış haftası: F1 bölümü yayında.",
      en: "Calendar, results, drivers, circuits and the race weekend: the F1 section is live.",
    },
  },
  {
    slug: "rally",
    name: { tr: "Ralli", en: "Rally" },
    short: "WRC",
    color: "#f5b400",
    match: ["ralli", "rally", "wrc", "wrc2", "wrc3"],
    blurb: {
      tr: "Dünya Ralli Şampiyonası (WRC) ve Türkiye Ralli Şampiyonası: etaplar, sonuçlar ve Türk pilotlar.",
      en: "The World Rally Championship (WRC) and the Turkish Rally Championship: stages, results and Turkish crews.",
    },
  },
  {
    slug: "motogp",
    name: { tr: "MotoGP", en: "MotoGP" },
    short: "MotoGP",
    color: "#c8102e",
    match: ["motogp"],
    blurb: {
      tr: "Motosiklet yarışlarının zirvesi: takvim, puan durumu ve sporcu sayfaları.",
      en: "The top class of motorcycle racing: calendar, standings and rider pages.",
    },
  },
  {
    slug: "moto2",
    name: { tr: "Moto2", en: "Moto2" },
    short: "Moto2",
    color: "#5b6cff",
    match: ["moto2"],
    blurb: {
      tr: "MotoGP'ye giden yolun son basamağı; genç Türk sporcuları da burada takip edeceğiz.",
      en: "The last step on the road to MotoGP, where we will follow young Turkish riders too.",
    },
  },
  {
    slug: "worldsbk",
    name: { tr: "Superbike (WorldSBK)", en: "Superbike (WorldSBK)" },
    short: "WSBK",
    color: "#00a3e0",
    match: ["worldsbk", "superbike", "supersport", "wsbk", "wssp"],
    blurb: {
      tr: "Superbike ve Supersport dünya şampiyonaları: Türk sporcuların güçlü olduğu seriler.",
      en: "The Superbike and Supersport world championships, where Turkish riders are strong.",
    },
  },
  {
    slug: "karting",
    name: { tr: "Karting", en: "Karting" },
    short: "Kart",
    color: "#22c55e",
    match: ["karting", "kart"],
    blurb: {
      tr: "Her şeyin başladığı yer: Türkiye karting şampiyonası ve geleceğin pilotları.",
      en: "Where it all starts: the Turkish karting championship and the drivers of the future.",
    },
  },
];

export const seriesBySlug = (slug: string) => SERIES.find((s) => s.slug === slug);

/** The series an athlete's free-text series name belongs to, if any. */
export function seriesOf(text: string): Series | undefined {
  const t = text.toLocaleLowerCase("tr");
  // Longer words first, so "moto2" is not taken for "motogp" and "f1" does not match inside other words.
  return SERIES.find((s) => s.match.some((w) => new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}($|[^a-z0-9])`).test(t)));
}
