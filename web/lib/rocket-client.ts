"use client";

const SERVER = "http://127.0.0.1:3947";

type RocketApi = {
  isDesktop: boolean;
  status: () => Promise<Record<string, unknown>>;
  launch: () => Promise<Record<string, unknown>>;
  navigate: (url: string) => Promise<Record<string, unknown>>;
  recordStart: () => Promise<Record<string, unknown>>;
  recordStop: () => Promise<Record<string, unknown>>;
  runWorkflow: (workflow: unknown, variables?: Record<string, string>) => Promise<Record<string, unknown>>;
  stopReplay: () => Promise<Record<string, unknown>>;
  listWorkflows: () => Promise<Record<string, unknown>>;
  saveWorkflow: (wf: unknown) => Promise<Record<string, unknown>>;
  runE2E: (opts?: Record<string, string>) => Promise<Record<string, unknown>>;
  snapshot: () => Promise<Record<string, unknown>>;
};

declare global {
  interface Window {
    rocketDesktop?: {
      isDesktopApp: boolean;
      getStatus: () => Promise<Record<string, unknown>>;
      launchBrowser: () => Promise<Record<string, unknown>>;
      navigate: (url: string) => Promise<Record<string, unknown>>;
      recordStart: () => Promise<Record<string, unknown>>;
      recordStop: () => Promise<Record<string, unknown>>;
      runWorkflow: (wf: unknown, vars?: Record<string, string>) => Promise<Record<string, unknown>>;
      stopReplay: () => Promise<Record<string, unknown>>;
      listWorkflows: () => Promise<Record<string, unknown>>;
      saveWorkflow: (wf: unknown) => Promise<Record<string, unknown>>;
      runE2E: (opts?: Record<string, string>) => Promise<Record<string, unknown>>;
      snapshot: () => Promise<Record<string, unknown>>;
    };
  }
}

async function localFetch(path: string, init?: RequestInit) {
  const res = await fetch(`${SERVER}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  return res.json();
}

export function getRocketApi(): RocketApi {
  const desktop = typeof window !== "undefined" ? window.rocketDesktop : undefined;

  if (desktop?.isDesktopApp) {
    return {
      isDesktop: true,
      status: () => desktop.getStatus(),
      launch: () => desktop.launchBrowser(),
      navigate: (url) => desktop.navigate(url),
      recordStart: () => desktop.recordStart(),
      recordStop: () => desktop.recordStop(),
      runWorkflow: (wf, vars) => desktop.runWorkflow(wf, vars),
      stopReplay: () => desktop.stopReplay(),
      listWorkflows: () => desktop.listWorkflows(),
      saveWorkflow: (wf) => desktop.saveWorkflow(wf),
      runE2E: (opts) => desktop.runE2E(opts),
      snapshot: () => desktop.snapshot(),
    };
  }

  return {
    isDesktop: false,
    status: () => localFetch("/status"),
    launch: () => localFetch("/browser/launch", { method: "POST", body: "{}" }),
    navigate: (url) => localFetch("/browser/navigate", { method: "POST", body: JSON.stringify({ url }) }),
    recordStart: () => localFetch("/rpa/record/start", { method: "POST", body: "{}" }),
    recordStop: () => localFetch("/rpa/record/stop", { method: "POST", body: "{}" }),
    runWorkflow: (wf, vars) =>
      localFetch("/rpa/run", { method: "POST", body: JSON.stringify({ workflow: wf, variables: vars }) }),
    stopReplay: () => localFetch("/rpa/stop", { method: "POST", body: "{}" }),
    listWorkflows: () => localFetch("/workflows"),
    saveWorkflow: (wf) => localFetch("/workflows", { method: "POST", body: JSON.stringify(wf) }),
    runE2E: (opts) => localFetch("/e2e/run", { method: "POST", body: JSON.stringify(opts ?? {}) }),
    snapshot: () => localFetch("/browser/snapshot"),
  };
}

export const SERVER_URL = SERVER;
