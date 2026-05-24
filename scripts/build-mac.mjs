#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

console.log("=== Rocket Man macOS release build ===\n");

let step = spawnSync("node", ["scripts/prepare-browsers.mjs"], { cwd: ROOT, stdio: "inherit" });
if (step.status !== 0) process.exit(step.status ?? 1);

step = spawnSync("npx", ["electron-builder", "--mac", "dmg", "--publish", "never"], {
  cwd: ROOT,
  stdio: "inherit",
  shell: true,
  env: { ...process.env, ROCKET_PACKAGED: "1" },
});
process.exit(step.status ?? 1);
