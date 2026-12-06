import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { EmptyState } from "@/components/ui/empty-state";
import { requireOwner } from "@/server/auth/session";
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
  const owner = await requireOwner();
  const { documentId } = await params;
  const document = await getOwnedDocument(owner.id, documentId);
  if (!document) notFound();
  const requestedView = (await searchParams).view;
  const view = views.some(([value]) => value === requestedView) ? requestedView : "notes";
  const note = document.studyNotes[0];

  return (
    <>
      <div className="page-heading">
        <div><p className="eyebrow">{document.subject?.name ?? "Study material"}</p><h1>{document.title}</h1><div className="document-facts"><span>{document.category.label}</span>{document.academicLevel ? <span>{document.academicLevel}</span> : null}{document.institution ? <span>{document.institution}</span> : null}{document.examinationYear ? <span>{document.examinationYear}</span> : null}<span>{document.pageCount ? `${document.pageCount} pages` : "Page count pending"}</span></div></div>
        <Link className="button secondary" href="/app/library">Back to library</Link>
      </div>
      <nav className="workspace-tabs" aria-label="Document workspace">
        {views.map(([value, label]) => <Link className={view === value ? "is-current" : ""} href={`/app/library/${document.id}?view=${value}`} key={value}>{label}</Link>)}
      </nav>

      {view === "notes" ? (
        <div className="study-layout">
          <aside className="card study-toc"><h2>Contents</h2>{note?.chapters.length ? note.chapters.map((chapter) => <p key={chapter.id}>{chapter.position}. {chapter.title}</p>) : <p>No generated chapters yet.</p>}</aside>
          <article className="card reading-surface">
            {note ? <><p className="eyebrow">Version {note.version} · {note.origin.toLowerCase().replaceAll("_", " ")}</p><h2>{note.title}</h2><p>This study note exists, but detailed section rendering will be introduced with the document intelligence phase.</p></> : <EmptyState title="Study notes have not been generated" description="The private original is ready as a source. PDF extraction and comprehensive educational note generation are deliberately reserved for Phase 2." />}
          </article>
        </div>
      ) : null}

      {view === "test" ? <div className="card"><EmptyState title="No examination is available" description="A Take a Test action will become active only after a real examination definition is reconstructed or generated. The execution engine is not part of Phase 1." /></div> : null}
      {view === "results" ? <div className="card"><EmptyState title="No results for this document" description="Submitted attempts, corrections, and explanations will appear here when the examination engine records them." /></div> : null}
      {view === "highlights" ? <div className="card"><EmptyState title="No saved highlights" description="Highlights and bookmarks have persisted data structures, but the reading interaction will arrive with generated notes." /></div> : null}
      {view === "original" ? <div className="card reading-surface"><h2>Original PDF</h2><p>{document.status === "STORED" ? "Open the unchanged private source in a separate browser tab." : "The original PDF is not yet available."}</p>{document.status === "STORED" ? <a className="button" href={`/api/documents/${document.id}/file`} rel="noreferrer" target="_blank">Open original PDF</a> : null}</div> : null}

      <section className="card settings-section" style={{ marginTop: 28 }}><h2>Document controls</h2><p>Deleting this source also removes its myExamPrep notes, references, progress, and examination foundations. The action cannot be undone.</p><form action={deleteDocumentAction}><input name="documentId" type="hidden" value={document.id} /><button className="button danger" type="submit">Delete document</button></form></section>
    </>
  );
}
