/**
 * "Smart drafts": a news draft written from an event in the calendar. Facts (date, venue, results,
 * schedule, track, broadcast, registration) come from the data; the parts only a person can write
 * (the story of the race, quotes) are left as [PLACEHOLDERS] that block publishing until filled.
 */
import { TIME_ZONE } from "./time";

export type DraftEvent = {
  slug: string;
  kind: "race" | "trackday" | "training" | "other";
  title_tr: string;
  title_en: string;
  starts_at: Date | string;
  venue: string;
  city: string;
  track_length_m: number | null;
  track_turns: number | null;
  laps: number | null;
  broadcast_tr: string;
  broadcast_en: string;
  stream_url: string;
  reg_open: boolean;
  reg_price: number | null;
  sessions: { kind: string; label_tr: string; label_en: string; starts_at: Date | string }[];
  results: { name: string; team: string; class: string; position: number | null; status: string; time_text: string; team_member: boolean }[];
};

export type DraftText = { category: "race" | "general" | "academy" | "team"; title_tr: string; title_en: string; excerpt_tr: string; excerpt_en: string; body_tr: string; body_en: string };

const SESSION: Record<string, [string, string]> = {
  practice: ["Serbest antrenman", "Free practice"],
  qualifying: ["Sıralama", "Qualifying"],
  sprint: ["Sprint", "Sprint"],
  warmup: ["Isınma turları", "Warm-up"],
  race: ["Yarış", "Race"],
  other: ["Seans", "Session"],
};
const STATUS: Record<string, [string, string]> = {
  dnf: ["bitiremedi (DNF)", "DNF"],
  dns: ["start almadı (DNS)", "DNS"],
  dsq: ["diskalifiye (DSQ)", "DSQ"],
};

const day = (d: Date | string, lang: "tr" | "en") =>
  new Intl.DateTimeFormat(lang === "tr" ? "tr-TR" : "en-GB", { timeZone: TIME_ZONE, day: "numeric", month: "long", year: "numeric" }).format(new Date(d));
