import { describe, expect, it } from "vitest";
import {
  monthDayIstanbul,
  onThisDay,
  type Birthday,
  type HistoryWin,
} from "@/lib/live/f1-history";
import { parseVideo } from "@/lib/video";
import { fillLegal, parseLegalBody } from "@/lib/legal-format";
import { formatAnswers, parseAnswers, parsePoints, quizResult, type Quiz } from "@/lib/quiz";
import { parseMatchWords, seriesOf, type Series } from "@/lib/series-format";

const win = (date: string, driver = "X"): HistoryWin => ({
  date,
  season: Number(date.slice(0, 4)),
  name: "GP",
  circuitId: "c",
  driverId: driver,
  driver,
  team: "T",
});
const bday = (dob: string): Birthday => ({
  id: dob,
  name: "B",
  dob,
  nationality: "Turkish",
});

describe("on this day", () => {
  it("uses the Istanbul calendar day", () => {
    // 22:30 UTC on 1 March is already 2 March in Istanbul (UTC+3).
    expect(monthDayIstanbul(Date.UTC(2026, 2, 1, 22, 30))).toBe("03-02");
  });

  it("returns today's past wins, newest first, ignoring the current season", () => {
    const now = Date.UTC(2026, 6, 5, 9);
    const r = onThisDay(
      [
        win("1990-07-05"),
        win("2010-07-05"),
        win("2026-07-05"),
        win("2001-07-06"),
      ],
      [bday("1985-07-05")],
      now,
      2026,
    );
    expect(r.isToday).toBe(true);
    expect(r.wins.map((w) => w.season)).toEqual([2010, 1990]);
    expect(r.birthdays).toHaveLength(1);
  });

  it("falls forward to the next day with a race, without birthdays", () => {
    const now = Date.UTC(2026, 6, 5, 9);
    const r = onThisDay([win("2001-07-08")], [bday("1985-07-08")], now, 2026);
    expect(r).toMatchObject({ day: "07-08", isToday: false, birthdays: [] });
    expect(r.wins).toHaveLength(1);
  });
});

describe("video links", () => {
  it("marks YouTube Shorts as vertical", () => {
    const v = parseVideo("https://www.youtube.com/shorts/abcdefghijk");
    expect(v).toMatchObject({
      provider: "youtube",
      id: "abcdefghijk",
      vertical: true,
    });
  });

  it("embeds Instagram reels and posts", () => {
    expect(
      parseVideo("https://www.instagram.com/reel/Cxyz123/?igsh=1"),
    ).toMatchObject({
      provider: "instagram",
      embed: "https://www.instagram.com/reel/Cxyz123/embed/",
      vertical: true,
    });
    expect(parseVideo("https://instagram.com/p/AbC_9/")?.embed).toBe(
      "https://www.instagram.com/p/AbC_9/embed/",
    );
  });

  it("rejects other Instagram pages", () => {
    expect(parseVideo("https://www.instagram.com/someprofile/")).toBeNull();
  });
});

