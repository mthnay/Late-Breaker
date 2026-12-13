import { describe, expect, it } from "vitest";
import { pickWeighted, runsOn, todayIstanbul } from "@/lib/ads";

describe("ads", () => {
  it("runs between the start and end day, both inclusive", () => {
    const ad = { starts_on: "2027-03-01", ends_on: "2027-03-31" };
    expect(runsOn(ad, "2027-02-28")).toBe(false);
    expect(runsOn(ad, "2027-03-01")).toBe(true);
    expect(runsOn(ad, "2027-03-31")).toBe(true);
    expect(runsOn(ad, "2027-04-01")).toBe(false);
    expect(runsOn({ starts_on: null, ends_on: null }, "2030-01-01")).toBe(true);
  });

  it("uses the Istanbul date (UTC+3)", () => {
    expect(todayIstanbul(new Date("2027-03-31T21:30:00Z"))).toBe("2027-04-01");
    expect(todayIstanbul(new Date("2027-03-31T20:30:00Z"))).toBe("2027-03-31");
  });

  it("shares shows by weight", () => {
    const items = [{ id: 1, weight: 1 }, { id: 2, weight: 3 }];
    expect(pickWeighted(items, 0)?.id).toBe(1);
    expect(pickWeighted(items, 0.24)?.id).toBe(1);
    expect(pickWeighted(items, 0.26)?.id).toBe(2);
    expect(pickWeighted(items, 0.999)?.id).toBe(2);
    expect(pickWeighted([], 0.5)).toBeNull();
  });
});
