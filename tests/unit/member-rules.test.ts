import { describe, expect, it } from "vitest";
import { memberPasswordProblem, normEmail, safeNext, validEmail } from "@/lib/member-rules";

describe("member rules", () => {
  it("normalises and checks e-mail addresses", () => {
    expect(normEmail("  Ali@Example.COM ")).toBe("ali@example.com");
    expect(validEmail("ali@example.com")).toBe(true);
    expect(validEmail("ali@example")).toBe(false);
    expect(validEmail("ali example@x.com")).toBe(false);
    expect(validEmail(`${"a".repeat(250)}@x.com`)).toBe(false);
  });

  it("rejects weak passwords", () => {
    expect(memberPasswordProblem("kisa", "ali@x.com")).toBe("short");
    expect(memberPasswordProblem("a".repeat(201), "ali@x.com")).toBe("long");
    expect(memberPasswordProblem("Mehmet2026!!", "mehmet@x.com")).toBe("email");
    expect(memberPasswordProblem("aaaaabbbbb", "ali@x.com")).toBe("simple");
    expect(memberPasswordProblem("Pist-Sonu 44 kez", "ali@x.com")).toBeNull();
  });

  it("only returns to pages on this site after signing in", () => {
    expect(safeNext("/tr/account/bulletin/bahreyn", "tr")).toBe("/tr/account/bulletin/bahreyn");
    expect(safeNext("/en/f1?tab=drivers", "en")).toBe("/en/f1?tab=drivers");
    expect(safeNext("//evil.example", "tr")).toBe("/tr/account");
    expect(safeNext("https://evil.example", "tr")).toBe("/tr/account");
    expect(safeNext("/tr/../../x", "tr")).toBe("/tr/account");
    expect(safeNext(undefined, "en")).toBe("/en/account");
  });
});
