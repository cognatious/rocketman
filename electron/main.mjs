import {
  app,
  BrowserWindow,
  shell,
  ipcMain,
  nativeImage,
} from "electron";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawn } from "node:child_process";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isPackaged = app.isPackaged;
const sharedDir = isPackaged
  ? path.join(process.resourcesPath, "shared")
  : path.join(__dirname, "..", "shared");

const { ROCKET_SERVER_PORT } = await import(
  pathToFileURL(path.join(sharedDir, "types.mjs")).href
);
const { appRoot, serverEntry, playwrightBrowsersPath, userDataRoot } = await import(
  pathToFileURL(path.join(sharedDir, "paths.mjs")).href
);
const ROOT = isPackaged ? appRoot() : path.join(__dirname, "..");
const APP_VERSION = app.getVersion();
const APP_URL =
  process.env.ROCKET_APP_URL ?? `https://rocketman-nine.vercel.app?v=${APP_VERSION}`;
const isDev = process.env.ROCKET_ELECTRON_DEV === "1";
const SERVER_URL = `http://127.0.0.1:${ROCKET_SERVER_PORT}`;

let mainWindow = null;
let serverProcess = null;

function startLocalServer() {
  if (serverProcess) return;

  const serverScript = isPackaged ? serverEntry() : path.join(ROOT, "server", "index.mjs");
  const browsersPath = playwrightBrowsersPath();
  const userData = userDataRoot();

  serverProcess = spawn(process.execPath, [serverScript], {
    cwd: isPackaged ? path.dirname(serverScript) : ROOT,
    env: {
      ...process.env,
      ROCKET_AUTO_LAUNCH: "1",
      ROCKET_PACKAGED: isPackaged ? "1" : "0",
      ROCKET_APP_ROOT: ROOT,
      ROCKET_USER_DATA: userData,
      ELECTRON_RUN_AS_NODE: "1",
      ...(browsersPath ? { PLAYWRIGHT_BROWSERS_PATH: browsersPath } : {}),
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  serverProcess.stdout?.on("data", (d) => process.stdout.write(d));
  serverProcess.stderr?.on("data", (d) => process.stderr.write(d));
}

function resolveIcon() {
  const candidates = [
    path.join(ROOT, "assets", "icon.png"),
    path.join(process.resourcesPath, "assets", "icon.png"),
  ];
  for (const p of candidates) {
    const img = nativeImage.createFromPath(p);
    if (!img.isEmpty()) return img;
  }
  return null;
}

function createWindow() {
  const icon = resolveIcon();

  mainWindow = new BrowserWindow({
    width: 1400,
    height: 920,
    minWidth: 960,
    minHeight: 640,
    title: "Rocket Man",
    backgroundColor: "#0f172a",
    ...(icon ? { icon } : {}),
    ...(process.platform === "darwin"
      ? { titleBarStyle: "hiddenInset", trafficLightPosition: { x: 14, y: 12 } }
      : {}),
    webPreferences: {
      preload: path.join(__dirname, "preload.mjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
    show: false,
  });

  mainWindow.once("ready-to-show", () => mainWindow?.show());
  void mainWindow.loadURL(APP_URL);

  if (isDev) mainWindow.webContents.openDevTools({ mode: "detach" });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (
      url.startsWith("http://localhost") ||
      url.includes("rocketman.vercel.app") ||
      url.includes("rocketman-nine.vercel.app")
    ) {
      void mainWindow?.loadURL(url);
      return { action: "deny" };
    }
    void shell.openExternal(url);
    return { action: "deny" };
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

function registerIpc() {
  const proxy = (channel, pathname, method = "GET") => {
    ipcMain.handle(channel, async (_event, body) => {
      try {
        const res = await fetch(`${SERVER_URL}${pathname}`, {
          method,
          headers: { "Content-Type": "application/json" },
          body: method !== "GET" ? JSON.stringify(body ?? {}) : undefined,
        });
        return res.json();
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : "Request failed" };
      }
    });
  };

  ipcMain.on("rocket-window-close", () => BrowserWindow.getFocusedWindow()?.close());
  ipcMain.on("rocket-window-minimize", () => BrowserWindow.getFocusedWindow()?.minimize());
  ipcMain.on("rocket-window-maximize", () => {
    const win = BrowserWindow.getFocusedWindow();
    if (!win) return;
    win.isMaximized() ? win.unmaximize() : win.maximize();
  });

  proxy("rocket-status", "/status");
  proxy("rocket-launch", "/browser/launch", "POST");
  proxy("rocket-navigate", "/browser/navigate", "POST");
  proxy("rocket-snapshot", "/browser/snapshot");
  proxy("rocket-record-start", "/rpa/record/start", "POST");
  proxy("rocket-record-stop", "/rpa/record/stop", "POST");
  proxy("rocket-run-workflow", "/rpa/run", "POST");
  proxy("rocket-stop-replay", "/rpa/stop", "POST");
  proxy("rocket-list-workflows", "/workflows");
  proxy("rocket-save-workflow", "/workflows", "POST");
  proxy("rocket-run-e2e", "/e2e/run", "POST");
  proxy("rocket-click", "/browser/click", "POST");
  proxy("rocket-type", "/browser/type", "POST");
}

app.whenReady().then(async () => {
  startLocalServer();
  await new Promise((r) => setTimeout(r, 1500));
  registerIpc();
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("before-quit", () => {
  serverProcess?.kill();
});

app.setName("Rocket Man");
