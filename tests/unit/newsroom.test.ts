import { describe, expect, it } from "vitest";
import { draftFromEvent, isReport, previewDraft, raceReportDraft, type DraftEvent } from "@/lib/post-drafts";
import { blocking, checkPost, findPlaceholders, parseInline, parseRich, plainText, readingMinutes, safeHref, wordCount, type PostDraft } from "@/lib/post-format";
import { slugify } from "@/lib/riders-format";

describe("news formatting", () => {
  it("parses subheadings, lists, quotes and paragraphs", () => {
    const blocks = parseRich("İlk paragraf\nikinci satır\n\n## Ara başlık\nDevamı\n\n- bir\n- iki\n\n1. ilk\n2. ikinci\n\n> söz");
    expect(blocks.map((b) => b.t)).toEqual(["p", "h", "p", "ul", "ol", "quote"]);
    expect(blocks[0]).toMatchObject({ t: "p", lines: [[{ t: "text", text: "İlk paragraf" }], [{ t: "text", text: "ikinci satır" }]] });
    expect(blocks[1]).toEqual({ t: "h", text: "Ara başlık" });
  });

  it("keeps old plain-text posts as paragraphs", () => {
    expect(parseRich("Bir.\n\nİki.").map((b) => b.t)).toEqual(["p", "p"]);
  });

  it("parses bold and safe links only", () => {
    expect(parseInline("a **kalın** [site](/tr/calendar) b")).toEqual([
      { t: "text", text: "a " },
      { t: "bold", text: "kalın" },
      { t: "text", text: " " },
      { t: "link", text: "site", href: "/tr/calendar" },
      { t: "text", text: " b" },
    ]);
    expect(parseInline("[x](javascript:alert(1))")).toEqual([{ t: "text", text: "[x](javascript:alert(1))" }]);
    expect(safeHref("//evil.example")).toBeNull();
    expect(safeHref("https://example.com/a?b=1")).toBe("https://example.com/a?b=1");
  });

  it("counts words without formatting marks", () => {
    expect(plainText("## Başlık\n- **kalın** [bağlantı](https://x.y)")).toBe("Başlık\nkalın bağlantı");
    expect(wordCount("Toprak'ın 2. sırası, harika!")).toBe(4);
    expect(readingMinutes(0)).toBe(1);
    expect(readingMinutes(600)).toBe(3);
  });

  it("finds template placeholders but not links or short brackets", () => {
    expect(findPlaceholders("[PİLOT ADI] kazandı, [SIRA]. oldu [bağlantı](/tr) [A] [PİLOT ADI]")).toEqual(["[PİLOT ADI]", "[SIRA]"]);
    expect(findPlaceholders("[METİN](https://x.y)")).toEqual([]);
  });

  it("slugs drop apostrophes", () => {
    expect(slugify("Körfez Pisti'nde iki podyum")).toBe("korfez-pistinde-iki-podyum");
  });
});

const good: PostDraft = {
  slug: "korfez-podyum",
  category: "race",
  published_at: "2026-12-01T10:00:00.000Z",
  image_id: "abc",
  video_url: "",
  title_tr: "Körfez Pisti'nde iki sporcumuz podyuma çıktı",
  title_en: "Two of our riders on the podium at Körfez",
  excerpt_tr: "Hafta sonu yapılan yarışta sporcularımız ikinci ve üçüncü sırayı alarak sezonun en iyi sonucunu aldı.",
  excerpt_en: "Our riders finished second and third this weekend, the team's best result of the season so far.",
  body_tr: Array(4).fill("Yarış zorlu geçti. ".repeat(10)).join("\n\n"),
  body_en: Array(4).fill("The race was tough. ".repeat(10)).join("\n\n"),
};
const now = Date.parse("2026-12-13T10:00:00Z");

