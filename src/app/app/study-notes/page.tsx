import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";

export const metadata: Metadata = { title: "Study Notes" };

export default async function StudyNotesPage() {
  const owner = await requireUser();
  const notes = await prisma.studyNote.findMany({ where: { userId: owner.id, status: { in: ["READY", "GENERATING"] } }, orderBy: { updatedAt: "desc" }, include: { document: { select: { id: true, title: true } }, subject: { select: { name: true } }, readingProgress: { where: { userId: owner.id }, take: 1 }, _count: { select: { chapters: true } } } });
  return <><div className="page-heading"><div><p className="eyebrow">Reading workspace</p><h1>Study Notes</h1><p>Read comprehensive lessons, continue from persisted progress, search, annotate, and correct generated content.</p></div><div className="heading-actions"><Link className="button secondary" href="/app/study-notes/packs">Subject packs</Link><Link className="button" href="/app/study-notes/import">Import notes</Link></div></div>{notes.length ? <div className="document-list">{notes.map((note) => <article className="document-row" key={note.id}><div className="document-title"><Link href={`/app/study-notes/${note.id}`}>{note.title}</Link><small>{note.document ? `From ${note.document.title}` : `${note.subject?.name ?? "Independent material"} · manual/private content`}</small></div><div className="document-meta"><strong>Version {note.version}</strong><span>{note.origin.toLowerCase().replaceAll("_", " ")} · {note.status.toLowerCase()}</span></div><div className="document-meta"><span>{note._count.chapters} chapters · {Math.round((note.readingProgress[0]?.progressBasisPoints ?? 0) / 100)}% marked complete</span></div><Link className="link" href={`/app/study-notes/${note.id}`}>{note.readingProgress.length ? "Continue" : "Study"}</Link></article>)}</div> : <div className="card"><EmptyState title="No study notes yet" description="Upload a selectable-text PDF for local generation, or import prepared notes now without AI." action={<Link className="link" href="/app/study-notes/import">Import prepared notes</Link>} /></div>}</>;
}
