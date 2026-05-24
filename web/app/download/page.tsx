"use client";

import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";

type ReleaseAsset = {
  name: string;
  url: string;
  sizeMb: number;
};

type ReleaseInfo = {
  ok: boolean;
  version?: string;
  releaseUrl?: string;
  assets?: ReleaseAsset[];
  error?: string;
  repo?: string;
};

function archLabel(name: string) {
  if (name.includes("arm64")) return "Apple Silicon (M1/M2/M3/M4)";
  if (name.includes("x64") || name.includes("x86")) return "Intel Mac";
  return "macOS";
}

export default function DownloadPage() {
  const [release, setRelease] = useState<ReleaseInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/download/latest", { cache: "no-store" })
      .then((r) => r.json())
      .then((data) => setRelease(data))
      .catch(() => setRelease({ ok: false, error: "Could not load release info" }))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppShell>
      <h1 style={{ marginTop: 0 }}>Download Rocket Man</h1>
      <p style={{ color: "var(--muted)", maxWidth: 620, lineHeight: 1.6 }}>
        Install the full desktop app — Playwright Chromium, local REST API (port 3947), RPA + E2E.
        No Node.js or Electron build tools required on your Mac.
      </p>

      <div className="panel" style={{ marginTop: 24 }}>
        <div className="panel-title">macOS installer (.dmg)</div>

        {loading && <p style={{ color: "var(--muted)" }}>Checking for latest release…</p>}

        {!loading && release?.ok && release.assets && release.assets.length > 0 && (
          <>
            <p style={{ marginBottom: 16 }}>
              Latest version: <strong>{release.version}</strong>
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {release.assets.map((asset) => (
                <a
                  key={asset.url}
                  href={asset.url}
                  className="btn btn-primary"
                  style={{ textDecoration: "none", width: "fit-content" }}
                >
                  ⬇ Download {archLabel(asset.name)} — {asset.sizeMb} MB
                </a>
              ))}
            </div>
            <p style={{ fontSize: "0.85rem", color: "var(--muted)", marginTop: 16 }}>
              After download: open the DMG, drag <strong>Rocket Man</strong> to Applications.
            </p>
            <div className="alert alert-info" style={{ marginTop: 12 }}>
              <strong>macOS says “damaged”?</strong> Safari quarantines unsigned apps — it is not
              actually broken. In Terminal, run:
              <pre className="log" style={{ marginTop: 8, marginBottom: 0, fontSize: "0.8rem" }}>
                {`xattr -cr /Applications/Rocket\\ Man.app`}
              </pre>
              Then open Rocket Man normally. Or right-click → Open the first time.
            </div>
            {release.releaseUrl && (
              <p style={{ fontSize: "0.85rem" }}>
                <a href={release.releaseUrl} target="_blank" rel="noreferrer">
                  All releases on GitHub
                </a>
              </p>
            )}
          </>
        )}

        {!loading && (!release?.ok || !release.assets?.length) && (
          <div className="alert alert-warn">
            <p style={{ margin: "0 0 8px" }}>
              {release?.error ?? "No DMG published yet."}
            </p>
            <p style={{ margin: 0, fontSize: "0.9rem" }}>
              Releases are built automatically on GitHub when a version tag is pushed (e.g.{" "}
              <code>v1.0.0</code>). Repo:{" "}
              <a
                href={`https://github.com/${release?.repo ?? "cognatious/rocketman"}/actions`}
                target="_blank"
                rel="noreferrer"
              >
                View build status
              </a>
            </p>
          </div>
        )}
      </div>

      <div className="grid" style={{ marginTop: 24 }}>
        <div className="card">
          <h3>What you get</h3>
          <ul style={{ color: "var(--muted)", fontSize: "0.9rem", paddingLeft: 18, lineHeight: 1.7 }}>
            <li>Playwright Chromium (bundled — no separate install)</li>
            <li>RPA record & replay</li>
            <li>E2E test runner</li>
            <li>Local API at localhost:3947 for Cursor</li>
          </ul>
        </div>
        <div className="card">
          <h3>🔌 Local API</h3>
          <code style={{ display: "block", marginBottom: 8 }}>http://127.0.0.1:3947</code>
          <p style={{ color: "var(--muted)", fontSize: "0.85rem", margin: 0 }}>
            Starts automatically when you open the app.
          </p>
        </div>
      </div>
    </AppShell>
  );
}
