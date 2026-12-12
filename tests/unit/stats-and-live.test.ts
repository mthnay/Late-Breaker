import { describe, expect, it } from "vitest";
import { liveStatus } from "@/lib/events";
import { findStanding } from "@/lib/live";
import { parseFeed } from "@/lib/live/feeds";
import { normName, toIso } from "@/lib/live/http";
import type { LiveSeries } from "@/lib/live/types";
import { rateLimit } from "@/lib/rate-limit";
import { registrationOpen } from "@/lib/registrations";
import { cleanPath, deviceOf, isBot, sourceOf } from "@/lib/stats";

const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148";
const IPAD = "Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15";
const ANDROID_TABLET = "Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit/537.36 Chrome/130.0 Safari/537.36";

describe("page view counter", () => {
  it("filters bots and empty user agents", () => {
    expect(isBot("")).toBe(true);
    expect(isBot("Googlebot/2.1 (+http://www.google.com/bot.html)")).toBe(true);
    expect(isBot("Mozilla/5.0 HeadlessChrome/130.0")).toBe(true);
    expect(isBot(CHROME)).toBe(false);
  });
  it("classifies devices", () => {
    expect(deviceOf(CHROME)).toBe("desktop");
    expect(deviceOf(IPHONE)).toBe("mobile");
    expect(deviceOf(IPAD)).toBe("tablet");
    expect(deviceOf(ANDROID_TABLET)).toBe("tablet");
  });
  it("keeps public paths and hides private ones", () => {
    expect(cleanPath("/tr/Calendar/?x=1#y")).toBe("/tr/calendar");
    expect(cleanPath("/en")).toBe("/en");
    expect(cleanPath("/tr/registration/8f1c2e5a-1111-2222-3333-444455556666")).toBe("/tr/registration/*");
    expect(cleanPath("/admin/settings")).toBeNull();
    expect(cleanPath("/tr/<script>")).toBeNull();
    expect(cleanPath("/tr/" + "a".repeat(200))).toBeNull();
  });
  it("names referrers", () => {
    expect(sourceOf("", "latebreaker.com")).toBe("direct");
    expect(sourceOf("https://www.google.com.tr/search?q=x", "latebreaker.com")).toBe("google");
    expect(sourceOf("https://l.instagram.com/?u=x", "latebreaker.com")).toBe("instagram");
    expect(sourceOf("https://t.co/abc", "latebreaker.com")).toBe("x");
    expect(sourceOf("https://forum.example/thread/1", "latebreaker.com")).toBe("forum.example");
    expect(sourceOf("https://www.latebreaker.com/tr", "latebreaker.com")).toBeNull();
    expect(sourceOf("not a url", "latebreaker.com")).toBe("direct");
  });
});

describe("live status", () => {
  it("is upcoming, live, then done", () => {
    expect(liveStatus(100, 200, 50)).toBe("upcoming");
    expect(liveStatus(100, 200, 150)).toBe("live");
    expect(liveStatus(100, 200, 250)).toBe("done");
    // No real end time: never "live"
    expect(liveStatus(100, 100, 100)).toBe("done");
  });
});

describe("registration window", () => {
  const base = { open: true, capacity: 10, price: 0, deadline: null, taken: 0, waitlist: 0 };
  const start = new Date("2027-04-10T06:00:00Z");
  it("is closed when turned off, past the deadline or after the start", () => {
    expect(registrationOpen(null, start, Date.parse("2027-01-01"))).toBe(false);
    expect(registrationOpen({ ...base, open: false }, start, Date.parse("2027-01-01"))).toBe(false);
    expect(registrationOpen({ ...base, deadline: new Date("2027-04-01") }, start, Date.parse("2027-04-02"))).toBe(false);
    expect(registrationOpen(base, start, Date.parse("2027-04-10T07:00:00Z"))).toBe(false);
    expect(registrationOpen(base, start, Date.parse("2027-01-01"))).toBe(true);
  });
});

describe("rate limiter", () => {
  it("allows the limit, then refuses with a retry time", () => {
    const key = `test:${Math.random()}`;
    for (let i = 0; i < 3; i++) expect(rateLimit(key, 3, 60_000).ok).toBe(true);
    const r = rateLimit(key, 3, 60_000);
    expect(r.ok).toBe(false);
    expect(r.retryAfter).toBeGreaterThan(0);
  });
});

describe("live data helpers", () => {
  it("normalises names across sources", () => {
    expect(normName("Marc Márquez")).toBe(normName("Marc Marquez"));
    expect(normName("Toprak RAZGATLIOĞLU")).toBe("toprak razgatlioglu");
  });
  it("parses offsets without a colon", () => {
    expect(toIso("2026-03-08T04:00:00+0000")).toBe("2026-03-08T04:00:00.000Z");
    expect(toIso("nonsense")).toBeNull();
  });
  it("finds a person in the standings by name", () => {
    const series = {
      id: "motogp",
      standingsSeason: 2026,
      drivers: [
        { pos: 1, name: "Marc Marquez", team: "", points: 545, wins: 11, number: 93, country: "ES" },
        { pos: 2, name: "Alex Marquez", team: "", points: 467, wins: 3, number: 73, country: "ES" },
      ],
      categories: [{ id: "moto2", name: "Moto2", riders: [{ pos: 4, name: "Deniz Öncü", team: "", points: 200, wins: 1, number: 53, country: "TR" }] }],
    } as unknown as LiveSeries;
    expect(findStanding("Marc Márquez", [null, series])).toMatchObject({ pos: 1, points: 545, series: "MotoGP", total: 2 });
    expect(findStanding("Deniz Oncu", [series])).toMatchObject({ pos: 4, series: "Moto2" });
    expect(findStanding("Nobody Here", [series])).toBeNull();
  });
  it("parses RSS and Atom, skipping broken items", () => {
    const rss = `<?xml version="1.0"?><rss><channel><title>Motor News - Latest</title>
      <item><title><![CDATA[Title &amp; more]]></title><link>https://news.example/a?utm_source=rss</link><pubDate>Sat, 12 Dec 2026 10:00:00 GMT</pubDate></item>
      <item><title>No date</title><link>https://news.example/b</link></item>
      <item><title>Bad link</title><link>javascript:alert(1)</link><pubDate>Sat, 12 Dec 2026 10:00:00 GMT</pubDate></item>
    </channel></rss>`;
    const items = parseFeed(rss);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ title: "Title & more", source: "Motor News", date: "2026-12-12T10:00:00.000Z" });
    expect(items[0].url.startsWith("https://news.example/a")).toBe(true);

    const atom = `<feed><title>Atom Site</title><entry><title>Hello</title><link href="https://atom.example/x"/><updated>2026-12-01T00:00:00Z</updated></entry></feed>`;
    expect(parseFeed(atom)).toEqual([{ title: "Hello", url: "https://atom.example/x", date: "2026-12-01T00:00:00.000Z", source: "Atom Site" }]);
  });
});
