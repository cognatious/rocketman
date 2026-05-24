"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import AppShell from "@/components/AppShell";
import { getRocketApi } from "@/lib/rocket-client";

export default function HomePage() {
  const [engineOnline, setEngineOnline] = useState(false);
  const [mode, setMode] = useState("idle");
  const [url, setUrl] = useState("https://example.com");
  const [currentUrl, setCurrentUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
    try {
      const api = getRocketApi();
      const s = await api.status();
      setEngineOnline(s.mode !== undefined || s.ok === true);
      if (typeof s.mode === "string") setMode(s.mode);
      if (typeof s.url === "string") setCurrentUrl(s.url);
    } catch {
      setEngineOnline(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const t = setInterval(refresh, 3000);
    return () => clearInterval(t);
  }, [refresh]);

  async function launch() {
    setLoading(true);
    setMessage("");
    try {
      const api = getRocketApi();
      const r = await api.launch();
      setMessage(r.ok ? "Chromium launched." : (r.error as string) ?? "Launch failed");
      await refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Launch failed");
    } finally {
      setLoading(false);
    }
  }

  async function go() {
    setLoading(true);
    setMessage("");
    try {
      const api = getRocketApi();
      const r = await api.navigate(url);
      setMessage(r.ok ? `Navigated to ${r.url}` : (r.error as string) ?? "Navigate failed");
      await refresh();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Navigate failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell engineOnline={engineOnline} mode={mode}>
      <section className="hero">
        <h1>Rocket Man</h1>
        <p>
          A proprietary Chromium browser powered by Playwright — record human workflows (RPA) and
          run deployment smoke tests (E2E) from one local app. Control it from here or via REST at{" "}
          <code>localhost:3947</code>.
        </p>
        {!engineOnline && (
          <div className="alert alert-warn">
            Local Playwright engine not detected. Open the <Link href="/download">desktop app</Link> or run{" "}
            <code>npm run dev:server</code> from the rocketman folder.
          </div>
        )}
      </section>

      <div className="panel">
        <div className="panel-title">Browser control</div>
        <div className="toolbar">
          <button type="button" className="btn btn-primary" onClick={launch} disabled={loading}>
            Launch Chromium
          </button>
          <div className="url-bar">
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              onKeyDown={(e) => e.key === "Enter" && go()}
            />
            <button type="button" className="btn btn-secondary" onClick={go} disabled={loading || !engineOnline}>
              Go
            </button>
          </div>
        </div>
        {currentUrl && (
          <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--muted)" }}>
            Current: <code>{currentUrl}</code>
          </p>
        )}
        {message && <p style={{ marginTop: 12, color: "var(--accent2)" }}>{message}</p>}
      </div>

      <div className="grid">
        <div className="card">
          <h3>⚡ RPA — Automate</h3>
          <p>Record clicks and typing in the Playwright browser, save workflows, replay with variables.</p>
          <Link href="/automate" className="btn btn-primary">
            Open Automate
          </Link>
        </div>
        <div className="card">
          <h3>🧪 E2E — Test</h3>
          <p>Run Playwright Test specs against deployments. Pass/fail assertions for CI and smoke checks.</p>
          <Link href="/tests" className="btn btn-primary">
            Open Tests
          </Link>
        </div>
        <div className="card">
          <h3>🚀 Download Mac app</h3>
          <p>Pre-built DMG with Playwright Chromium bundled — no local build required.</p>
          <Link href="/download" className="btn btn-primary">
            Download Rocket Man
          </Link>
        </div>
      </div>
    </AppShell>
  );
}