describe("which F1 driver are you", () => {
  const quiz: Quiz = {
    drivers: [
      { id: "fast", name: "Fast", team: "ferrari", profile: { attack: 3, grit: 1 }, blurb: { tr: "", en: "" } },
      { id: "calm", name: "Calm", team: "mclaren", profile: { cool: 3, craft: 1 }, blurb: { tr: "", en: "" } },
    ],
    questions: [
      {
        q: { tr: "?", en: "?" },
        answers: [
          { text: { tr: "a", en: "a" }, points: { attack: 2 } },
          { text: { tr: "b", en: "b" }, points: { cool: 2 } },
        ],
      },
      {
        q: { tr: "?", en: "?" },
        answers: [
          { text: { tr: "a", en: "a" }, points: { grit: 2 } },
          { text: { tr: "b", en: "b" }, points: { craft: 2 } },
        ],
      },
    ],
  };

  it("picks the driver whose profile matches the answers", () => {
    expect(quizResult(quiz, [0, 0])?.id).toBe("fast");
    expect(quizResult(quiz, [1, 1])?.id).toBe("calm");
    expect(quizResult({ drivers: [], questions: quiz.questions }, [0, 0])).toBeUndefined();
  });

  it("reads and writes the admin text formats", () => {
    expect(parsePoints("attack:3, grit 2")).toEqual({ attack: 3, grit: 2 });
    expect(parsePoints("speed:3")).toBeNull();
    expect(parsePoints("attack:9")).toBeNull();
    const text = "İçeriden dalarım | Dive down the inside | attack:2, grit:1\nTemiz geçerim | Keep it clean | cool:2";
    const parsed = parseAnswers(text);
    expect(parsed).toEqual({
      answers: [
        { tr: "İçeriden dalarım", en: "Dive down the inside", points: { attack: 2, grit: 1 } },
        { tr: "Temiz geçerim", en: "Keep it clean", points: { cool: 2 } },
      ],
    });
    if ("answers" in parsed) expect(formatAnswers(parsed.answers)).toBe(text);
    expect("error" in parseAnswers("Tek | One | cool:1")).toBe(true);
    expect("error" in parseAnswers("Eksik | | cool:1\nİki | Two | cool:1")).toBe(true);
  });
});

describe("series of an athlete", () => {
  const word = (slug: string, match: string[]): Series => ({ slug, name: { tr: slug, en: slug }, short: slug, color: "#000", match, blurb: { tr: "", en: "" } });
  const list = [
    word("f1", ["formula 1", "f1"]),
    word("rally", ["ralli", "rally", "wrc", "wrc2", "wrc3"]),
    word("motogp", ["motogp"]),
    word("moto2", ["moto2"]),
    word("worldsbk", ["worldsbk", "superbike", "supersport", "wsbk", "wssp"]),
  ];

  it("finds the series from free text", () => {
    expect(seriesOf(list, "Türkiye Ralli Şampiyonası")?.slug).toBe("rally");
    expect(seriesOf(list, "WRC2")?.slug).toBe("rally");
    expect(seriesOf(list, "FIA WRC")?.slug).toBe("rally");
    expect(seriesOf(list, "Moto2")?.slug).toBe("moto2");
    expect(seriesOf(list, "MotoGP")?.slug).toBe("motogp");
    expect(seriesOf(list, "WorldSSP · Supersport")?.slug).toBe("worldsbk");
    expect(seriesOf(list, "Formula 1")?.slug).toBe("f1");
    expect(seriesOf(list, "F1 Academy")?.slug).toBe("f1");
    expect(seriesOf(list, "Formula 4")).toBeUndefined();
  });

  it("cleans the match words typed in the panel", () => {
    expect(parseMatchWords("Ralli, rally,\n WRC, ralli, ")).toEqual(["ralli", "rally", "wrc"]);
  });
});

describe("legal pages", () => {
  it("fills the settings and drops optional parts without a value", () => {
    const text = "Veri sorumlusu {company}[[ ({address})]].[[ E-posta: {email}.]]";
    expect(fillLegal(text, { company: "LB", address: "İstanbul", email: "a@b.c" })).toBe("Veri sorumlusu LB (İstanbul). E-posta: a@b.c.");
    expect(fillLegal(text, { company: "LB", address: "", email: "" })).toBe("Veri sorumlusu LB.");
  });

  it("splits the body into headed sections with paragraphs and lists", () => {
    const body = "## 1. Başlık\n\nBir paragraf.\n\n- madde bir\n- madde iki\n\n## 2. İkinci\nHemen altta metin.";
    expect(parseLegalBody(body)).toEqual([
      { heading: "1. Başlık", paragraphs: ["Bir paragraf."], items: ["madde bir", "madde iki"] },
      { heading: "2. İkinci", paragraphs: ["Hemen altta metin."] },
    ]);
  });
});
