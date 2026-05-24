import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("rocketDesktop", {
  isDesktopApp: true,
  platform: process.platform,
  closeWindow: () => ipcRenderer.send("rocket-window-close"),
  minimizeWindow: () => ipcRenderer.send("rocket-window-minimize"),
  maximizeWindow: () => ipcRenderer.send("rocket-window-maximize"),
  getStatus: () => ipcRenderer.invoke("rocket-status"),
  launchBrowser: () => ipcRenderer.invoke("rocket-launch"),
  navigate: (url) => ipcRenderer.invoke("rocket-navigate", { url }),
  snapshot: () => ipcRenderer.invoke("rocket-snapshot"),
  recordStart: () => ipcRenderer.invoke("rocket-record-start"),
  recordStop: () => ipcRenderer.invoke("rocket-record-stop"),
  runWorkflow: (workflow, variables) =>
    ipcRenderer.invoke("rocket-run-workflow", { workflow, variables }),
  stopReplay: () => ipcRenderer.invoke("rocket-stop-replay"),
  listWorkflows: () => ipcRenderer.invoke("rocket-list-workflows"),
  saveWorkflow: (workflow) => ipcRenderer.invoke("rocket-save-workflow", workflow),
  runE2E: (opts) => ipcRenderer.invoke("rocket-run-e2e", opts ?? {}),
  click: (selector) => ipcRenderer.invoke("rocket-click", { selector }),
  type: (selector, text) => ipcRenderer.invoke("rocket-type", { selector, text }),
});

/** Browser-side API when not in Electron (talks to local server directly). */
const SERVER = "http://127.0.0.1:3947";

async function localFetch(pathname, opts = {}) {
  const res = await fetch(`${SERVER}${pathname}`, {
    headers: { "Content-Type": "application/json" },
    ...opts,
  });
  return res.json();
}

contextBridge.exposeInMainWorld("rocketLocal", {
  serverUrl: SERVER,
  health: () => localFetch("/health"),
  status: () => localFetch("/status"),
  navigate: (url) => localFetch("/browser/navigate", { method: "POST", body: JSON.stringify({ url }) }),
  recordStart: () => localFetch("/rpa/record/start", { method: "POST", body: "{}" }),
  recordStop: () => localFetch("/rpa/record/stop", { method: "POST", body: "{}" }),
  runWorkflow: (workflow, variables) =>
    localFetch("/rpa/run", {
      method: "POST",
      body: JSON.stringify({ workflow, variables }),
    }),
  listWorkflows: () => localFetch("/workflows"),
  saveWorkflow: (wf) => localFetch("/workflows", { method: "POST", body: JSON.stringify(wf) }),
  runE2E: (opts) => localFetch("/e2e/run", { method: "POST", body: JSON.stringify(opts ?? {}) }),
  snapshot: () => localFetch("/browser/snapshot"),
});
