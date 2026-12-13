import { describe, expect, it } from "vitest";
import {
  monthDayIstanbul,
  onThisDay,
  type Birthday,
  type HistoryWin,
} from "@/lib/live/f1-history";
import { parseVideo } from "@/lib/video";
import { QUIZ_DRIVERS, QUIZ_QUESTIONS, quizResult } from "@/content/quiz";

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
  it("every driver is someone's result, and every answer set gives one", () => {
    const n = QUIZ_QUESTIONS.length;
    const seen = new Set<string>();
    for (let x = 0; x < 4 ** n; x++) {
      seen.add(
        quizResult(
          Array.from({ length: n }, (_, i) => Math.floor(x / 4 ** i) % 4),
        ).id,
      );
    }
    expect([...seen].sort()).toEqual(QUIZ_DRIVERS.map((d) => d.id).sort());
  });

  it("all questions have four answers in both languages", () => {
    for (const q of QUIZ_QUESTIONS) {
      expect(q.answers).toHaveLength(4);
      for (const a of q.answers) expect(a.text.tr && a.text.en).toBeTruthy();
    }
  });
});

describe("series of an athlete", () => {
  it("finds the series from free text", async () => {
    const { seriesOf } = await import("@/content/series");
    expect(seriesOf("Türkiye Ralli Şampiyonası")?.slug).toBe("rally");
    expect(seriesOf("WRC2")?.slug).toBe("rally");
    expect(seriesOf("FIA WRC")?.slug).toBe("rally");
    expect(seriesOf("Moto2")?.slug).toBe("moto2");
    expect(seriesOf("MotoGP")?.slug).toBe("motogp");
    expect(seriesOf("WorldSSP · Supersport")?.slug).toBe("worldsbk");
    expect(seriesOf("Formula 1")?.slug).toBe("f1");
    expect(seriesOf("F1 Academy")?.slug).toBe("f1");
    expect(seriesOf("Formula 4")).toBeUndefined();
  });
});
