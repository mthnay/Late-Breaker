/**
 * Pure helpers for the riders page: shared by the server data layer, the client popup and unit tests.
 * Nothing here talks to the network or the database.
 */

export type RiderSeason = {
  season: number;
  category: string;
  constructor: string;
  starts: number;
  wins: number;
  podiums: number;
  poles: number;
  points: number | null;
  /** Final championship position (null when unknown). */
  position: number | null;
};

export type MilestoneKind = "first_gp" | "first_podium" | "first_win" | "first_pole" | "title" | "last_win" | "win";

export type RiderMilestone = {
  kind: MilestoneKind;
  year: number;
  category: string;
  /** Race or event name (empty for titles). */
  event: string;
  circuit: string;
  /** ISO country code of the event, when known. */
  country: string;
};

export type RiderTotals = { starts: number; wins: number; podiums: number; poles: number; titles: number };

/** "MotoGP™" → "MotoGP". */
export const cleanCategory = (s: string) => s.replace(/[™®]/g, "").trim();

/** "Toprak Razgatlıoğlu" → "toprak-razgatlioglu". */
export function slugify(s: string) {
  return s
    .toLocaleLowerCase("tr")
    .replace(/ı/g, "i")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

const SMALL = new Set(["of", "de", "du", "la", "le", "the", "di", "del", "da", "do", "and", "y", "at"]);

/** "GRAND PRIX OF MALAYSIA" → "Grand Prix of Malaysia" (leaves mixed-case names alone). */
export function titleCase(s: string) {
  const t = s.trim();
  if (t !== t.toUpperCase()) return t;
  return t
    .toLowerCase()
    .split(/\s+/)
    .map((w, i) => (i > 0 && SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

const year = (s: string) => {
  const n = Number(s.trim());
  return Number.isInteger(n) && n >= 1949 && n <= 2100 ? n : null;
};
const count = (s: string | undefined) => {
  const n = Number((s ?? "").trim());
  return Number.isInteger(n) && n >= 0 ? n : 0;
};

/** Admin lines "YEAR | Circuit | Series | Race name" → wins. Bad lines are skipped. */
export function parseWinLines(text: string): RiderMilestone[] {
  const out: RiderMilestone[] = [];
  for (const line of text.split(/\r?\n/)) {
    const [y, circuit = "", category = "", event = ""] = line.split("|").map((p) => p.trim());
    const yr = year(y ?? "");
    if (!yr || (!circuit && !event)) continue;
    out.push({ kind: "win", year: yr, circuit, category, event: event || circuit, country: "" });
  }
  return out.sort((a, b) => a.year - b.year);
}

/** Admin lines "YEAR | Series | wins | podiums | position" → seasons. Bad lines are skipped. */
export function parseSeasonLines(text: string): RiderSeason[] {
  const out: RiderSeason[] = [];
  for (const line of text.split(/\r?\n/)) {
    const [y, category = "", wins, podiums, position] = line.split("|").map((p) => p.trim());
    const yr = year(y ?? "");
    if (!yr) continue;
    const w = count(wins);
    const pos = Number(position);
    out.push({
      season: yr,
      category,
      constructor: "",
      starts: 0,
      wins: w,
      podiums: Math.max(w, count(podiums)),
      poles: 0,
      points: null,
      position: Number.isInteger(pos) && pos > 0 ? pos : null,
    });
  }
  return out.sort((a, b) => a.season - b.season);
}

export function totalsOf(seasons: RiderSeason[], wins: RiderMilestone[] = []): RiderTotals {
  const t = seasons.reduce(
    (acc, s) => ({
      starts: acc.starts + s.starts,
      wins: acc.wins + s.wins,
      podiums: acc.podiums + s.podiums,
      poles: acc.poles + s.poles,
      titles: acc.titles + (s.position === 1 ? 1 : 0),
    }),
    { starts: 0, wins: 0, podiums: 0, poles: 0, titles: 0 },
  );
  // Manual riders may list wins without a season summary.
  if (t.wins < wins.length) t.wins = wins.length;
  if (t.podiums < t.wins) t.podiums = t.wins;
  return t;
}

/** Seasons merged per year (a rider can switch classes mid-season), oldest first, for the chart. */
export function seasonsByYear(seasons: RiderSeason[]) {
  const map = new Map<number, { season: number; wins: number; podiums: number; poles: number; points: number; title: boolean; parts: RiderSeason[] }>();
  for (const s of seasons) {
    const row = map.get(s.season) ?? { season: s.season, wins: 0, podiums: 0, poles: 0, points: 0, title: false, parts: [] };
    row.wins += s.wins;
    row.podiums += s.podiums;
    row.poles += s.poles;
    row.points += s.points ?? 0;
    row.title ||= s.position === 1;
    row.parts.push(s);
    map.set(s.season, row);
  }
  const rows = [...map.values()].sort((a, b) => a.season - b.season);
  // Fill gap years so the time axis stays honest.
  if (rows.length < 2) return rows;
  const out: typeof rows = [];
  for (let y = rows[0].season; y <= rows[rows.length - 1].season; y++) {
    out.push(map.get(y) ?? { season: y, wins: 0, podiums: 0, poles: 0, points: 0, title: false, parts: [] });
  }
  return out;
}

export type BioFacts = {
  name: string;
  countryName: string;
  birthDate: string | null;
  birthPlace: string;
  startYear: number | null;
  firstGp: RiderMilestone | null;
  totals: RiderTotals;
  titleYears: { year: number; category: string }[];
  /** Grand Prix titles are world championships; titles typed in by hand may be national or series titles. */
  worldTitles: boolean;
  bestPosition: number | null;
  current: { season: number; team: string; category: string; number: number | null } | null;
};

const list = (items: string[], and: string) =>
  items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} ${and} ${items[items.length - 1]}`;

/** A short factual bio written from the numbers only (used when the admin has not written one). */
export function autoBio(lang: "tr" | "en", f: BioFacts): string {
  const born = f.birthDate ? Number(f.birthDate.slice(0, 4)) : null;
  const where = [f.birthPlace, f.countryName].filter(Boolean).join(", ");
  const t = f.totals;
  const titles = f.titleYears.map((x) => `${x.year} ${x.category}`);
  const out: string[] = [];
  if (lang === "tr") {
    if (born && where) out.push(`${f.name}, ${born} yılında doğdu (doğum yeri: ${where}).`);
    else if (where) out.push(`${f.name}, ${where} doğumlu.`);
    if (f.firstGp) out.push(`Grand Prix'deki ilk yarışına ${f.firstGp.year} yılında ${f.firstGp.category} sınıfında çıktı.`);
    if (t.starts > 0) {
      out.push(
        t.wins > 0
          ? `Bugüne kadar ${t.starts} yarışta ${t.wins} galibiyet, ${t.podiums} podyum ve ${t.poles} pole pozisyonu elde etti.`
          : `Bugüne kadar ${t.starts} Grand Prix yarışına çıktı${t.podiums > 0 ? `, ${t.podiums} kez podyuma yükseldi` : ""}; henüz Grand Prix galibiyeti yok.`,
      );
    } else if (t.wins > 0) out.push(`Kayıtlı ${t.wins} yarış galibiyeti var.`);
    if (titles.length) out.push(`${titles.length} kez ${f.worldTitles ? "dünya şampiyonu" : "şampiyon"} oldu (${list(titles, "ve")}).`);
    else if (f.bestPosition) out.push(`Şampiyonadaki en iyi sırası: ${f.bestPosition}.`);
    if (f.current) {
      out.push(
        `${f.current.season} sezonunda ${f.current.team} takımıyla ${f.current.category} sınıfında${f.current.number !== null ? ` ${f.current.number} numarayla` : ""} yarışıyor.`,
      );
    }
  } else {
    if (born && where) out.push(`${f.name} was born in ${where} in ${born}.`);
    else if (where) out.push(`${f.name} comes from ${where}.`);
    if (f.firstGp) out.push(`Made a Grand Prix debut in ${f.firstGp.year} in the ${f.firstGp.category} class.`);
    if (t.starts > 0) {
      out.push(
        t.wins > 0
          ? `${t.wins} ${t.wins === 1 ? "win" : "wins"}, ${t.podiums} podiums and ${t.poles} pole positions from ${t.starts} starts so far.`
          : `${t.starts} Grand Prix starts so far${t.podiums > 0 ? ` with ${t.podiums} ${t.podiums === 1 ? "podium" : "podiums"}` : ""}; no Grand Prix win yet.`,
      );
    } else if (t.wins > 0) out.push(`${t.wins} recorded race ${t.wins === 1 ? "win" : "wins"}.`);
    if (titles.length) out.push(`${titles.length}-time ${f.worldTitles ? "world " : ""}champion (${list(titles, "and")}).`);
    else if (f.bestPosition) out.push(`Best championship finish: ${ordinal(f.bestPosition)}.`);
    if (f.current) {
      out.push(
        `Races in ${f.current.category} for ${f.current.team} in ${f.current.season}${f.current.number !== null ? ` with number ${f.current.number}` : ""}.`,
      );
    }
  }
  return out.join(" ");
}

const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

/** Ordered for the track: oldest first, and at the same year the debut before the podium before the win. */
const KIND_ORDER: Record<MilestoneKind, number> = { first_gp: 0, first_pole: 1, first_podium: 2, first_win: 3, win: 4, last_win: 5, title: 6 };

export function sortMilestones(items: RiderMilestone[]) {
  return [...items].sort((a, b) => a.year - b.year || KIND_ORDER[a.kind] - KIND_ORDER[b.kind]);
}
