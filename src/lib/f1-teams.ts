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
 * Teams a visitor can pick as "their" team (the current grid), in livery colours:
 * `deep` is the main livery colour, darkened where needed so white text on it stays readable (banners, buttons);
 * `accent` is a brighter shade of it (hover states, the car); `second` is the livery's second colour, used for
 * highlight text on the dark pages (section labels). `words` find the team in headlines.
 */
export const PICKABLE_TEAMS: { id: string; name: string; deep: string; accent: string; second: string; words: string[] }[] = [
  { id: "alpine", name: "Alpine", deep: "#0059B3", accent: "#1F7FE0", second: "#FF87BC", words: ["alpine"] },
  { id: "aston_martin", name: "Aston Martin", deep: "#00594F", accent: "#00806F", second: "#CEDC00", words: ["aston martin"] },
  { id: "audi", name: "Audi", deep: "#BB0A30", accent: "#DA1A45", second: "#C9CCD1", words: ["audi"] },
  { id: "cadillac", name: "Cadillac", deep: "#45474D", accent: "#6A6C73", second: "#D9DADC", words: ["cadillac"] },
  { id: "ferrari", name: "Ferrari", deep: "#D40000", accent: "#F01414", second: "#FFD100", words: ["ferrari"] },
  { id: "haas", name: "Haas", deep: "#C8102E", accent: "#E0283F", second: "#B6BABD", words: ["haas"] },
  { id: "mclaren", name: "McLaren", deep: "#D76500", accent: "#FF8000", second: "#FF8000", words: ["mclaren"] },
  { id: "mercedes", name: "Mercedes", deep: "#00786C", accent: "#00A19B", second: "#00D2BE", words: ["mercedes"] },
  { id: "rb", name: "Racing Bulls", deep: "#1634CB", accent: "#3B5BFF", second: "#FF4655", words: ["racing bulls", "vcarb"] },
  { id: "red_bull", name: "Red Bull", deep: "#223F95", accent: "#2F56C4", second: "#FFC906", words: ["red bull"] },
  { id: "williams", name: "Williams", deep: "#0B4AA6", accent: "#1F6FD6", second: "#00A3E0", words: ["williams"] },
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
