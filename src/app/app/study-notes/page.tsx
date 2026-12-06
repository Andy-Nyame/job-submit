import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/ui/empty-state";
import { requireOwner } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";

export const metadata: Metadata = { title: "Study Notes" };

export default async function StudyNotesPage() {
  const owner = await requireOwner();
  const notes = await prisma.studyNote.findMany({ where: { document: { userId: owner.id }, status: "READY" }, orderBy: { updatedAt: "desc" }, include: { document: { select: { id: true, title: true } }, _count: { select: { chapters: true } } } });
  return <><div className="page-heading"><div><p className="eyebrow">Reading workspace</p><h1>Study Notes</h1><p>Generated notes will preserve chapters, explanations, worked examples, concepts, diagrams, tables, and traceable source references.</p></div></div>{notes.length ? <div className="document-list">{notes.map((note) => <article className="document-row" key={note.id}><div className="document-title"><Link href={`/app/library/${note.document.id}`}>{note.title}</Link><small>From {note.document.title}</small></div><div className="document-meta"><strong>Version {note.version}</strong><span>{note.origin.toLowerCase().replaceAll("_", " ")}</span></div><div className="document-meta"><span>{note._count.chapters} chapters</span></div><Link className="link" href={`/app/library/${note.document.id}`}>Study</Link></article>)}</div> : <div className="card"><EmptyState title="No study notes yet" description="No fictional notes have been added. Phase 2 will extract real source content and create comprehensive, identifiable AI-generated notes." action={<Link className="link" href="/app/library">Open My Library</Link>} /></div>}</>;
}
