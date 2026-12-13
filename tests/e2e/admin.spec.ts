import { expect, test, type Page } from "@playwright/test";
import { MOTO_ENABLED } from "../../src/lib/features";

const USER = process.env.E2E_ADMIN_USER;
const PASSWORD = process.env.E2E_ADMIN_PASSWORD;

test.skip(
  !USER || !PASSWORD,
  "set E2E_ADMIN_USER and E2E_ADMIN_PASSWORD to run the panel tests",
);

async function signIn(page: Page, user: string, password: string) {
  await page.goto("/admin/login");
  await page.fill('input[name="username"]', user);
  await page.fill('input[name="password"]', password);
  await page.click('button[type="submit"]');
}

test("wrong password is refused", async ({ page }) => {
  await signIn(page, USER!, "definitely-wrong-password");
  await expect(page.locator('p[role="alert"]')).toContainText("hatalı");
});

test("panel pages open for an admin, editors are limited", async ({
  page,
  browser,
}) => {
  await signIn(page, USER!, PASSWORD!);
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.locator("main h1")).toContainText("Merhaba");
  await expect(page.locator("main", { hasText: "Merhaba" })).toContainText(
    "Yeni talep",
  );
  for (const path of [
    "/admin/requests",
    ...(MOTO_ENABLED ? ["/admin/riders", "/admin/riders/new"] : []),
    "/admin/ads",
    "/admin/ads/new",
    "/admin/f1-drivers",
    "/admin/f1-circuits",
    "/admin/f1-circuits/istanbul",
    "/admin/gossip",
    "/admin/gossip/new",
    "/admin/videos",
    "/admin/videos/new",
    "/admin/events",
    "/admin/news",
    "/admin/news/new",
    "/admin/news/new?blank=1",
    "/admin/news/templates",
    "/admin/news/templates/new",
    "/admin/gallery",
    "/admin/stats",
    "/admin/registrations",
    "/admin/settings",
    "/admin/users",
    "/admin/account",
  ]) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(200);
    await expect(page.locator("main h1")).toBeVisible();
  }

  // Create an editor, sign in as them in a separate browser, check the limits, then remove them.
  const name = `e2e.editor.${Date.now() % 100000}`;
  await page.goto("/admin/users");
  await page.fill('main input[name="username"]', name);
  await page
    .locator("main form")
    .first()
    .locator('select[name="role"]')
    .selectOption("editor");
  await page.click('main button:has-text("Kullanıcı ekle")');
  const temp = (await page.locator("main code").first().textContent())!.trim();

  const ctx = await browser.newContext();
  const editor = await ctx.newPage();
  await signIn(editor, name, temp);
  await expect(editor).toHaveURL(/\/admin$/);
  await expect(editor.locator("main h1")).toContainText("Merhaba");
  // The dashboard shows editors no personal data.
  const dash = editor.locator("main", { hasText: "Merhaba" });
  await expect(dash).toContainText("Son 7 gün görüntüleme");
  await expect(dash).not.toContainText("Yeni talep");
  await expect(dash).not.toContainText("Bülten abonesi");
  await expect(editor.locator("aside nav")).not.toContainText("Ayarlar");
  await editor.goto("/admin/settings");
  await editor.waitForURL(/\/admin$/);
  await expect(editor.locator("main h1")).toContainText("Merhaba");
  await expect(editor.locator("aside nav")).not.toContainText("Reklamlar");
  await editor.goto("/admin/ads");
  await editor.waitForURL(/\/admin$/);
  await ctx.close();

  page.on("dialog", (d) => d.accept());
  await page.goto("/admin/users");
  await page
    .locator("main li", { hasText: name })
    .getByRole("button", { name: "Sil" })
    .click();
  await expect(page.locator("main li", { hasText: name })).toHaveCount(0);
});

