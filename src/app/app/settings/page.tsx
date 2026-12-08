import type { Metadata } from "next";

import { site } from "@/config/site";
import { isDocumentStorageConfigured } from "@/config/env";
import { requireUser } from "@/server/auth/session";
import { checkUserOllama } from "@/server/ai/status";
import { getPreferences } from "@/server/settings/preferences";

import { updateSettingsAction } from "./actions";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  const owner = await requireUser();
  const preferences = await getPreferences(owner.id);
  const [query, ai] = await Promise.all([searchParams, checkUserOllama(owner.id)]);
  return (
    <>
      <div className="page-heading"><div><p className="eyebrow">Workspace preferences</p><h1>Settings</h1><p>These settings are persisted for your authenticated account. AI provider details remain server-side.</p></div></div>
      {query.saved ? <div className="form-message form-success" style={{ marginBottom: 18 }}>Settings saved.</div> : null}
      {query.error ? <div className="form-message" style={{ marginBottom: 18 }}>{query.error}</div> : null}
      <form action={updateSettingsAction}>
        <section className="card settings-section">
          <h2>Study preferences</h2><p>Choose how myExamPrep addresses you and prepares future examination defaults.</p>
          <div className="form-grid">
            <div className="field"><label htmlFor="displayName">Student display name</label><input className="input" defaultValue={owner.displayName} id="displayName" maxLength={120} name="displayName" required /></div>
            <div className="field"><label htmlFor="appearance">Appearance</label><select className="select" defaultValue={preferences.appearance} id="appearance" name="appearance"><option value="SYSTEM">Follow system</option><option value="LIGHT">Light</option><option value="DARK">Dark</option></select></div>
            <div className="field"><label htmlFor="defaultExaminationMode">Default examination mode</label><select className="select" defaultValue={preferences.defaultExaminationMode} id="defaultExaminationMode" name="defaultExaminationMode"><option value="UNTIMED">Untimed practice</option><option value="TIMED">Timed examination</option></select></div>
            <div className="field"><label htmlFor="defaultExaminationMinutes">Default duration (minutes)</label><input className="input" defaultValue={preferences.defaultExaminationMinutes} id="defaultExaminationMinutes" max={600} min={5} name="defaultExaminationMinutes" required type="number" /></div>
          </div>
        </section>

        <section className="card settings-section">
          <h2>Local AI provider</h2><p>myExamPrep checks the existing Ollama service only. It never downloads a model, alters Ollama, or exposes the endpoint to the browser.</p>
          <div className="form-grid">
            <div className="field full"><label htmlFor="ollamaEndpoint">Ollama endpoint</label><input className="input" defaultValue={preferences.ollamaEndpoint} id="ollamaEndpoint" maxLength={500} name="ollamaEndpoint" required type="url" /><small>A cloud-hosted app normally cannot reach a Mac&apos;s 127.0.0.1 endpoint.</small></div>
            <div className="field"><label htmlFor="ollamaModel">Model identifier</label><input className="input" defaultValue={preferences.ollamaModel} id="ollamaModel" maxLength={160} name="ollamaModel" required /></div>
            <div className="field"><label htmlFor="ollamaTimeoutMs">Generation timeout (milliseconds)</label><input className="input" defaultValue={preferences.ollamaTimeoutMs} id="ollamaTimeoutMs" max={600000} min={10000} name="ollamaTimeoutMs" required step={1000} type="number" /></div>
          </div>
          <div className="status-row"><strong>Provider status</strong><span>{ai.message}</span></div>
          <div className="status-row"><strong>Configured model</strong><span>{ai.model} · {ai.modelAvailable ? "available" : "not available"}</span></div>
        </section>

        <section className="card settings-section">
          <h2>System status</h2><p>Infrastructure status is reported honestly; unavailable services do not become simulated successes.</p>
          <div className="status-row"><strong>Private document storage</strong><span>{isDocumentStorageConfigured() ? "Configured with Vercel Blob" : "Not configured"}</span></div>
          <div className="status-row"><strong>Application version</strong><span>{site.version}</span></div>
          <div className="status-row"><strong>OCR</strong><span>Unavailable — scanned pages require manual correction</span></div>
          <div className="status-row"><strong>Reserved for later</strong><span>Full examination execution and written-answer marking</span></div>
        </section>
        <div className="form-actions"><button className="button" type="submit">Save settings</button></div>
      </form>
    </>
  );
}
