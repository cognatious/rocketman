"use client";

import { useCallback, useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { getRocketApi } from "@/lib/rocket-client";

export default function TestsPage() {
  const [engineOnline, setEngineOnline] = useState(false);
  const [mode, setMode] = useState("idle");
  const [grep, setGrep] = useState("");
  const [running, setRunning] = useState(false);
  const [log, setLog] = useState("");
  const [lastResult, setLastResult] = useState<{ ok?: boolean; exitCode?: number } | null>(null);

  const refresh = useCallback(async () => {
    try {
      const api = getRocketApi();
      const s = await api.status();
      setEngineOnline(true);
      setMode(String(s.mode ?? "idle"));
    } catch {
      setEngineOnline(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const t = setInterval(refresh, 3000);
    return () => clearInterval(t);
  }, [refresh]);

  async function runTests() {
    setRunning(true);
    setLog("Running Playwright Test suite…\n");
    try {
      const api = getRocketApi();
      const r = await api.runE2E(grep ? { grep } : {});
      setLastResult(r);
      if (r.stdout) setLog((prev) => prev + String(r.stdout));
      if (r.stderr) setLog((prev) => prev + String(r.stderr));
      setLog((prev) => prev + `\nExit code: ${r.exitCode ?? "?"}`);
    } catch (e) {
      setLog(e instanceof Error ? e.message : "Test run failed");
    } finally {
      setRunning(false);
      await refresh();
    }
  }

  return (
    <AppShell engineOnline={engineOnline} mode={mode}>
      <h1 style={{ marginTop: 0 }}>E2E Tests</h1>
      <p style={{ color: "var(--muted)", marginBottom: 24 }}>
        Run Playwright Test specs from <code>e2e/</code> — deterministic pass/fail for deployment smoke
        checks. Trigger from here, CI, or <code>POST /e2e/run</code>.
      </p>

      {!engineOnline && (
        <div className="alert alert-warn">Local engine required to run tests via the desktop app.</div>
      )}

      <div className="panel">
        <div className="panel-title">Test runner</div>
        <div className="form-row">
          <label>Filter (--grep, optional)</label>
          <input value={grep} onChange={(e) => setGrep(e.target.value)} placeholder="smoke" />
        </div>
        <div className="toolbar">
          <button type="button" className="btn btn-primary" onClick={runTests} disabled={running || !engineOnline}>
            {running ? "Running…" : "Run E2E suite"}
          </button>
        </div>
        {lastResult && (
          <div className={`alert ${lastResult.ok ? "alert-info" : "alert-warn"}`} style={{ marginTop: 12 }}>
            {lastResult.ok ? "✓ All tests passed" : "✗ Some tests failed"} (exit {lastResult.exitCode})
          </div>
        )}
      </div>

      <div className="panel">
        <div className="panel-title">Output</div>
        <div className="log">{log || "No test run yet."}</div>
      </div>

      <div className="panel">
        <div className="panel-title">Add deployment tests</div>
        <p style={{ color: "var(--muted)", fontSize: "0.9rem", lineHeight: 1.6 }}>
          Create <code>e2e/your-app.spec.mjs</code> with Playwright Test assertions. Set{" "}
          <code>ROCKET_TEST_URL=https://staging.yourapp.com</code> to target a deploy. Wire CI:
        </p>
        <pre className="log" style={{ color: "#93c5fd" }}>
          {`curl -X POST http://127.0.0.1:3947/e2e/run \\
  -H 'Content-Type: application/json' \\
  -d '{"grep":"smoke"}'`}
        </pre>
      </div>
    </AppShell>
  );
}