test("newsroom: an editor sends a post for review, an admin approves it", async ({
  page,
  browser,
}) => {
  test.setTimeout(90_000);
  const v = (sel: string) => `${sel} >> visible=true`;
  await signIn(page, USER!, PASSWORD!);
  await expect(page).toHaveURL(/\/admin$/);
  const name = `e2e.writer.${Date.now() % 100000}`;
  await page.goto("/admin/users");
  await page.fill('main input[name="username"]', name);
  await page
    .locator("main form")
    .first()
    .locator('select[name="role"]')
    .selectOption("editor");
  await page.click('main button:has-text("Kullanıcı ekle")');
  const temp = (await page.locator("main code").first().textContent())!.trim();

  const ctx = await browser.newContext();
  const editor = await ctx.newPage();
  await signIn(editor, name, temp);
  await expect(editor).toHaveURL(/\/admin$/);

  // A template keeps the post from being sent until its [PLACEHOLDERS] are filled.
  await editor.goto("/admin/news/new");
  await editor.getByRole("link", { name: /Hızlı sonuç/ }).click();
  await expect(editor.locator(v('button[value="submit"]'))).toBeDisabled();
  await expect(editor.locator(v("main aside"))).toContainText("doldurulmamış");

  const title = `E2E haber ${Date.now() % 100000}: sporcumuz podyumda`;
  await editor.fill(v('input[name="title_tr"]'), title);
  await editor.fill(
    v('textarea[name="excerpt_tr"]'),
    "Hafta sonu yapılan yarışta sporcumuz ikinci sırayı alarak sezonun en iyi sonucunu elde etti.",
  );
  await editor.fill(
    v('textarea[name="body_tr"]'),
    "Zorlu bir yarış oldu.\n\n## Sonuç\n- 2. sıra",
  );
  await editor.click(v('button[role="tab"]:has-text("English")'));
  await editor.fill(
    v('input[name="title_en"]'),
    `E2E post: our rider on the podium`,
  );
  await editor.fill(
    v('textarea[name="excerpt_en"]'),
    "Our rider finished second this weekend, the best result of the season so far for the team.",
  );
  await editor.fill(
    v('textarea[name="body_en"]'),
    "A tough race.\n\n## Result\n- P2",
  );
  await expect(editor.locator(v('button[value="submit"]'))).toBeEnabled();
  await editor.click(v('button[value="submit"]'));
  await editor.waitForURL(/saved=submit/);
  const id = editor.url().match(/news\/(\d+)/)![1];
  await expect(editor.locator(v("main"))).toContainText("Onay bekliyor");

  // Not on the site until approved; the preview is for signed-in users only.
  const anon = await (await browser.newContext()).newPage();
  await anon.goto(`/tr/preview/news/${id}`);
  await expect(anon.locator("body")).not.toContainText(title);

  await page.goto(`/admin/news?filter=review`);
  await expect(page.locator(v("main"))).toContainText(title);
  await page.goto(`/admin/news/${id}`);
  await page.fill(v('section input[name="note"]'), "Teşekkürler");
  await page.click(v('button[value="approve"]'));
  await page.waitForURL(/saved=approve/);
  await expect(page.locator(v("main"))).toContainText("onaylayıp yayınladı");
  const slug = await page.inputValue(v('input[name="slug"]'));
  const res = await anon.goto(`/tr/news/${slug}`);
  expect(res?.status()).toBe(200);
  await expect(anon.locator("h1")).toContainText(title);

  // Published posts are read-only for editors.
  await editor.goto(`/admin/news/${id}`);
  await expect(editor.locator(v('input[name="title_tr"]'))).toBeDisabled();
  await ctx.close();

  page.on("dialog", (d) => d.accept());
  await page.goto(`/admin/news/${id}`);
  await page.click(v('button:has-text("Haberi sil")'));
  await page.waitForURL(/\/admin\/news$/);
  await page.goto("/admin/users");
  await page
    .locator("main li", { hasText: name })
    .getByRole("button", { name: "Sil" })
    .click();
  await expect(page.locator("main li", { hasText: name })).toHaveCount(0);
});

test("F1 driver notes: save and reset (skipped when the F1 data is unavailable)", async ({
  page,
}) => {
  await signIn(page, USER!, PASSWORD!);
  await expect(page).toHaveURL(/\/admin$/);
  await page.goto("/admin/f1-drivers");
  const first = page.locator('main a[href^="/admin/f1-drivers/"]').first();
  await page.locator("main h1").waitFor();
  test.skip(
    (await first.count()) === 0,
    "no F1 drivers listed (data service not reachable)",
  );
  const href = (await first.getAttribute("href"))!;
  const row = page
    .locator("main li", { has: page.locator(`a[href="${href}"]`) })
    .first();
  page.on("dialog", (d) => d.accept());
  // Start clean in case an earlier run left a note.
  if (await row.locator('button:has-text("Sıfırla")').count()) {
    await row.locator('button:has-text("Sıfırla")').click();
    await page.waitForURL(/\/admin\/f1-drivers$/);
  }
  await page.goto(href);
  await page.fill('textarea[name="bio_tr"]', "E2E biyografi");
  await page.fill('input[name="video_url"]', "https://example.com/not-a-video");
  await page.click('main button[type="submit"]');
  await expect(page.locator("main")).toContainText("YouTube ya da Vimeo");
  await page.fill('input[name="video_url"]', "");
  await page.click('main button[type="submit"]');
  await page.waitForURL(/\/admin\/f1-drivers$/);
  await expect(row).toContainText("Biyografi");
  await row.locator('button:has-text("Sıfırla")').click();
  await page.waitForURL(/\/admin\/f1-drivers$/);
  await expect(row).not.toContainText("Biyografi");
});