const slot = (d: Date | string, lang: "tr" | "en") =>
  new Intl.DateTimeFormat(lang === "tr" ? "tr-TR" : "en-GB", { timeZone: TIME_ZONE, weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(d));
const place = (e: DraftEvent) => [e.venue, e.city].filter(Boolean).join(", ");

function outcome(r: DraftEvent["results"][number], lang: "tr" | "en") {
  if (r.status !== "finished" || r.position === null) return STATUS[r.status]?.[lang === "tr" ? 0 : 1] ?? "–";
  return lang === "tr" ? `${r.position}.` : `P${r.position}`;
}

const bestTeam = (e: DraftEvent) =>
  e.results.filter((r) => r.team_member && r.status === "finished" && r.position !== null).sort((a, b) => a.position! - b.position!)[0] ?? null;

function classes(e: DraftEvent) {
  const map = new Map<string, DraftEvent["results"]>();
  for (const r of e.results) map.set(r.class, [...(map.get(r.class) ?? []), r]);
  return [...map.entries()];
}

export function raceReportDraft(e: DraftEvent): DraftText {
  const best = bestTeam(e);
  const team = e.results.filter((r) => r.team_member);
  const where = place(e);
  const link = (lang: "tr" | "en") => `/${lang}/calendar/${e.slug}`;

  const title_tr = best
    ? `${e.title_tr}: ${best.name} ${best.position === 1 ? "kazandı" : best.position! <= 3 ? "podyumda" : `${best.position}. oldu`}`
    : `${e.title_tr} sonuçları`;
  const title_en = best
    ? `${e.title_en}: ${best.name} ${best.position === 1 ? "wins" : best.position! <= 3 ? "on the podium" : `finishes P${best.position}`}`
    : `${e.title_en} results`;

  const excerpt_tr =
    `${day(e.starts_at, "tr")} tarihinde ${where || "[PİST]"} pistinde yapılan ${e.title_tr} tamamlandı.` +
    (best ? ` ${best.name}${best.class ? `, ${best.class} sınıfında` : ""} ${best.position}. sırada bitirdi.` : "");
  const excerpt_en =
    `${e.title_en} at ${where || "[TRACK]"} on ${day(e.starts_at, "en")} is complete.` +
    (best ? ` ${best.name} finished P${best.position}${best.class ? ` in ${best.class}` : ""}.` : "");

  const body = (lang: "tr" | "en") => {
    const tr = lang === "tr";
    const parts: string[] = [];
    parts.push(
      tr
        ? `${e.title_tr}, ${day(e.starts_at, "tr")} tarihinde ${where || "[PİST]"} pistinde yapıldı. [HAFTA SONUNA KISA GİRİŞ: hava, pist koşulları, beklentiler].`
        : `${e.title_en} took place at ${where || "[TRACK]"} on ${day(e.starts_at, "en")}. [SHORT INTRO TO THE WEEKEND: weather, track conditions, expectations].`,
    );
    if (team.length) {
      parts.push(tr ? "## Takımımızın sonuçları" : "## Our results");
      parts.push(
        team
          .map((r) => `- **${r.name}**: ${outcome(r, lang)}${r.class ? ` (${r.class})` : ""}${r.time_text && r.status === "finished" ? ` · ${r.time_text}` : ""}`)
          .join("\n"),
      );
    }
    parts.push(tr ? "## Yarış" : "## The race");
    parts.push(tr ? "[YARIŞIN ÖZETİ: start, önemli anlar, sollamalar, son turlar]." : "[STORY OF THE RACE: start, key moments, overtakes, final laps].");
    for (const [cls, rows] of classes(e)) {
      const top = rows.filter((r) => r.status === "finished" && r.position !== null).sort((a, b) => a.position! - b.position!).slice(0, 3);
      if (!top.length) continue;
      parts.push(tr ? `## ${cls ? `${cls} — ` : ""}ilk üç` : `## ${cls ? `${cls} — ` : ""}top three`);
      parts.push(top.map((r) => `${r.position}. ${r.name}${r.team ? ` (${r.team})` : ""}${r.time_text ? ` · ${r.time_text}` : ""}`).join("\n"));
    }
    parts.push(tr ? "> [SPORCUNUN YARIŞ SONRASI SÖZLERİ]" : "> [RIDER'S QUOTE AFTER THE RACE]");
    parts.push(tr ? `Tüm sonuçlar için [etkinlik sayfasına](${link("tr")}) göz atın.` : `See the [event page](${link("en")}) for the full results.`);
    return parts.join("\n\n");
  };

  return { category: "race", title_tr, title_en, excerpt_tr, excerpt_en, body_tr: body("tr"), body_en: body("en") };
}

export function previewDraft(e: DraftEvent): DraftText {
  const where = place(e);
  const race = e.kind === "race";
  const link = (lang: "tr" | "en") => `/${lang}/calendar/${e.slug}`;
  const title_tr = e.reg_open ? `${e.title_tr}: kayıtlar açık` : race ? `${e.title_tr}: yarış haftası programı` : `${e.title_tr}: program ve bilgiler`;
  const title_en = e.reg_open ? `${e.title_en}: registration open` : race ? `${e.title_en}: race weekend schedule` : `${e.title_en}: schedule and info`;
  const excerpt_tr = `${e.title_tr} ${day(e.starts_at, "tr")} tarihinde ${where || "[PİST]"} pistinde.${e.reg_open ? " Kayıtlar açıldı; kontenjan sınırlı." : " Program, pist bilgileri ve takip etme yolları bu haberde."}`;
  const excerpt_en = `${e.title_en} is at ${where || "[TRACK]"} on ${day(e.starts_at, "en")}.${e.reg_open ? " Registration is open; places are limited." : " Schedule, track facts and how to follow it."}`;

  const body = (lang: "tr" | "en") => {
    const tr = lang === "tr";
    const parts: string[] = [];
    parts.push(
      tr
        ? `${e.title_tr}, ${day(e.starts_at, "tr")} tarihinde ${where || "[PİST]"} pistinde yapılacak. [ETKİNLİĞE KISA GİRİŞ].`
        : `${e.title_en} takes place at ${where || "[TRACK]"} on ${day(e.starts_at, "en")}. [SHORT INTRO TO THE EVENT].`,
    );
    const facts = [
      e.track_length_m ? (tr ? `${e.track_length_m.toLocaleString("tr-TR")} metre uzunluğunda` : `${e.track_length_m.toLocaleString("en-GB")} metres long`) : "",
      e.track_turns ? (tr ? `${e.track_turns} virajlı` : `${e.track_turns} turns`) : "",
    ].filter(Boolean);
    if (facts.length || e.laps) {
      parts.push(tr ? "## Pist" : "## The track");
      parts.push(
        tr
          ? `Pist ${facts.join(", ")}.${e.laps ? ` Yarış ${e.laps} tur sürecek.` : ""}`.replace("Pist .", "")
          : `The track is ${facts.join(" with ")}.${e.laps ? ` The race is ${e.laps} laps.` : ""}`.replace("The track is .", ""),
      );
    }
    if (race) {
      parts.push(tr ? "## Hedefimiz" : "## Our goal");
      parts.push(tr ? "[TAKIMIN VE SPORCULARIN HEDEFLERİ]" : "[THE TEAM'S AND RIDERS' GOALS]");
      parts.push(tr ? "> [SPORCU VEYA TAKIM MÜDÜRÜNDEN SÖZ]" : "> [QUOTE FROM A RIDER OR THE TEAM MANAGER]");
    }
    if (e.sessions.length) {
      parts.push(tr ? "## Program" : "## Schedule");
      parts.push(
        e.sessions
          .map((s) => `- ${slot(s.starts_at, lang)}: ${(tr ? s.label_tr : s.label_en) || SESSION[s.kind]?.[tr ? 0 : 1] || SESSION.other[tr ? 0 : 1]}`)
          .join("\n"),
      );
      parts.push(tr ? "Saatler Türkiye saatidir." : "Times are Turkish time (UTC+3).");
    }
    const tv = tr ? e.broadcast_tr : e.broadcast_en;
    if (tv || e.stream_url) {
      parts.push(tr ? "## Nasıl izlenir?" : "## How to watch");
      parts.push([tv, e.stream_url ? (tr ? `[Canlı yayın](${e.stream_url})` : `[Live stream](${e.stream_url})`) : ""].filter(Boolean).join(" "));
    }
    if (e.reg_open) {
      parts.push(tr ? "## Kayıt" : "## Registration");
      parts.push(
        tr
          ? `${e.reg_price ? `Katılım ücreti ${e.reg_price.toLocaleString("tr-TR")} TL. ` : "Katılım ücretsiz. "}Kayıt için [etkinlik sayfasındaki formu](${link("tr")}) doldurun.`
          : `${e.reg_price ? `The fee is ${e.reg_price.toLocaleString("en-GB")} TRY. ` : "Taking part is free. "}Register with the [form on the event page](${link("en")}).`,
      );
    } else parts.push(tr ? `Ayrıntılar [etkinlik sayfasında](${link("tr")}).` : `Details are on the [event page](${link("en")}).`);
    return parts.join("\n\n");
  };

  return { category: race ? "race" : e.kind === "training" ? "academy" : "general", title_tr, title_en, excerpt_tr, excerpt_en, body_tr: body("tr"), body_en: body("en") };
}

/** A report once the event has started (or results are in), otherwise a preview. */
export const isReport = (e: DraftEvent, now = Date.now()) => e.results.length > 0 || new Date(e.starts_at).getTime() <= now;
export const draftFromEvent = (e: DraftEvent, now = Date.now()) => (isReport(e, now) ? raceReportDraft(e) : previewDraft(e));
