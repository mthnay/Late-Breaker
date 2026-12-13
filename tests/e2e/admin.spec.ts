import { expect, test, type Page } from "@playwright/test";

const USER = process.env.E2E_ADMIN_USER;
const PASSWORD = process.env.E2E_ADMIN_PASSWORD;

test.skip(!USER || !PASSWORD, "set E2E_ADMIN_USER and E2E_ADMIN_PASSWORD to run the panel tests");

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

test("panel pages open for an admin, editors are limited", async ({ page, browser }) => {
  await signIn(page, USER!, PASSWORD!);
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.locator("main h1")).toContainText("Merhaba");
  await expect(page.locator("main", { hasText: "Merhaba" })).toContainText("Yeni talep");
  for (const path of ["/admin/requests", "/admin/riders", "/admin/riders/new", "/admin/ads", "/admin/ads/new", "/admin/events", "/admin/news", "/admin/gallery", "/admin/stats", "/admin/registrations", "/admin/settings", "/admin/users", "/admin/account"]) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(200);
    await expect(page.locator("main h1")).toBeVisible();
  }

  // Create an editor, sign in as them in a separate browser, check the limits, then remove them.
  const name = `e2e.editor.${Date.now() % 100000}`;
  await page.goto("/admin/users");
  await page.fill('main input[name="username"]', name);
  await page.locator("main form").first().locator('select[name="role"]').selectOption("editor");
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
  await page.locator("main li", { hasText: name }).getByRole("button", { name: "Sil" }).click();
  await expect(page.locator("main li", { hasText: name })).toHaveCount(0);
});
