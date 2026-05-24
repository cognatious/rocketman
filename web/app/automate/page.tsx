"use client";

import { useCallback, useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import { getRocketApi } from "@/lib/rocket-client";

type Step = {
  id?: string;
  type: string;
  selector?: string;
  url?: string;
  value?: string;
  text?: string;
};

export default function AutomatePage() {
  const [engineOnline, setEngineOnline] = useState(false);
  const [mode, setMode] = useState("idle");
  const [steps, setSteps] = useState<Step[]>([]);
  const [recording, setRecording] = useState(false);
  const [workflowName, setWorkflowName] = useState("My workflow");
  const [saved, setSaved] = useState<{ id: string; name: string; steps: Step[] }[]>([]);
  const [log, setLog] = useState("");
  const [variables, setVariables] = useState('{"email": "you@example.com"}');

  const refresh = useCallback(async () => {
    try {
      const api = getRocketApi();
      const s = await api.status();
      setEngineOnline(true);
      setMode(String(s.mode ?? "idle"));
      setRecording(s.mode === "recording");
      const list = await api.listWorkflows();
      if (list.workflows) setSaved(list.workflows as typeof saved);
    } catch {
      setEngineOnline(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
    const t = setInterval(refresh, 2000);
    return () => clearInterval(t);
  }, [refresh]);

  async function startRecord() {
    const api = getRocketApi();
    const r = await api.recordStart();
    if (r.ok) {
      setSteps([]);
      setRecording(true);
      setLog("Recording… interact with the Playwright Chromium window.");
    } else {
      setLog(String(r.error ?? "Could not start recording"));
    }
  }

  async function stopRecord() {
    const api = getRocketApi();
    const r = await api.recordStop();
    setRecording(false);
    if (r.steps) setSteps(r.steps as Step[]);
    setLog(`Captured ${(r.steps as Step[])?.length ?? 0} steps.`);
    await refresh();
  }

  async function saveWorkflow() {
    const api = getRocketApi();
    const r = await api.saveWorkflow({
      name: workflowName,
      kind: "rpa",
      steps,
    });
    if (r.ok) {
      setLog(`Saved workflow: ${workflowName}`);
      await refresh();
    } else {
      setLog(String(r.error ?? "Save failed"));
    }
  }

  async function replay(wf: { name: string; steps: Step[] }) {
    const api = getRocketApi();
    let vars = {};
    try {
      vars = JSON.parse(variables);
    } catch {
      setLog("Invalid variables JSON");
      return;
    }
    setLog(`Replaying "${wf.name}"…`);
    const r = await api.runWorkflow({ name: wf.name, steps: wf.steps, kind: "rpa" }, vars as Record<string, string>);
    setLog(r.ok ? "Replay complete." : String(r.error ?? "Replay failed"));
    await refresh();
  }

  async function replayCurrent() {
    await replay({ name: workflowName, steps });
  }

  return (
    <AppShell engineOnline={engineOnline} mode={mode}>
      <h1 style={{ marginTop: 0 }}>RPA Automate</h1>
      <p style={{ color: "var(--muted)", marginBottom: 24 }}>
        Record actions in the Playwright browser window, save workflows, replay with{" "}
        <code>{`{{variables}}`}</code>. Better than monkey-see-monkey-do: Playwright locators + fallbacks.
      </p>

      {!engineOnline && (
        <div className="alert alert-warn">Start the local engine (desktop app or npm run dev:server).</div>
      )}

      <div className="toolbar">
        {!recording ? (
          <button type="button" className="btn btn-danger" onClick={startRecord} disabled={!engineOnline}>
            ● Record
          </button>
        ) : (
          <button type="button" className="btn btn-secondary" onClick={stopRecord}>
            ■ Stop
          </button>
        )}
        <button type="button" className="btn btn-primary" onClick={replayCurrent} disabled={!steps.length}>
          ▶ Replay
        </button>
        <button type="button" className="btn btn-secondary" onClick={saveWorkflow} disabled={!steps.length}>
          Save workflow
        </button>
      </div>

      <div className="two-col">
        <div className="panel">
          <div className="panel-title">Workflow</div>
          <div className="form-row">
            <label>Name</label>
            <input value={workflowName} onChange={(e) => setWorkflowName(e.target.value)} />
          </div>
          <div className="form-row">
            <label>Variables (JSON)</label>
            <textarea value={variables} onChange={(e) => setVariables(e.target.value)} />
          </div>
          <div className="panel-title">Recorded steps ({steps.length})</div>
          <ul className="step-list">
            {steps.map((s, i) => (
              <li key={s.id ?? i}>
                <strong>{s.type}</strong>{" "}
                {s.selector && <span>{s.selector}</span>}
                {s.url && <span>{s.url}</span>}
                {s.value && <span> = {s.value}</span>}
              </li>
            ))}
            {!steps.length && <li>No steps yet — hit Record and use the browser window.</li>}
          </ul>
        </div>

        <div className="panel">
          <div className="panel-title">Saved workflows</div>
          <ul className="step-list">
            {saved.map((wf) => (
              <li key={wf.id} style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <span>
                  {wf.name} ({wf.steps?.length ?? 0} steps)
                </span>
                <button type="button" className="btn btn-secondary" style={{ padding: "4px 12px" }} onClick={() => replay(wf)}>
                  Run
                </button>
              </li>
            ))}
            {!saved.length && <li>No saved workflows yet.</li>}
          </ul>
          <div className="panel-title" style={{ marginTop: 16 }}>
            Log
          </div>
          <div className="log">{log || "Ready."}</div>
        </div>
      </div>
    </AppShell>
  );
}
