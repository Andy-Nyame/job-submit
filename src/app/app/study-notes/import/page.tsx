import Link from "next/link";

import { importStudyContentAction } from "./actions";

const messages: Record<string, string> = {
  content: "Paste at least 20 characters of study content.",
  details: "Enter a valid title and subject.",
  questions: "Question JSON is invalid. Check the documented shape.",
  structured: "Structured note JSON is invalid. Check the documented shape.",
};

export default async function ImportStudyContentPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return <><header className="page-heading"><div><p className="eyebrow">AI-independent fallback</p><h1>Import study content</h1><p>Paste prepared notes or validated structured content. Manual imports remain clearly identified and do not require Ollama.</p></div><Link className="button secondary" href="/app/study-notes">Back to notes</Link></header>{error && messages[error] ? <div className="form-message">{messages[error]}</div> : null}<form action={importStudyContentAction} className="card settings-section manual-import-form"><div className="form-grid"><div className="field"><label htmlFor="title">Study-note title</label><input className="input" id="title" name="title" maxLength={240} required /></div><div className="field"><label htmlFor="subject">Subject</label><input className="input" id="subject" name="subject" maxLength={160} required /></div><div className="field full"><label htmlFor="content">Prepared study notes</label><textarea className="input textarea import-textarea" id="content" name="content" placeholder="Paste comprehensive notes. Markdown headings beginning with # or ## become sections." /></div><details className="field full import-details"><summary>Structured note import (optional)</summary><label htmlFor="structuredJson">JSON content</label><textarea className="input textarea code-input" id="structuredJson" name="structuredJson" placeholder={'{"chapters":[{"title":"Topic","sections":[{"heading":"Concept","content":"Detailed lesson..."}]}]}'}/></details><details className="field full import-details"><summary>Original questions and marking content (optional)</summary><label htmlFor="questionsJson">Questions JSON</label><textarea className="input textarea code-input" id="questionsJson" name="questionsJson" placeholder={'[{"number":"1(a)","prompt":"Explain...","type":"LONG_WRITTEN_ANSWER","marks":10,"options":[]}]'} /><label htmlFor="answerKeyJson">Objective answer key JSON</label><textarea className="input textarea code-input" id="answerKeyJson" name="answerKeyJson" placeholder={'{"1":"B"}'} /><label htmlFor="markingScheme">Marking-scheme content</label><textarea className="input textarea" id="markingScheme" name="markingScheme" /></details></div><div className="form-actions"><button className="button" type="submit">Import and open reader</button><span className="muted">Imported answer keys remain unverified until explicitly reviewed.</span></div></form></>;
}
