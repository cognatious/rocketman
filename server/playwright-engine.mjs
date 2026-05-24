import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { RECORDER_SCRIPT, CLEAR_RECORDER_SCRIPT } from "./recorder-script.mjs";
import { ROCKET_CDP_PORT } from "../shared/types.mjs";
import {
  appRoot,
  profileDir,
  workflowsDir,
  screenshotsDir,
  playwrightBrowsersPath,
  ensureUserDirs,
} from "../shared/paths.mjs";

const ROOT = appRoot();
const PROFILE_DIR = profileDir();
const WORKFLOWS_DIR = workflowsDir();

/** @type {import('playwright').BrowserContext | null} */
let context = null;
/** @type {import('playwright').Page | null} */
let page = null;
let recording = false;
let replaying = false;
let testing = false;
let recordedSteps = [];
let replayAbort = false;

const listeners = new Set();

export function onEngineEvent(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function emit(event, data) {
  for (const fn of listeners) fn({ event, ...data });
}

function ensureWorkflowsDir() {
  ensureUserDirs();
}

export async function getEngineStatus() {
  return {
    mode: testing ? "testing" : replaying ? "replaying" : recording ? "recording" : "idle",
    stepCount: recordedSteps.length,
    url: page?.url() ?? null,
    cdpPort: ROCKET_CDP_PORT,
  };
}

export async function launchBrowser({ headless = false, cdp = false } = {}) {
  if (context) return { ok: true, url: page?.url() };

  ensureUserDirs();

  const browsersPath = playwrightBrowsersPath();
  if (browsersPath) process.env.PLAYWRIGHT_BROWSERS_PATH = browsersPath;

  const launchOpts = {
    headless,
    slowMo: headless ? 0 : 40,
    args: [
      "--disable-blink-features=AutomationControlled",
      ...(cdp ? [`--remote-debugging-port=${ROCKET_CDP_PORT}`] : []),
    ],
    viewport: { width: 1280, height: 800 },
    ignoreDefaultArgs: cdp ? ["--enable-automation"] : undefined,
  };

  context = await chromium.launchPersistentContext(PROFILE_DIR, launchOpts);
  page = context.pages()[0] ?? (await context.newPage());

  page.on("console", (msg) => {
    const text = msg.text();
    if (!recording || !text.startsWith("__ROCKET_STEP__")) return;
    try {
      const step = JSON.parse(text.slice("__ROCKET_STEP__".length));
      recordedSteps.push({ id: randomUUID(), ...step });
      emit("step", { step: recordedSteps[recordedSteps.length - 1] });
      void getEngineStatus().then((status) => emit("status", status));
    } catch {
      /* ignore */
    }
  });

  page.on("framenavigated", (frame) => {
    if (!recording || frame !== page.mainFrame()) return;
    recordedSteps.push({ id: randomUUID(), type: "navigate", url: frame.url() });
    emit("step", { step: recordedSteps[recordedSteps.length - 1] });
    void getEngineStatus().then((status) => emit("status", status));
  });

  emit("status", await getEngineStatus());
  return { ok: true, url: page.url() };
}

export async function navigate(url) {
  if (!page) await launchBrowser();
  if (!page) return { ok: false, error: "Browser not available" };
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 });
  emit("status", await getEngineStatus());
  return { ok: true, url: page.url() };
}

export async function startRecording() {
  if (replaying || testing) return { ok: false, error: "Stop current operation first." };
  if (!page) await launchBrowser();
  if (!page) return { ok: false, error: "Browser not available" };

  recording = true;
  recordedSteps = [];
  await page.evaluate(CLEAR_RECORDER_SCRIPT).catch(() => {});
  await page.evaluate(RECORDER_SCRIPT).catch(() => {});
  emit("status", await getEngineStatus());
  return { ok: true, steps: [] };
}

export async function stopRecording() {
  recording = false;
  if (page) await page.evaluate(CLEAR_RECORDER_SCRIPT).catch(() => {});
  emit("status", await getEngineStatus());
  return { ok: true, steps: recordedSteps };
}

function substitute(text, variables) {
  if (typeof text !== "string") return text ?? "";
  return text.replace(/\{\{(\w+)\}\}/g, (_, key) => variables[key] ?? "");
}

async function runStep(step, variables) {
  if (!page) throw new Error("No browser page");

  if (step.type === "navigate") {
    const url = substitute(step.url || "", variables);
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.waitForTimeout(1500);
    return;
  }

  if (step.type === "wait") {
    await page.waitForTimeout(step.ms || 1000);
    return;
  }

  if (step.type === "assert") {
    if (step.assertion === "visible" && step.selector) {
      await page.locator(step.selector).waitFor({ state: "visible", timeout: 15_000 });
      return;
    }
    if (step.assertion === "text" && step.selector && step.expected) {
      await page.locator(step.selector).waitFor({ state: "visible", timeout: 15_000 });
      const text = await page.locator(step.selector).innerText();
      if (!text.includes(step.expected)) {
        throw new Error(`Expected text "${step.expected}" not found in "${text.slice(0, 80)}"`);
      }
      return;
    }
    if (step.assertion === "url" && step.expected) {
      const url = page.url();
      if (!url.includes(step.expected)) throw new Error(`Expected URL to contain "${step.expected}", got ${url}`);
      return;
    }
    throw new Error(`Unknown assertion: ${step.assertion}`);
  }

  if (step.type === "screenshot") {
    const shotsDir = screenshotsDir();
    fs.mkdirSync(shotsDir, { recursive: true });
    const file = path.join(shotsDir, `shot-${Date.now()}.png`);
    await page.screenshot({ path: file, fullPage: false });
    return { screenshot: file };
  }

  let locator = null;
  if (step.selector) {
    locator = page.locator(step.selector).first();
  } else if (step.text || step.ariaLabel) {
    const label = step.text || step.ariaLabel;
    locator = page.getByRole("button", { name: new RegExp(label, "i") }).first();
  }

  if (!locator) throw new Error("Could not resolve element for step");

  if (step.type === "click") {
    await locator.waitFor({ state: "visible", timeout: 20_000 });
    await locator.scrollIntoViewIfNeeded();
    await locator.click();
    await page.waitForTimeout(600);
    return;
  }

  if (step.type === "type") {
    const value = substitute(step.value || "", variables);
    await locator.waitFor({ state: "visible", timeout: 15_000 });
    await locator.fill(value);
    return;
  }

  if (step.type === "select") {
    await locator.selectOption(substitute(step.value || "", variables));
    return;
  }

  throw new Error(`Unsupported step type: ${step.type}`);
}

