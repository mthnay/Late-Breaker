import { describe, expect, it } from "vitest";
import { highlightsOf, lapMs, toQualiRows, toWeekendRows, type RaceWeekend } from "@/lib/live/f1-weekend";

const d = (id: string) => ({ driverId: id, code: id.slice(0, 3).toUpperCase(), givenName: "A", familyName: id });
const c = (id: string) => ({ constructorId: id, name: id });
const res = (id: string, pos: string, grid: number, laps: number, millis?: number, fl?: [string, string]) => ({
  position: pos,
  positionText: pos,
  points: "0",
  grid: String(grid),
  laps: String(laps),
  status: millis ? "Finished" : "Lapped",
  Driver: d(id),
  Constructor: c("team"),
  ...(millis ? { Time: { millis: String(millis), time: "x" } } : {}),
  ...(fl ? { FastestLap: { rank: fl[0], lap: "10", Time: { time: fl[1] } } } : {}),
});

describe("F1 race week", () => {
  it("reads lap times", () => {
    expect(lapMs("1:27.335")).toBe(87_335);
    expect(lapMs("59.9")).toBe(59_900);
    expect(lapMs("")).toBeNull();
    expect(lapMs("+1 Lap")).toBeNull();
  });

  it("gives gaps only on the winner's lap and counts laps down", () => {
    const rows = toWeekendRows([
      res("ver", "1", 4, 58, 5_256_635, ["1", "1:27.335"]),
      res("pia", "2", 5, 58, 5_258_307, ["2", "1:28.070"]),
      { ...res("sai", "3", 15, 57, 5_200_000), Time: { millis: "5200000", time: "+25.512" } },
      { ...res("bot", "R", 20, 30), positionText: "R", status: "Retired" },
    ]);
    expect(rows[1].gap).toBeCloseTo(1.672, 3);
    expect(rows[2].gap).toBeNull();
    expect(rows[2].lapsDown).toBe(1);
    expect(rows[3].pos).toBeNull();
    expect(rows[3].lapsDown).toBe(0);
    expect(rows[0].fastest?.ms).toBe(87_335);
  });

  it("measures qualifying gaps to pole from the last session each driver reached", () => {
    const q = toQualiRows([
      { position: "1", Driver: d("had"), Constructor: c("rb"), Q1: "1:24.544", Q2: "1:24.110", Q3: "1:23.956" },
      { position: "16", Driver: d("bor"), Constructor: c("audi"), Q1: "1:25.476" },
    ]);
    expect(q[0].gap).toBe(0);
    expect(q[1].gap).toBeCloseTo(1.52, 3);
  });

  it("finds the talking points", () => {
    const results = toWeekendRows([
      res("ver", "1", 4, 58, 5_256_635, ["2", "1:27.500"]),
      res("pia", "2", 1, 58, 5_258_307, ["1", "1:27.335"]),
      res("bea", "3", 14, 58, 5_260_000),
      { ...res("bot", "R", 20, 30), positionText: "R", status: "Retired" },
    ]);
    const w: RaceWeekend = {
      season: 2026, round: 1, name: "GP", circuit: "C", circuitId: "c", place: "P", date: "2026-03-01T05:00:00Z",
      results, sprint: [], qualifying: toQualiRows([{ position: "1", Driver: d("pia"), Constructor: c("team"), Q1: "1:20.000" }]), leader: null,
    };
    const h = highlightsOf(w);
    expect(h.winner?.driverId).toBe("ver");
    expect(h.margin).toBeCloseTo(1.672, 3);
    expect(h.poleFinish?.pos).toBe(2);
    expect(h.climber).toMatchObject({ gained: 11 });
    expect(h.climber?.row.driverId).toBe("bea");
    expect(h.fastest?.driverId).toBe("pia");
    expect(h.retired.map((r) => r.driverId)).toEqual(["bot"]);
  });
});
