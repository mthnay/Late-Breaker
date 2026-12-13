import { describe, expect, it } from "vitest";
import { ageAt, nationalityCode, teamColor, FALLBACK_TEAM_COLOR } from "@/lib/f1-teams";
import { parseJuniorLines } from "@/lib/f1-notes";
import { careerOf, seasonResultsByDriver, stintsOf, type DriverRace, type F1ResultRow, type F1Season } from "@/lib/live/f1-drivers";

const row = (season: number, round: number, pos: number | null, teamId: string, points = 0): F1ResultRow => ({
  season,
  round,
  name: `GP ${season}-${round}`,
  circuit: "Circuit",
  date: `${season}-05-0${round}`,
  pos,
  posText: pos === null ? "R" : String(pos),
  grid: 1,
  points,
  status: pos === null ? "Accident" : "Finished",
  teamId,
  teamName: teamId.toUpperCase(),
});

describe("F1 career", () => {
  it("groups consecutive seasons with one team into stints, and a return into a new stint", () => {
    const stints = stintsOf([row(2001, 1, 9, "minardi"), row(2003, 1, 3, "renault"), row(2004, 1, 1, "renault"), row(2007, 1, 2, "mclaren"), row(2008, 1, 4, "renault")]);
    expect(stints.map((s) => [s.id, s.from, s.to])).toEqual([
      ["minardi", 2001, 2001],
      ["renault", 2003, 2004],
      ["mclaren", 2007, 2007],
      ["renault", 2008, 2008],
    ]);
  });

  it("counts wins, podiums, titles (finished seasons only) and the best result", () => {
    const rows = [row(2024, 2, 1, "a", 25), row(2024, 1, 5, "a", 10), row(2025, 1, null, "a"), row(2025, 2, 3, "a", 15), row(2026, 1, 1, "b", 25)];
    const seasons: F1Season[] = [
      { season: 2024, pos: 1, points: 35, wins: 1, teams: [] },
      { season: 2025, pos: 4, points: 15, wins: 0, teams: [] },
      { season: 2026, pos: 1, points: 25, wins: 1, teams: [] },
    ];
    const c = careerOf(rows, seasons, 2, 2026);
    expect(c.starts).toBe(5);
    expect(c.wins).toBe(2);
    expect(c.podiums).toBe(3);
    expect(c.poles).toBe(2);
    expect(c.titles).toEqual([2024]); // 2026 is still running
    expect(c.firstRace).toMatchObject({ season: 2024, round: 1 });
    expect(c.firstWin).toMatchObject({ season: 2024, round: 2 });
    expect(c.lastWin).toMatchObject({ season: 2026, round: 1 });
    expect(c.bestFinish).toMatchObject({ pos: 1, count: 2 });
    expect(c.recent.map((r) => `${r.season}-${r.round}`)).toEqual(["2026-1", "2025-2", "2025-1", "2024-2", "2024-1"]);
  });

  it("handles a driver without a finish", () => {
    const c = careerOf([row(2026, 1, null, "a")], [], 0, 2026);
    expect(c.bestFinish).toBeNull();
    expect(c.firstWin).toBeNull();
  });
});

describe("F1 helpers", () => {
  it("works out the age on a given day", () => {
    const now = Date.UTC(2026, 11, 13);
    expect(ageAt("2006-08-25", now)).toBe(20);
    expect(ageAt("1985-12-14", now)).toBe(40);
    expect(ageAt("1985-12-13", now)).toBe(41);
    expect(ageAt(null, now)).toBeNull();
  });

  it("maps nationalities and team colours", () => {
    expect(nationalityCode("Monegasque")).toBe("MC");
    expect(nationalityCode("Martian")).toBe("");
    expect(teamColor("ferrari")).toMatch(/^#/);
    expect(teamColor("unknown_team")).toBe(FALLBACK_TEAM_COLOR);
  });

  it("reads the earlier-series lines", () => {
    expect(parseJuniorLines("2019 | Formula 2 | ART | 3.\n\nbroken\n2018 | F3")).toEqual([
      { year: "2019", series: "Formula 2", team: "ART", result: "3." },
      { year: "2018", series: "F3", team: "", result: "" },
    ]);
  });
});

describe("seasonResultsByDriver", () => {
  const result = (driverId: string, position: string, points = "0") =>
    ({ position, positionText: /^\d+$/.test(position) ? position : "R", points, grid: "1", laps: "50", status: "Finished", Constructor: { constructorId: "t", name: "T" }, Driver: { driverId, givenName: "A", familyName: driverId, nationality: "x" } }) as DriverRace["Results"][number];
  const race = (round: number, results: DriverRace["Results"]): DriverRace => ({
    season: "2026",
    round: String(round),
    raceName: `GP ${round}`,
    date: "2026-05-01",
    Circuit: { circuitId: "c", circuitName: "C", Location: { country: "X" } },
    Results: results,
  });

  it("groups rows per driver in round order, also when one race is split over two pages", () => {
    const out = seasonResultsByDriver([race(2, [result("a", "2")]), race(1, [result("a", "1", "25")]), race(1, [result("b", "R")])]);
    expect(out.a.map((r) => [r.round, r.pos, r.points])).toEqual([
      [1, 1, 25],
      [2, 2, 0],
    ]);
    expect(out.b).toHaveLength(1);
    expect(out.b[0].pos).toBeNull();
  });
});
