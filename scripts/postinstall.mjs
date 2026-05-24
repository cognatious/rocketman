#!/usr/bin/env node
/** Dev-only: install Playwright Chromium to default cache. Skipped in CI/release. */
import { spawnSync } from "node:child_process";

if (process.env.CI || process.env.SKIP_PLAYWRIGHT_INSTALL === "1") {
  process.exit(0);
}

const r = spawnSync("npx", ["playwright", "install", "chromium"], {
  stdio: "inherit",
  shell: true,
});
process.exit(r.status ?? 1);
