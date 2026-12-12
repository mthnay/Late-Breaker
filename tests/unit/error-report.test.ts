import { beforeEach, describe, expect, it } from "vitest";
import { isControlFlow, MAX_PER_HOUR, resetAlertThrottle, SAME_ERROR_MINUTES, shouldAlert } from "@/lib/error-report";

describe("error alerts", () => {
  beforeEach(() => resetAlertThrottle());

  it("ignores Next.js control-flow errors", () => {
    expect(isControlFlow(Object.assign(new Error("x"), { digest: "NEXT_REDIRECT;replace;/tr;307;" }))).toBe(true);
    expect(isControlFlow(Object.assign(new Error("x"), { digest: "NEXT_HTTP_ERROR_FALLBACK;404" }))).toBe(true);
    expect(isControlFlow(Object.assign(new Error("x"), { digest: "123456" }))).toBe(false);
    expect(isControlFlow(new Error("db down"))).toBe(false);
  });

  it("sends the same error once per window", () => {
    const t = 1_000_000_000;
    expect(shouldAlert("a", t)).toBe(true);
    expect(shouldAlert("a", t + 60_000)).toBe(false);
    expect(shouldAlert("b", t + 60_000)).toBe(true);
    expect(shouldAlert("a", t + SAME_ERROR_MINUTES * 60_000)).toBe(true);
  });

  it("caps alerts per hour", () => {
    const t = 2_000_000_000;
    for (let i = 0; i < MAX_PER_HOUR; i++) expect(shouldAlert(`e${i}`, t + i)).toBe(true);
    expect(shouldAlert("one-more", t + 100)).toBe(false);
    expect(shouldAlert("one-more", t + 3_600_000)).toBe(true);
  });
});
