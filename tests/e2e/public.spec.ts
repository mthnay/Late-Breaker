import { expect, test } from "@playwright/test";
import { MOTO_ENABLED } from "../../src/lib/features";

const PAGES = [
  "/tr",
  "/en",
  "/tr/calendar",
  "/tr/results",
  "/tr/team",
  ...(MOTO_ENABLED ? ["/tr/riders", "/en/riders"] : []),
  "/tr/athletes",
  "/tr/news",
  "/tr/academy",
  "/tr/gallery",
  "/tr/partners",
  "/tr/contact",
  "/tr/f1",
  "/tr/f1/weekend",
  "/en/f1/weekend?round=1",
  "/tr/f1/drivers",
  "/tr/f1/circuits",
  "/tr/f1/circuits/istanbul",
  "/tr/f1/videos",
  "/en/f1/gossip",
  "/tr/f1/play",
  "/en/f1/paper",
  "/tr/series",
  "/tr/series/rally",
  "/en/series/motogp",
  "/tr/turkiye",
  "/tr/search?q=pist",
  "/tr/privacy",
  "/tr/cookies",
  "/en/partners",
];

test.describe("public pages", () => {
  for (const path of PAGES) {
    test(`${path} renders without errors`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1").first()).toBeVisible();
      // Every page has the shared header and footer.
      await expect(page.locator("header").first()).toBeVisible();
      await expect(page.locator("footer").first()).toBeAttached();
      expect(errors).toEqual([]);
    });
  }

  test("unknown pages return 404", async ({ page }) => {
    const res = await page.goto("/tr/bu-sayfa-yok");
    expect(res?.status()).toBe(404);
  });

  test("/ redirects to a language", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/(tr|en)$/);
  });
});

test.describe("machine-readable files", () => {
  test("robots.txt keeps the panel and private links out", async ({ request }) => {
    const body = await (await request.get("/robots.txt")).text();
    expect(body).toContain("Disallow: /admin");
    expect(body).toContain("/tr/registration/");
    expect(body).toContain("/tr/preview/");
  });

  test("sitemap lists both languages", async ({ request }) => {
    const res = await request.get("/sitemap.xml");
    expect(res.status()).toBe(200);
    const body = await res.text();
    expect(body).toContain("/tr/calendar");
    expect(body).toContain("/en/partners");
  });

  test("calendar feed is valid iCalendar", async ({ request }) => {
    const res = await request.get("/tr/calendar/feed.ics");
    expect(res.status()).toBe(200);
    expect(res.headers()["content-type"]).toContain("text/calendar");
    const body = await res.text();
    expect(body.startsWith("BEGIN:VCALENDAR")).toBe(true);
    expect(body.trimEnd().endsWith("END:VCALENDAR")).toBe(true);
  });

  test("page view endpoint ignores bots and junk", async ({ request }) => {
    const bot = await request.post("/api/view", { data: { path: "/tr" }, headers: { "user-agent": "Googlebot/2.1" } });
    expect(bot.status()).toBe(204);
    const junk = await request.post("/api/view", { data: "x".repeat(3000), headers: { "content-type": "text/plain" } });
    expect([400, 413]).toContain(junk.status());
  });
});

test.describe("contact form", () => {
  test("shows errors for an empty form, then accepts a valid one", async ({ page }) => {
    await page.goto("/tr/contact");
    const form = page.locator("main form").filter({ has: page.locator('textarea[name="message"]') });
    await form.locator('button[type="submit"]').click();
    await expect(form.locator('[aria-invalid="true"]').first()).toBeVisible();

    await form.locator('input[name="name"]').fill("Test Kişi");
    await form.locator('input[name="email"]').fill("test@example.com");
    await form.locator('select[name="service"]').selectOption({ index: 1 });
    await form.locator('textarea[name="message"]').fill("Otomatik test mesajı, lütfen dikkate almayın.");
    await form.locator('input[name="consent"]').check();
    await form.locator('button[type="submit"]').click();
    await expect(page.getByRole("status").filter({ hasText: "Teşekkürler" })).toBeVisible();
  });
});

