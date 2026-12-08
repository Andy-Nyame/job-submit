"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface ProcessingJobView {
  completedUnits: number;
  currentStage: string | null;
  errors: Array<{ id: string; message: string; retryable: boolean }>;
  id: string;
  progress: number;
  status: string;
  totalUnits: number | null;
}

export function ProcessingStatusPanel({ job }: { job: ProcessingJobView }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const active = job.status === "PENDING" || job.status === "RUNNING";
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => router.refresh(), 5000);
    return () => window.clearInterval(timer);
  }, [active, router]);

  async function mutate(action: "cancel" | "retry" | "run") {
    setBusy(true);
    try {
      await fetch(`/api/processing/${job.id}`, { body: JSON.stringify({ action }), headers: { "Content-Type": "application/json" }, method: "PATCH" });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return <section className="card processing-panel" aria-live="polite">
    <div className="panel-header"><div><p className="eyebrow">Document intelligence</p><h2>{job.currentStage ?? "Waiting to begin"}</h2></div><span className={`badge ${job.status.toLowerCase()}`}>{job.status.replaceAll("_", " ").toLowerCase()}</span></div>
    {job.totalUnits ? <p className="muted">{job.completedUnits} of {job.totalUnits} persisted processing units complete. {job.progress}% is derived from those completed units.</p> : <p className="muted">The job is persisted and will not duplicate when this page is refreshed.</p>}
    <progress max={job.totalUnits ?? 1} value={job.completedUnits} aria-label="Processing progress" />
    {job.errors.map((error) => <div className="form-message" key={error.id}>{error.message}</div>)}
    <div className="form-actions">
      {job.status === "PENDING" ? <button className="button" disabled={busy} onClick={() => mutate("run")} type="button">{busy ? "Processing…" : "Process now"}</button> : null}
      {job.status === "RUNNING" ? <button className="button secondary" disabled={busy} onClick={() => mutate("cancel")} type="button">Request cancellation</button> : null}
      {["FAILED", "CANCELLED"].includes(job.status) ? <button className="button" disabled={busy} onClick={() => mutate("retry")} type="button">Retry from checkpoint</button> : null}
      <span className="muted">For resilient local processing, run <code>npm run worker</code> in a second terminal.</span>
    </div>
  </section>;
}
