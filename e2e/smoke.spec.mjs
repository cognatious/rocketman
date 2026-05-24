import { test, expect } from "@playwright/test";

test.describe("Rocket Man smoke", () => {
  test("example.com loads", async ({ page }) => {
    await page.goto("https://example.com");
    await expect(page).toHaveTitle(/Example Domain/);
    await expect(page.getByRole("heading", { name: /Example Domain/i })).toBeVisible();
  });

  test("page has more information link", async ({ page }) => {
    await page.goto("https://example.com");
    const link = page.getByRole("link").first();
    await expect(link).toBeVisible();
  });
});
