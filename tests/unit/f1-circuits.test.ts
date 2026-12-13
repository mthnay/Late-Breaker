import { describe, expect, it } from "vitest";
import { CIRCUIT_SHAPES } from "@/content/circuits";
import { parseHotspots } from "@/lib/f1-notes";
import { circuitStats, type CircuitWin } from "@/lib/live/f1-circuits";
import { pathPoints, pointAlong } from "@/lib/track-path";

const win = (season: number, driverId: string, teamId: string, grid: number): CircuitWin => ({
  season, round: 1, name: "GP", date: `${season}-06-01`, driverId, driver: driverId.toUpperCase(), teamId, team: teamId.toUpperCase(), grid,
});

describe("F1 circuits", () => {
  it("walks along a closed track outline", () => {
    const square = "M0 0L100 0L100 100L0 100Z";
    expect(pathPoints(square)).toHaveLength(4);
    expect(pointAlong(square, 0)).toEqual({ x: 0, y: 0 });
    expect(pointAlong(square, 0.125)).toEqual({ x: 50, y: 0 });
    expect(pointAlong(square, 0.5)).toEqual({ x: 100, y: 100 });
    expect(pointAlong(square, 0.875)).toEqual({ x: 0, y: 50 });
    expect(pointAlong(square, 1)).toEqual({ x: 0, y: 0 });
  });

  it("has outlines for the current calendar and Istanbul", () => {
    for (const id of ["istanbul", "monza", "monaco", "madring", "yas_marina"]) {
      expect(CIRCUIT_SHAPES[id]?.path, id).toMatch(/^M[\d.]+ [\d.]+L/);
    }
  });

  it("counts winners, teams, wins from pole and the win from furthest back", () => {
    const s = circuitStats([win(1999, "a", "x", 1), win(2005, "b", "y", 1), win(2006, "b", "y", 6), win(2007, "c", "x", 0), win(2008, "a", "y", 2)]);
    expect(s).toMatchObject({ races: 5, first: 1999, last: 2008, fromPole: 2 });
    expect(s.topDrivers.map((d) => [d.id, d.wins])).toEqual([["a", 2], ["b", 2], ["c", 1]]);
    expect(s.topTeams[0]).toMatchObject({ id: "y", wins: 3 });
    expect(s.lowestGrid?.grid).toBe(6);
  });

  it("reads hot spot lines and rejects bad positions", () => {
    expect(parseHotspots("T8 | 38 | uzun viraj | long corner\nT1 | 120 | x\nnope\nT12 | 5.5 | fren")).toEqual([
      { name: "T8", at: 38, tr: "uzun viraj", en: "long corner" },
      { name: "T12", at: 5.5, tr: "fren", en: "" },
    ]);
  });
});
