import http from "node:http";
import { ROCKET_SERVER_PORT } from "../shared/types.mjs";
import * as engine from "./playwright-engine.mjs";

const sseClients = new Set();

function json(res, status, body) {
  res.writeHead(status, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
  });
  res.end(JSON.stringify(body));
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  if (!chunks.length) return {};
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return {};
  }
}

function broadcast(event, data) {
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(payload);
    } catch {
      sseClients.delete(res);
    }
  }
}

engine.onEngineEvent((msg) => {
  if (msg.event === "status") broadcast("status", msg);
  else if (msg.event === "step") broadcast("step", msg);
  else if (msg.event === "test-log") broadcast("test-log", msg);
});

const routes = {
  "GET /health": async () => ({ ok: true, service: "rocketman", version: "1.0.0" }),

  "GET /status": async () => ({ ok: true, ...(await engine.getEngineStatus()) }),

  "GET /events": async (req, res) => {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
      "Access-Control-Allow-Origin": "*",
    });
    res.write(`event: status\ndata: ${JSON.stringify(await engine.getEngineStatus())}\n\n`);
    sseClients.add(res);
    reqOnClose(res, () => sseClients.delete(res));
    reqOnClose(req, () => sseClients.delete(res));
    return null;
  },

  "POST /browser/launch": async () => engine.launchBrowser({ headless: false }),

  "POST /browser/navigate": async (_req, _res, body) => {
    if (!body.url) return { ok: false, error: "url required", status: 400 };
    return engine.navigate(body.url);
  },

  "POST /browser/close": async () => {
    await engine.closeBrowser();
    return { ok: true };
  },

  "GET /browser/snapshot": async () => engine.snapshot(),

  "POST /browser/click": async (_req, _res, body) => {
    if (!body.selector) return { ok: false, error: "selector required", status: 400 };
    return engine.click(body.selector);
  },

  "POST /browser/type": async (_req, _res, body) => {
    if (!body.selector) return { ok: false, error: "selector required", status: 400 };
    return engine.typeText(body.selector, body.text ?? "");
  },

  "POST /rpa/record/start": async () => engine.startRecording(),

  "POST /rpa/record/stop": async () => engine.stopRecording(),

  "POST /rpa/run": async (_req, _res, body) => {
    if (!body.workflow?.steps) return { ok: false, error: "workflow.steps required", status: 400 };
    return engine.runWorkflow(body.workflow, body.variables ?? {});
  },

  "POST /rpa/stop": async () => {
    engine.stopReplay();
    return { ok: true };
  },

  "GET /workflows": async () => ({ ok: true, workflows: engine.listWorkflows() }),

  "POST /workflows": async (_req, _res, body) => {
    if (!body.name || !body.steps) return { ok: false, error: "name and steps required", status: 400 };
    const saved = await engine.saveWorkflow(body);
    return { ok: true, workflow: saved };
  },

  "GET /workflows/:id": async (_req, _res, _body, params) => {
    const wf = engine.getWorkflow(params.id);
    if (!wf) return { ok: false, error: "Not found", status: 404 };
    return { ok: true, workflow: wf };
  },

  "DELETE /workflows/:id": async (_req, _res, _body, params) => {
    engine.deleteWorkflow(params.id);
    return { ok: true };
  },

  "POST /e2e/run": async (_req, _res, body) => engine.runE2ETests(body ?? {}),
};

function reqOnClose(res, fn) {
  res.on("close", fn);
}

function matchRoute(method, pathname) {
  const key = `${method} ${pathname}`;
  if (routes[key]) return { handler: routes[key], params: {} };

  for (const pattern of Object.keys(routes)) {
    const [m, ...parts] = pattern.split(" ");
    const pat = parts.join(" ");
    if (m !== method) continue;
    const patParts = pat.split("/");
    const pathParts = pathname.split("/").filter(Boolean);
    if (patParts.length !== pathParts.length) continue;
    const params = {};
    let match = true;
    for (let i = 0; i < patParts.length; i++) {
      if (patParts[i].startsWith(":")) {
        params[patParts[i].slice(1)] = pathParts[i];
      } else if (patParts[i] !== pathParts[i]) {
        match = false;
        break;
      }
    }
    if (match) return { handler: routes[pattern], params };
  }
  return null;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://127.0.0.1:${ROCKET_SERVER_PORT}`);
  const pathname = url.pathname.replace(/\/$/, "") || "/";

  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    });
    res.end();
    return;
  }

  if (pathname === "/health") {
    const result = await routes["GET /health"]();
    json(res, 200, result);
    return;
  }

  const matched = matchRoute(req.method ?? "GET", pathname);
  if (!matched) {
    json(res, 404, { ok: false, error: "Not found" });
    return;
  }

  const body = req.method === "POST" || req.method === "PUT" ? await readBody(req) : {};

  if (pathname === "/events" && req.method === "GET") {
    await matched.handler(req, res);
    return;
  }

  const result = await matched.handler(req, res, body, matched.params);
  if (result === null) return;
  const status = result.status ?? (result.ok === false ? 400 : 200);
  delete result.status;
  json(res, status, result);
});

server.listen(ROCKET_SERVER_PORT, "127.0.0.1", () => {
  console.log(`Rocket Man engine → http://127.0.0.1:${ROCKET_SERVER_PORT}`);
  console.log(`  RPA + E2E API ready for Cursor / local app`);
});

// Auto-launch browser when server starts standalone
if (process.env.ROCKET_AUTO_LAUNCH !== "0") {
  void engine.launchBrowser({ headless: false });
}

export { server };
