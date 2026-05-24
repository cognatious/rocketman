import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/** True when running inside the packaged desktop app. */
export function isPackagedApp() {
  return process.env.ROCKET_PACKAGED === "1";
}

/** Project root in dev; Contents/Resources when packaged. */
export function appRoot() {
  if (process.env.ROCKET_APP_ROOT) return process.env.ROCKET_APP_ROOT;
  if (process.env.ROCKET_PACKAGED === "1" && process.resourcesPath) {
    return process.resourcesPath;
  }
  return path.join(__dirname, "..");
}

export function serverEntry() {
  return path.join(appRoot(), "server", "index.mjs");
}

export function playwrightBrowsersPath() {
  const bundled = path.join(appRoot(), "playwright-browsers");
  if (fs.existsSync(bundled)) return bundled;
  return process.env.PLAYWRIGHT_BROWSERS_PATH;
}

/** Writable user data (profiles, workflows, screenshots). */
export function userDataRoot() {
  if (process.env.ROCKET_USER_DATA) return process.env.ROCKET_USER_DATA;
  const home = process.env.HOME || process.env.USERPROFILE || "";
  return path.join(home, "Library", "Application Support", "Rocket Man");
}

export function profileDir() {
  return path.join(userDataRoot(), "browser-profile");
}

export function workflowsDir() {
  return path.join(userDataRoot(), "workflows");
}

export function screenshotsDir() {
  return path.join(userDataRoot(), "screenshots");
}

export function ensureUserDirs() {
  for (const dir of [userDataRoot(), profileDir(), workflowsDir(), screenshotsDir()]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}