test.describe("navigation", () => {
  test("language switch keeps the page", async ({ page, isMobile }) => {
    test.skip(isMobile, "the switch is inside the mobile menu");
    await page.goto("/tr/calendar");
    await page.locator('header a[hreflang="en"]').first().click();
    await expect(page).toHaveURL(/\/en\/calendar$/);
  });

  test("mobile menu opens, closes with Escape and closes on navigation", async ({ page, isMobile }) => {
    test.skip(!isMobile, "the menu button is for small screens");
    await page.goto("/tr");
    const button = page.locator('button[aria-controls="mobile-nav"]');
    const menu = page.locator("#mobile-nav");
    await expect(menu).toBeHidden();
    await button.click();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(menu.getByRole("link", { name: /Haberler/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(menu).toBeHidden();
    await button.click();
    await menu.getByRole("link", { name: /Haberler/ }).click();
    await expect(page).toHaveURL(/\/tr\/news$/);
    await expect(menu).toBeHidden();
  });

  test("back-to-top button appears after scrolling and takes you up", async ({ page }) => {
    await page.goto("/tr");
    const top = page.locator('button[aria-label="Başa dön"]');
    await expect(top).toHaveAttribute("aria-hidden", "true");
    await page.evaluate(() => scrollTo(0, innerHeight * 2));
    await expect(top).not.toHaveAttribute("aria-hidden", "true");
    await top.click();
    await expect.poll(() => page.evaluate(() => scrollY), { timeout: 5000 }).toBeLessThan(5);
  });
});

test("the old /world address moves to /f1", async ({ page }) => {
  await page.goto("/tr/world");
  await expect(page).toHaveURL(/\/tr\/f1$/);
});

test("F1: a driver card opens the profile (skipped when the F1 data is unavailable)", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/tr/f1/drivers");
  const card = page.locator('main a[href^="/tr/f1/drivers/"]').first();
  // The grid streams in after the page shell: wait for it or for the "source unavailable" notice.
  await expect(card.or(page.getByText("Veri kaynağına şu an ulaşılamıyor"))).toBeVisible({ timeout: 30_000 });
  test.skip((await card.count()) === 0, "no drivers listed (F1 data service not reachable)");
  await card.click();
  await expect(page.locator("main h1:visible")).toBeVisible({ timeout: 90_000 });
  await expect(page.locator("main:visible")).toContainText("Galibiyet");
});

test("F1 drivers reel: one scene per driver with its races, and the jump strip scrolls to it (skipped when the F1 data is unavailable)", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/tr/f1/drivers");
  const scenes = page.locator('main section[id^="driver-"]');
  await expect(scenes.first().or(page.getByText("Veri kaynağına şu an ulaşılamıyor"))).toBeVisible({ timeout: 30_000 });
  test.skip((await scenes.count()) === 0, "no drivers listed (F1 data service not reachable)");
  await expect(page.locator("main h1")).toContainText("dönem");
  const jump = page.getByRole("navigation", { name: "Pilota atla" }).locator("a").nth(1);
  const target = (await jump.getAttribute("href"))!.slice(1);
  await jump.click();
  await expect(page).toHaveURL(new RegExp(`#${target}$`));
  await expect(page.locator(`#${target} h2`)).toBeInViewport();
  await expect(page.locator(`#${target}`)).toContainText("yarışları");
});

test("F1 circuit: era buttons filter the winners (skipped when the F1 data is unavailable)", async ({ page }) => {
  await page.goto("/tr/f1/circuits/monza");
  const pre = page.getByRole("button", { name: /2000 öncesi/ });
  await expect(pre.or(page.getByText("Veri kaynağına şu an ulaşılamıyor"))).toBeVisible({ timeout: 60_000 });
  test.skip((await pre.count()) === 0, "F1 data service not reachable");
  const rows = page.locator("main table tbody tr");
  const all = await rows.count();
  await pre.click();
  await expect(pre).toHaveAttribute("aria-pressed", "true");
  const before = await rows.count();
  expect(before).toBeGreaterThan(0);
  expect(before).toBeLessThan(all);
  await expect(rows.first().locator("td").first()).toHaveText(/^19\d\d$/);
});

test("gossip corner: the winking eye leads to a disclaimer that hides the items until accepted", async ({ page }) => {
  await page.goto("/tr/f1");
  await page.getByRole("link", { name: "Dedikodu köşesi" }).first().click();
  await expect(page).toHaveURL(/\/tr\/f1\/gossip$/);
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await expect(page.locator("[data-gossip-list]")).toHaveCount(0);
  await page.getByRole("button", { name: "Anladım, göster" }).click();
  await expect(page.locator("[data-gossip-list]")).toBeVisible();
  await page.reload();
  await expect(page.locator("[data-gossip-list]")).toBeVisible();
  expect(await page.locator('meta[name="robots"]').getAttribute("content")).toContain("noindex");
});

test("ad slots without an ad show the sponsorship placeholder", async ({ page }) => {
  await page.goto("/tr/news");
  const slot = page.locator("[data-ad-placeholder]").first();
  await expect(slot).toBeVisible();
  await expect(slot).toHaveAttribute("href", /\/tr\/contact\?topic=sponsorship/);
});

test("team picker recolours the site and can be cleared", async ({ page }) => {
  await page.goto("/tr/f1");
  await page.evaluate(() => localStorage.setItem("lb-team", "ferrari"));
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-team", "ferrari");
  await page.evaluate(() => localStorage.setItem("lb-team", "none"));
  await page.reload();
  await expect(page.locator("html")).not.toHaveAttribute("data-team", /.+/);
});

test("driver quiz: six answers give a driver, kept after a reload", async ({ page }) => {
  await page.goto("/tr/f1/play");
  await page.getByRole("button", { name: "Teste başla" }).click();
  for (let i = 0; i < 6; i++) await page.locator(".quiz-step button").first().click();
  const result = page.locator("[data-quiz-result]");
  await expect(result).toBeVisible();
  const name = await result.locator("p[lang=en]").textContent();
  await page.reload();
  await expect(result.locator("p[lang=en]")).toHaveText(name!);
  await expect(page.getByRole("button", { name: "Teste başla" })).toHaveCount(0);
});

test("start lights: pressing before the lights go out is a jump start", async ({ page }) => {
  await page.goto("/tr/f1/play");
  const pad = page.locator("[data-reaction]");
  await pad.dispatchEvent("pointerdown");
  await expect(page.locator('[data-light="on"]').first()).toBeVisible({ timeout: 3_000 });
  await pad.dispatchEvent("pointerdown");
  await expect(page.locator("#reaction-status")).toContainText("Kalkış ihlali");
});

test("series bar: switching to a coming-soon series and back to F1", async ({ page }) => {
  await page.goto("/tr/series");
  const bar = page.locator('nav[aria-label="Seriler"]:visible');
  await bar.getByRole("link", { name: /WRC/ }).click();
  await expect(page).toHaveURL(/\/tr\/series\/rally$/);
  await expect(page.locator("[data-coming-soon]")).toBeVisible();
  await page.locator('nav[aria-label="Seriler"]:visible').getByRole("link", { name: "F1", exact: true }).click();
  await expect(page).toHaveURL(/\/tr\/f1$/, { timeout: 30_000 });
  expect((await page.goto("/tr/series/f1"))?.url()).toMatch(/\/tr\/f1$/);
  // An unknown series streams the not-found page (status 200 with noindex, as for other unknown slugs).
  await page.goto("/tr/series/nope");
  await expect(page.locator("[data-coming-soon]")).toHaveCount(0);
  expect(await page.locator('meta[name="robots"]').first().getAttribute("content")).toContain("noindex");
});

test("motorcycle pages are hidden while motorcycles are off", async ({ page, request }) => {
  test.skip(MOTO_ENABLED, "motorcycles are on");
  expect((await page.goto("/tr/riders"))?.status()).toBe(404);
  expect((await request.get("/api/riders/marc-marquez")).status()).toBe(404);
  await page.goto("/tr");
  await expect(page.locator('a[href="/tr/riders"]')).toHaveCount(0);
  await page.goto("/tr/f1?s=motogp");
  await expect(page.locator('a[href="/tr/f1?s=motogp"]')).toHaveCount(0);
});

test("riders: a card opens the profile popup (skipped when the MotoGP data is unavailable)", async ({ page }) => {
  test.skip(!MOTO_ENABLED, "motorcycles are off");
  await page.goto("/tr/riders");
  const card = page.locator('button[aria-haspopup="dialog"]').first();
  test.skip((await card.count()) === 0, "no riders listed (MotoGP data service not reachable)");
  await card.click();
  const dialog = page.locator("dialog[open]");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("#rider-dialog-title")).not.toBeEmpty();
  await expect(page).toHaveURL(/#[a-z0-9-]+$/);
  // Bio, career track and season chart, or a clear "not available" message.
  await expect(dialog.getByText(/Biyografi|şu an alınamadı/).first()).toBeVisible({ timeout: 15_000 });
  await page.keyboard.press("Escape");
  await expect(page.locator("dialog[open]")).toHaveCount(0);
});

test("ad click endpoint never opens arbitrary addresses", async ({ request }) => {
  const res = await request.get("/api/ad/999999", { maxRedirects: 0 });
  expect(res.status()).toBe(302);
  expect(new URL(res.headers().location!, "http://x").pathname).toBe("/");
});
