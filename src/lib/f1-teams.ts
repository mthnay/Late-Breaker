/**
 * Formula 1 team colours and nationality codes. Plain data, safe in client components.
 * Colours only: no team names beyond what the data source gives, and no logos (they are trademarks).
 */

/** Approximate livery colour per Jolpica constructorId, used for accents. Unknown (older) teams get the site red. */
export const TEAM_COLORS: Record<string, string> = {
  alpine: "#0093CC",
  aston_martin: "#229971",
  audi: "#E10600",
  cadillac: "#B5B5B8",
  ferrari: "#E8002D",
  haas: "#B6BABD",
  mclaren: "#FF8000",
  mercedes: "#27F4D2",
  rb: "#6692FF",
  red_bull: "#3671C6",
  williams: "#64C4FF",
  sauber: "#52E252",
  alphatauri: "#5E8FAA",
  alfa: "#C92D4B",
  racing_point: "#F596C8",
  renault: "#FFF500",
  toro_rosso: "#469BFF",
  force_india: "#F596C8",
};

export const FALLBACK_TEAM_COLOR = "#e10600";
export const teamColor = (id: string | null | undefined) => (id && TEAM_COLORS[id]) || FALLBACK_TEAM_COLOR;

/** Jolpica nationality (a demonym) → ISO 3166 code, for flags and country names. */
const NATIONALITY: Record<string, string> = {
  American: "US", Argentine: "AR", Argentinian: "AR", Australian: "AU", Austrian: "AT", Belgian: "BE", Brazilian: "BR",
  British: "GB", Canadian: "CA", Chilean: "CL", Chinese: "CN", Colombian: "CO", Czech: "CZ", Danish: "DK", Dutch: "NL",
  Estonian: "EE", Finnish: "FI", French: "FR", German: "DE", Hungarian: "HU", Indian: "IN", Indonesian: "ID", Irish: "IE",
  Israeli: "IL", Italian: "IT", Japanese: "JP", Liechtensteiner: "LI", Malaysian: "MY", Mexican: "MX", Monegasque: "MC",
  "New Zealander": "NZ", Polish: "PL", Portuguese: "PT", Russian: "RU", "South African": "ZA", Spanish: "ES",
  Swedish: "SE", Swiss: "CH", Thai: "TH", Turkish: "TR", Uruguayan: "UY", Venezuelan: "VE",
};

export const nationalityCode = (nationality: string) => NATIONALITY[nationality] ?? "";

/** Whole years between a YYYY-MM-DD birth date and `now`. */
export function ageAt(dob: string | null, now: number) {
  if (!dob) return null;
  const [y, m, d] = dob.split("-").map(Number);
  const today = new Date(now);
  let age = today.getUTCFullYear() - y;
  if (today.getUTCMonth() + 1 < m || (today.getUTCMonth() + 1 === m && today.getUTCDate() < d)) age--;
  return age;
}

/**
 * Teams a visitor can pick as "their" team (the current grid). `deep` is the livery colour darkened
 * until white text on it has at least 4.5:1 contrast (buttons, badges); `accent` is the bright one.
 * `words` find the team in headlines.
 */
export const PICKABLE_TEAMS: { id: string; name: string; accent: string; deep: string; words: string[] }[] = [
  { id: "alpine", name: "Alpine", accent: "#0093CC", deep: "#007EAF", words: ["alpine"] },
  { id: "aston_martin", name: "Aston Martin", accent: "#229971", deep: "#1D8663", words: ["aston martin"] },
  { id: "audi", name: "Audi", accent: "#E10600", deep: "#E10600", words: ["audi"] },
  { id: "cadillac", name: "Cadillac", accent: "#B5B5B8", deep: "#737375", words: ["cadillac"] },
  { id: "ferrari", name: "Ferrari", accent: "#E8002D", deep: "#E8002D", words: ["ferrari"] },
  { id: "haas", name: "Haas", accent: "#B6BABD", deep: "#747778", words: ["haas"] },
  { id: "mclaren", name: "McLaren", accent: "#FF8000", deep: "#B75C00", words: ["mclaren"] },
  { id: "mercedes", name: "Mercedes", accent: "#27F4D2", deep: "#158371", words: ["mercedes"] },
  { id: "rb", name: "Racing Bulls", accent: "#6692FF", deep: "#4F71C6", words: ["racing bulls", "vcarb"] },
  { id: "red_bull", name: "Red Bull", accent: "#3671C6", deep: "#3671C6", words: ["red bull"] },
  { id: "williams", name: "Williams", accent: "#64C4FF", deep: "#3D799E", words: ["williams"] },
];

export const TEAM_STORAGE_KEY = "lb-team";

/** Colour from a constructor's display name ("Red Bull", "RB F1 Team", "Haas F1 Team"), for data that has no id. */
export function teamColorByName(name: string | null | undefined) {
  const key = (name ?? "").toLowerCase().replace(/[^a-z]+/g, "_");
  if (!key) return FALLBACK_TEAM_COLOR;
  if (key === "rb" || key.startsWith("rb_") || key.startsWith("racing_bulls")) return TEAM_COLORS.rb;
  const id = Object.keys(TEAM_COLORS)
    .filter((k) => k.length > 2)
    .sort((a, b) => b.length - a.length)
    .find((k) => key.includes(k));
  return teamColor(id);
}
