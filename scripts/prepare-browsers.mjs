#!/usr/bin/env node
/**
 * Bundle Playwright Chromium into playwright-browsers/ for electron-builder.
 * Run before: npm run build:mac
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const browsersDir = path.join(ROOT, "playwright-browsers");

console.log("Bundling Playwright Chromium →", browsersDir);
if (fs.existsSync(browsersDir)) fs.rmSync(browsersDir, { recursive: true, force: true });
fs.mkdirSync(browsersDir, { recursive: true });

const env = {
  ...process.env,
  PLAYWRIGHT_BROWSERS_PATH: browsersDir,
};

const r = spawnSync("npx", ["playwright", "install", "chromium"], {
  cwd: ROOT,
  env,
  stdio: "inherit",
  shell: true,
});

if (r.status !== 0) {
  console.error("playwright install failed");
  process.exit(r.status ?? 1);
}

const entries = fs.readdirSync(browsersDir);
if (!entries.length) {
  console.error("No browsers found in", browsersDir);
  process.exit(1);
}

console.log("✓ Browsers ready:", entries.join(", "));
