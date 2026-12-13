import { describe, expect, it } from "vitest";
import { atWidth, plainText, wikiTitle } from "@/lib/live/wiki-photos";
import { withPhoto } from "@/lib/f1-notes";

describe("wiki photos", () => {
  it("reads the article title from a Wikipedia link", () => {
    expect(wikiTitle("http://en.wikipedia.org/wiki/Max_Verstappen")).toBe("Max Verstappen");
    expect(wikiTitle("https://en.wikipedia.org/wiki/Sergio_P%C3%A9rez")).toBe("Sergio Pérez");
    expect(wikiTitle("https://de.wikipedia.org/wiki/Max_Verstappen")).toBeNull();
    expect(wikiTitle(null)).toBeNull();
  });

  it("asks Commons for another standard width, keeping the query", () => {
    expect(atWidth("https://thumb.wikimedia.org/wikipedia/commons/thumb/9/90/A_(b).jpg/500px-A_(b).jpg?utm_source=x", 960)).toBe(
      "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/90/A_(b).jpg/960px-A_(b).jpg?utm_source=x",
    );
  });

  it("strips the author's HTML", () => {
    expect(plainText('<a href="//commons.wikimedia.org/wiki/User:X">Jen&nbsp;Ross</a> &amp; team')).toBe("Jen Ross & team");
  });

  it("keeps the editors' photo and only fills in a missing one", () => {
    const own = { src: "/media/1", srcSet: "", credit: "Team" };
    const wiki = { src: "https://upload.wikimedia.org/x.jpg", srcSet: "", credit: "A · CC BY 2.0 · Wikimedia Commons", href: "https://commons.wikimedia.org/wiki/File:x.jpg" };
    const note = { photo: own, bio: "b", highlight: "", news: null, press: null, video: "", junior: [] };
    expect(withPhoto(note, wiki)?.photo).toBe(own);
    expect(withPhoto({ ...note, photo: null }, wiki)?.photo).toBe(wiki);
    expect(withPhoto(null, wiki)?.photo).toBe(wiki);
    expect(withPhoto(null, undefined)).toBeNull();
  });
});