export async function runWorkflow(workflow, variables = {}) {
  if (recording) return { ok: false, error: "Stop recording first." };
  if (!page) await launchBrowser();
  if (!page) return { ok: false, error: "Browser not available" };

  replaying = true;
  replayAbort = false;
  emit("status", { mode: "replaying", replayTotal: workflow.steps.length, replayIndex: 0 });

  try {
    for (let i = 0; i < workflow.steps.length; i++) {
      if (replayAbort) throw new Error("Cancelled");
      const step = workflow.steps[i];
      emit("status", { mode: "replaying", replayTotal: workflow.steps.length, replayIndex: i + 1 });
      try {
        await runStep(step, variables);
      } catch (err) {
        if (step.optional) continue;
        throw err;
      }
    }
    replaying = false;
    emit("status", await getEngineStatus());
    return { ok: true };
  } catch (err) {
    replaying = false;
    const message = err instanceof Error ? err.message : "Replay failed";
    emit("status", { mode: "idle", error: message });
    return { ok: false, error: message };
  }
}

export function stopReplay() {
  replayAbort = true;
  replaying = false;
}

export async function saveWorkflow(workflow) {
  ensureWorkflowsDir();
  const id = workflow.id || randomUUID();
  const file = path.join(WORKFLOWS_DIR, `${id}.json`);
  const data = {
    ...workflow,
    id,
    updatedAt: new Date().toISOString(),
    createdAt: workflow.createdAt || new Date().toISOString(),
  };
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
  return data;
}

export function listWorkflows() {
  ensureWorkflowsDir();
  const files = fs.readdirSync(WORKFLOWS_DIR).filter((f) => f.endsWith(".json"));
  return files.map((f) => JSON.parse(fs.readFileSync(path.join(WORKFLOWS_DIR, f), "utf8")));
}

export function getWorkflow(id) {
  const file = path.join(WORKFLOWS_DIR, `${id}.json`);
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

export function deleteWorkflow(id) {
  const file = path.join(WORKFLOWS_DIR, `${id}.json`);
  if (fs.existsSync(file)) fs.unlinkSync(file);
  return { ok: true };
}

/** Run Playwright Test specs programmatically (E2E mode) */
export async function runE2ETests({ grep, project } = {}) {
  if (recording || replaying) return { ok: false, error: "Stop RPA operations first." };
  testing = true;
  emit("status", { mode: "testing" });

  const { spawn } = await import("node:child_process");
  const e2eDir = path.join(ROOT, "e2e");
  const configPath = path.join(ROOT, "playwright.config.mjs");
  const browsersPath = playwrightBrowsersPath();

  return new Promise((resolve) => {
    const args = ["playwright", "test", "--config", configPath, "--reporter=json"];
    if (grep) args.push("--grep", grep);
    if (project) args.push("--project", project);

    const proc = spawn("npx", args, {
      cwd: ROOT,
      env: {
        ...process.env,
        ROCKET_E2E: "1",
        ...(browsersPath ? { PLAYWRIGHT_BROWSERS_PATH: browsersPath } : {}),
      },
      shell: true,
    });

    let stdout = "";
    let stderr = "";
    proc.stdout.on("data", (d) => { stdout += d; emit("test-log", { line: d.toString() }); });
    proc.stderr.on("data", (d) => { stderr += d; emit("test-log", { line: d.toString() }); });

    proc.on("close", (code) => {
      testing = false;
      void getEngineStatus().then((status) => emit("status", status));
      let parsed = null;
      try {
        const jsonStart = stdout.indexOf("{");
        if (jsonStart >= 0) parsed = JSON.parse(stdout.slice(jsonStart));
      } catch { /* ignore */ }

      resolve({
        ok: code === 0,
        exitCode: code,
        stdout,
        stderr,
        report: parsed,
      });
    });
  });
}

export async function snapshot() {
  if (!page) return { ok: false, error: "No page" };
  const title = await page.title();
  const url = page.url();
  let accessibility = "";
  try {
    accessibility = await page.locator("body").ariaSnapshot();
  } catch {
    accessibility = await page.locator("body").innerText().catch(() => "").then((t) => t.slice(0, 4000));
  }
  return { ok: true, title, url, snapshot: accessibility };
}

export async function click(selector) {
  if (!page) await launchBrowser();
  await page.locator(selector).first().click({ timeout: 15_000 });
  return { ok: true, url: page.url() };
}

export async function typeText(selector, text) {
  if (!page) await launchBrowser();
  await page.locator(selector).first().fill(text, { timeout: 15_000 });
  return { ok: true };
}

export function getPage() {
  return page;
}

export async function closeBrowser() {
  if (context) {
    await context.close().catch(() => {});
    context = null;
    page = null;
  }
}