describe("pre-publish checks", () => {
  it("passes a complete post", () => {
    const checks = checkPost(good, { now });
    expect(blocking(checks)).toEqual([]);
    expect(checks.filter((c) => c.level === "warn")).toEqual([]);
  });

  it("blocks missing pieces and unfilled placeholders", () => {
    const checks = checkPost({ ...good, title_en: "", excerpt_tr: "", body_tr: "[PİLOT ADI] kazandı.", slug: "Kötü Slug" }, { now });
    expect(blocking(checks).map((c) => c.id).sort()).toEqual(["excerpt_tr", "placeholders_tr", "slug", "title_en"]);
    expect(checks.find((c) => c.id === "placeholders_tr")?.field).toBe("body_tr");
  });

  it("warns about style issues", () => {
    const checks = checkPost({ ...good, title_tr: "ŞAMPİYONLUK GELDİ ARTIK!!", image_id: null, body_en: "Short." }, { now, duplicateTitle: "Eski haber" });
    const ids = checks.filter((c) => c.level === "warn").map((c) => c.id);
    expect(ids).toEqual(expect.arrayContaining(["title_tr_caps", "title_tr_punct", "image", "body_en_short", "body_balance", "duplicate"]));
    expect(blocking(checks)).toEqual([]);
  });

  it("notes scheduled posts and rejects bad video links", () => {
    const checks = checkPost({ ...good, published_at: "2026-12-20T10:00:00.000Z", video_url: "https://example.com/v" }, { now });
    expect(checks.find((c) => c.id === "date")).toMatchObject({ level: "ok" });
    expect(blocking(checks).map((c) => c.id)).toEqual(["video"]);
  });
});

const event: DraftEvent = {
  slug: "korfez-1",
  kind: "race",
  title_tr: "Körfez 1. Ayak",
  title_en: "Körfez Round 1",
  starts_at: "2026-12-06T09:00:00Z",
  venue: "Körfez Pisti",
  city: "Kocaeli",
  track_length_m: 2100,
  track_turns: 12,
  laps: 15,
  broadcast_tr: "",
  broadcast_en: "",
  stream_url: "",
  reg_open: false,
  reg_price: null,
  sessions: [{ kind: "race", label_tr: "", label_en: "", starts_at: "2026-12-06T11:00:00Z" }],
  results: [
    { name: "Ali Yılmaz", team: "Rakip", class: "Supersport", position: 1, status: "finished", time_text: "20:01.2", team_member: false },
    { name: "Ece Kaya", team: "Late Breaker", class: "Supersport", position: 2, status: "finished", time_text: "+1.2", team_member: true },
    { name: "Can Demir", team: "Late Breaker", class: "Supersport", position: null, status: "dnf", time_text: "", team_member: true },
  ],
};

describe("drafts from the calendar", () => {
  it("writes a race report from the results", () => {
    const d = raceReportDraft(event);
    expect(d.title_tr).toBe("Körfez 1. Ayak: Ece Kaya podyumda");
    expect(d.title_en).toBe("Körfez Round 1: Ece Kaya on the podium");
    expect(d.body_tr).toContain("- **Ece Kaya**: 2. (Supersport)");
    expect(d.body_tr).toContain("- **Can Demir**: bitiremedi (DNF)");
    expect(d.body_tr).toContain("1. Ali Yılmaz (Rakip)");
    expect(d.body_tr).toContain("(/tr/calendar/korfez-1)");
    // What only a person can write stays a placeholder, so it cannot be published as is.
    expect(blocking(checkPost({ ...d, slug: "x", published_at: "2026-12-06T12:00:00Z", image_id: "a", video_url: "" }, { now }))).not.toEqual([]);
  });

  it("writes a preview for an upcoming event and a report once it has started", () => {
    const upcoming = { ...event, starts_at: "2026-12-20T09:00:00Z", results: [] };
    expect(isReport(upcoming, now)).toBe(false);
    expect(draftFromEvent(upcoming, now).title_tr).toBe(previewDraft(upcoming).title_tr);
    expect(previewDraft(upcoming).body_tr).toContain("2.100");
    const pastNoResults = { ...event, results: [] };
    expect(isReport(pastNoResults, now)).toBe(true);
    expect(draftFromEvent(pastNoResults, now).title_tr).toBe("Körfez 1. Ayak sonuçları");
  });
});
