# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: smoke.spec.mjs >> Rocket Man smoke >> page has more information link
- Location: e2e/smoke.spec.mjs:10:3

# Error details

```
Error: expect(locator).toBeVisible() failed

Locator: getByRole('link', { name: /more information/i })
Expected: visible
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toBeVisible" with timeout 5000ms
  - waiting for getByRole('link', { name: /more information/i })

```

```yaml
- heading "Example Domain" [level=1]
- paragraph: This domain is for use in documentation examples without needing permission. Avoid use in operations.
- paragraph:
  - link "Learn more":
    - /url: https://iana.org/domains/example
```

# Test source

```ts
  1  | import { test, expect } from "@playwright/test";
  2  | 
  3  | test.describe("Rocket Man smoke", () => {
  4  |   test("example.com loads", async ({ page }) => {
  5  |     await page.goto("https://example.com");
  6  |     await expect(page).toHaveTitle(/Example Domain/);
  7  |     await expect(page.getByRole("heading", { name: /Example Domain/i })).toBeVisible();
  8  |   });
  9  | 
  10 |   test("page has more information link", async ({ page }) => {
  11 |     await page.goto("https://example.com");
  12 |     const link = page.getByRole("link", { name: /more information/i });
> 13 |     await expect(link).toBeVisible();
     |                        ^ Error: expect(locator).toBeVisible() failed
  14 |   });
  15 | });
  16 | 
```