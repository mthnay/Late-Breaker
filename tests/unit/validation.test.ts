import { describe, expect, it } from "vitest";
import { parseContact } from "@/lib/contact";
import { formatIban, isValidIban, SETTING_KEYS, validateSettings, type Settings } from "@/lib/settings-schema";
import { parseVideo } from "@/lib/video";

const blank = () => Object.fromEntries(SETTING_KEYS.map((k) => [k, ""])) as Settings;

describe("IBAN", () => {
  it("accepts valid IBANs with or without spaces", () => {
    expect(isValidIban("TR33 0006 1005 1978 6457 8413 26")).toBe(true);
    expect(isValidIban("de89370400440532013000")).toBe(true);
    expect(isValidIban("GB82 WEST 1234 5698 7654 32")).toBe(true);
  });
  it("rejects bad checksums and wrong Turkish length", () => {
    expect(isValidIban("TR33 0006 1005 1978 6457 8413 27")).toBe(false);
    expect(isValidIban("TR33 0006 1005 1978 6457 8413")).toBe(false);
    expect(isValidIban("not an iban")).toBe(false);
  });
  it("formats in groups of four", () => {
    expect(formatIban("tr330006100519786457841326")).toBe("TR33 0006 1005 1978 6457 8413 26");
  });
});

describe("settings", () => {
  it("accepts empty values", () => {
    expect(validateSettings(blank())).toEqual({});
  });
  it("flags each invalid kind", () => {
    const v = {
      ...blank(),
      contact_email: "nope",
      instagram: "http://insecure.example",
      bank_iban: "TR00",
      payment_days: "45",
      partner_stats: "45K | only two",
      feeds_tr: "ftp://example.com/rss",
    };
    const errors = validateSettings(v);
    expect(Object.keys(errors).sort()).toEqual(["bank_iban", "contact_email", "feeds_tr", "instagram", "partner_stats", "payment_days"].sort());
  });
  it("accepts well-formed partner stats and feeds", () => {
    const v = { ...blank(), partner_stats: "45K | Takipçi | Followers\n12 | Yarış | Races", feeds_en: "https://a.example/rss\nhttps://b.example/feed" };
    expect(validateSettings(v)).toEqual({});
  });
});

describe("contact form", () => {
  const good = { name: "Ada", email: "ADA@Example.com ", service: "pist-gunu", message: "Merhaba, bilgi almak istiyorum.", consent: "on" };
  it("normalises and accepts a valid request", () => {
    const { data, errors } = parseContact(good);
    expect(errors).toEqual({});
    expect(data.email).toBe("ada@example.com");
    expect(data.consent).toBe(true);
  });
  it("lists every invalid field", () => {
    const { errors } = parseContact({ name: "A", email: "x", phone: "abc", service: "Bad Slug", message: "short" });
    expect(Object.keys(errors).sort()).toEqual(["consent", "email", "message", "name", "phone", "service"]);
  });
  it("survives garbage input", () => {
    expect(Object.keys(parseContact(null).errors).length).toBeGreaterThan(0);
    expect(Object.keys(parseContact(42).errors).length).toBeGreaterThan(0);
  });
});

describe("video links", () => {
  it.each([
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
    "https://youtu.be/dQw4w9WgXcQ",
    "https://m.youtube.com/shorts/dQw4w9WgXcQ",
    "https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ",
  ])("recognises YouTube: %s", (url) => {
    const v = parseVideo(url);
    expect(v?.provider).toBe("youtube");
    expect(v?.embed).toContain("youtube-nocookie.com/embed/dQw4w9WgXcQ");
  });
  it("recognises Vimeo with Do Not Track", () => {
    expect(parseVideo("https://vimeo.com/76979871")?.embed).toBe("https://player.vimeo.com/video/76979871?autoplay=1&dnt=1");
  });
  it("rejects anything else", () => {
    expect(parseVideo("https://evil.example/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(parseVideo("javascript:alert(1)")).toBeNull();
    expect(parseVideo("https://youtu.be/short")).toBeNull();
  });
});
