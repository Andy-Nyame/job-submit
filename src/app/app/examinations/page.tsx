import type { Metadata } from "next";

import { EmptyState } from "@/components/ui/empty-state";
import { requireOwner } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";

export const metadata: Metadata = { title: "Examinations" };

export default async function ExaminationsPage() {
  const owner = await requireOwner();
  const examinations = await prisma.examinationDefinition.findMany({ where: { OR: [{ document: { userId: owner.id } }, { subject: { userId: owner.id } }], status: "READY" }, orderBy: { updatedAt: "desc" }, include: { _count: { select: { sections: true } }, subject: { select: { name: true } } } });
  return <><div className="page-heading"><div><p className="eyebrow">Practice and assessment</p><h1>Examinations</h1><p>The foundation preserves original numbering, nested parts, marks, shared passages, diagrams, section rules, timed and untimed modes, and written question types.</p></div></div>{examinations.length ? <div className="document-list">{examinations.map((exam) => <article className="document-row" key={exam.id}><div className="document-title"><strong>{exam.title}</strong><small>{exam.subject?.name ?? "No subject"}</small></div><div className="document-meta"><strong>{exam.format.toLowerCase().replaceAll("_", " ")}</strong><span>Version {exam.version}</span></div><div className="document-meta"><span>{exam._count.sections} sections</span></div><span className="badge ready">ready</span></article>)}</div> : <div className="card"><EmptyState title="No examinations available" description="The data contracts are ready, but no incomplete or fabricated tests are shown. Examination reconstruction and execution belong to a later phase." /></div>}</>;
}
