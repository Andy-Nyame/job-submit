import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { EmptyState } from "@/components/ui/empty-state";
import { ProcessingStatusPanel } from "@/components/library/processing-status-panel";
import { requireUser } from "@/server/auth/session";
import { getOwnedDocument } from "@/server/documents/documents";

import { deleteDocumentAction } from "../actions";

export const metadata: Metadata = { title: "Study workspace" };

const views = [
  ["notes", "Study Notes"],
  ["test", "Take a Test"],
  ["results", "Results"],
  ["highlights", "Saved Highlights"],
  ["original", "Original Document"],
] as const;

export default async function DocumentWorkspacePage({
  params,
  searchParams,
}: {
  params: Promise<{ documentId: string }>;
  searchParams: Promise<{ view?: string }>;
}) {
  const owner = await requireUser();
  const { documentId } = await params;
  const document = await getOwnedDocument(owner.id, documentId);
  if (!document) notFound();
  const requestedView = (await searchParams).view;
  const view = views.some(([value]) => value === requestedView) ? requestedView : "notes";
  const note = document.studyNotes[0];
  const job = document.processingJobs[0];

  return (
    <>
      <div className="page-heading">
        <div><p className="eyebrow">{document.subject?.name ?? "Study material"}</p><h1>{document.title}</h1><div className="document-facts"><span>{document.category.label}</span>{document.academicLevel ? <span>{document.academicLevel}</span> : null}{document.institution ? <span>{document.institution}</span> : null}{document.examinationYear ? <span>{document.examinationYear}</span> : null}<span>{document.pageCount ? `${document.pageCount} pages` : "Page count pending"}</span></div></div>
        <Link className="button secondary" href="/app/library">Back to library</Link>
      </div>
      {job ? <ProcessingStatusPanel job={job} /> : null}
      {document.extractionWarnings.length ? <section className="extraction-warnings" aria-label="Extraction warnings"><h2>Extraction attention</h2>{document.extractionWarnings.map((warning) => <div className="warning-row" key={warning.id}><strong>{warning.pageNumber ? `Page ${warning.pageNumber}` : "Document"}</strong><span>{warning.message}</span></div>)}</section> : null}
      <nav className="workspace-tabs" aria-label="Document workspace">
        {views.map(([value, label]) => <Link className={view === value ? "is-current" : ""} href={`/app/library/${document.id}?view=${value}`} key={value}>{label}</Link>)}
      </nav>

      {view === "notes" ? (
        <div className="study-layout">
          <aside className="card study-toc"><h2>Contents</h2>{note?.chapters.length ? note.chapters.map((chapter) => <p key={chapter.id}>{chapter.position}. {chapter.title}</p>) : <p>No generated chapters yet.</p>}</aside>
          <article className="card reading-surface">
            {note ? <><p className="eyebrow">Version {note.version} · {note.origin.toLowerCase().replaceAll("_", " ")} · {note.status.toLowerCase()}</p><h2>{note.title}</h2><p>{note.status === "READY" ? `${note.chapters.length} comprehensive lesson${note.chapters.length === 1 ? "" : "s"} are ready to study.` : `${note.chapters.length} completed lesson${note.chapters.length === 1 ? "" : "s"} can already be read while generation continues.`}</p><Link className="button" href={`/app/study-notes/${note.id}`}>Open study reader</Link></> : <EmptyState title="Study notes have not been generated" description="Run the persisted document job to extract this PDF and generate grounded lessons. Manual note import remains available if Ollama is offline." action={<Link className="link" href="/app/study-notes/import">Import notes manually</Link>} />}
          </article>
        </div>
      ) : null}

      {view === "test" ? <div className="card reading-surface"><h2>Original questions</h2>{document.examinations.length ? <>{document.examinations.flatMap((exam) => exam.sections).map((section) => <section key={section.id}><h3>{section.title}</h3>{section.instructions ? <p className="source-callout">{section.instructions}</p> : null}<ol className="question-review">{section.questions.map((question) => <li key={question.id} value={question.position}><strong>{question.numberLabel}</strong> {question.prompt}{question.options.length ? <ol type="A">{question.options.map((option) => <li key={option.id}>{typeof option.content === "object" && option.content && "text" in option.content ? String(option.content.text) : "Option retained"}</li>)}</ol> : null}<small>Source page {question.sourcePageNumber ?? "needs review"} · extraction confidence {question.extractionConfidence ?? "unscored"}%</small></li>)}</ol></section>)}</> : <EmptyState title="No examination questions identified" description="This document may be study material, or its question formatting may require manual entry." />}<div className="take-test-prep"><strong>Take a Test</strong><p>The original questions are persisted for Phase 3. Examination execution and marking are not yet available.</p><button className="button" disabled type="button">Test engine coming in Phase 3</button></div></div> : null}
      {view === "results" ? <div className="card"><EmptyState title="No results for this document" description="Submitted attempts, corrections, and explanations will appear here when the examination engine records them." /></div> : null}
      {view === "highlights" ? <div className="card"><EmptyState title="No saved highlights" description="Highlights and bookmarks have persisted data structures, but the reading interaction will arrive with generated notes." /></div> : null}
      {view === "original" ? <div className="card reading-surface"><h2>Original PDF</h2><p>{document.uploadedAt ? "Open the unchanged private source in a separate browser tab." : "The original PDF is not yet available."}</p>{document.uploadedAt ? <a className="button" href={`/api/documents/${document.id}/file`} rel="noreferrer" target="_blank">Open original PDF</a> : null}</div> : null}

      <section className="card settings-section" style={{ marginTop: 28 }}><h2>Document controls</h2><p>Deleting this source also removes its myExamPrep notes, references, progress, and examination foundations. The action cannot be undone.</p><form action={deleteDocumentAction}><input name="documentId" type="hidden" value={document.id} /><button className="button danger" type="submit">Delete document</button></form></section>
    </>
  );
}
