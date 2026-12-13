import { describe, expect, it } from "vitest";
import { parseStories } from "@/lib/paper";

describe("weekly paper stories", () => {
  it("reads 'Title | text' lines, a bare title, and skips blanks", () => {
    expect(
      parseStories("A | first\n\n  B  \nC | with | pipes\n | no title"),
    ).toEqual([
      { title: "A", text: "first" },
      { title: "B", text: "" },
      { title: "C", text: "with | pipes" },
    ]);
  });
});
