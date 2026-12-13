import { describe, expect, it } from "vitest";
import { autoBio, cleanCategory, parseSeasonLines, parseWinLines, seasonsByYear, slugify, sortMilestones, titleCase, totalsOf } from "@/lib/riders-format";

describe("riders format helpers", () => {
  it("makes URL slugs from Turkish and accented names", () => {
    expect(slugify("Toprak Razgatlıoğlu")).toBe("toprak-razgatlioglu");
    expect(slugify("Deniz Öncü")).toBe("deniz-oncu");
    expect(slugify("Álex Márquez")).toBe("alex-marquez");
  });

  it("cleans category and event names", () => {
    expect(cleanCategory("MotoGP™")).toBe("MotoGP");
    expect(titleCase("GRAND PRIX OF MALAYSIA")).toBe("Grand Prix of Malaysia");
    expect(titleCase("Gran Premio d'Italia")).toBe("Gran Premio d'Italia");
  });

  it("parses win lines and skips bad ones", () => {
    const wins = parseWinLines("2023 | Assen | WorldSBK | Race 1\nnot a line\n1800 | X | Y | Z\n2021|Portimão||\n");
    expect(wins).toHaveLength(2);
    expect(wins[0]).toMatchObject({ kind: "win", year: 2021, circuit: "Portimão", event: "Portimão" });
    expect(wins[1]).toMatchObject({ year: 2023, category: "WorldSBK", event: "Race 1" });
  });

  it("parses season lines; podiums never fewer than wins", () => {
    const seasons = parseSeasonLines("2022 | Supersport | 4 | 2 | 1\n2021 | Supersport | x | 3 | -\nfoo");
    expect(seasons.map((s) => s.season)).toEqual([2021, 2022]);
    expect(seasons[0]).toMatchObject({ wins: 0, podiums: 3, position: null });
    expect(seasons[1]).toMatchObject({ wins: 4, podiums: 4, position: 1 });
    expect(totalsOf(seasons)).toMatchObject({ wins: 4, podiums: 7, titles: 1 });
    expect(totalsOf([], parseWinLines("2020 | A | S | R\n2021 | B | S | R"))).toMatchObject({ wins: 2, podiums: 2 });
  });

  it("merges seasons per year and fills gap years", () => {
    const rows = seasonsByYear([
      { season: 2019, category: "Moto3", constructor: "", starts: 5, wins: 1, podiums: 2, poles: 0, points: 50, position: 9 },
      { season: 2019, category: "Moto2", constructor: "", starts: 3, wins: 0, podiums: 1, poles: 0, points: 10, position: 20 },
      { season: 2021, category: "Moto2", constructor: "", starts: 18, wins: 3, podiums: 6, poles: 1, points: 200, position: 1 },
    ]);
    expect(rows.map((r) => [r.season, r.wins, r.podiums, r.title])).toEqual([
      [2019, 1, 3, false],
      [2020, 0, 0, false],
      [2021, 3, 6, true],
    ]);
  });

  it("orders milestones by year, then debut before podium before win", () => {
    const m = (kind: Parameters<typeof sortMilestones>[0][number]["kind"], year: number) => ({ kind, year, category: "", event: "", circuit: "", country: "" });
    expect(sortMilestones([m("title", 2010), m("first_win", 2010), m("first_gp", 2010), m("first_podium", 2008)]).map((x) => x.kind)).toEqual([
      "first_podium",
      "first_gp",
      "first_win",
      "title",
    ]);
  });

  it("writes a factual bio from the numbers", () => {
    const facts = {
      name: "Test Rider",
      countryName: "Türkiye",
      birthDate: "2000-05-01",
      birthPlace: "İzmir",
      startYear: 2018,
      firstGp: { kind: "first_gp" as const, year: 2018, category: "Moto3", event: "", circuit: "", country: "" },
      totals: { starts: 50, wins: 3, podiums: 9, poles: 2, titles: 1 },
      titleYears: [{ year: 2021, category: "Moto2" }],
      bestPosition: 1,
      worldTitles: true,
      current: { season: 2027, team: "Team X", category: "MotoGP", number: 12 },
    };
    const tr = autoBio("tr", facts);
    expect(tr).toContain("2000 yılında doğdu (doğum yeri: İzmir, Türkiye)");
    expect(tr).toContain("50 yarışta 3 galibiyet, 9 podyum ve 2 pole");
    expect(tr).toContain("1 kez dünya şampiyonu oldu (2021 Moto2)");
    expect(tr).toContain("12 numarayla");
    const en = autoBio("en", { ...facts, totals: { starts: 10, wins: 0, podiums: 1, poles: 0, titles: 0 }, titleYears: [], bestPosition: 4 });
    expect(en).toContain("no Grand Prix win yet");
    expect(en).toContain("Best championship finish: 4th.");
    expect(autoBio("tr", { ...facts, worldTitles: false })).toContain("1 kez şampiyon oldu (2021 Moto2)");
  });
});
