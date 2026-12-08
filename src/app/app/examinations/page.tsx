import type { Metadata } from "next";
import Link from "next/link";

import { EmptyState } from "@/components/ui/empty-state";
import { requireUser } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";

export const metadata: Metadata = { title: "Examinations" };

export default async function ExaminationsPage() {
  const owner = await requireUser();
  const examinations = await prisma.examinationDefinition.findMany({ where: { userId: owner.id }, orderBy: { updatedAt: "desc" }, include: { _count: { select: { sections: true } }, sections: { select: { _count: { select: { questions: true } } } }, subject: { select: { name: true } } } });
  return <><div className="page-heading"><div><p className="eyebrow">Practice and assessment</p><h1>Examinations</h1><p>Review preserved original questions and correct extraction before Phase 3 uses them for timed or untimed attempts.</p></div></div>{examinations.length ? <div className="document-list">{examinations.map((exam) => <article className="document-row" key={exam.id}><div className="document-title"><Link href={`/app/examinations/${exam.id}`}>{exam.title}</Link><small>{exam.subject?.name ?? "No subject"}</small></div><div className="document-meta"><strong>{exam.format.toLowerCase().replaceAll("_", " ")}</strong><span>Version {exam.version} · {exam.origin.toLowerCase().replaceAll("_", " ")}</span></div><div className="document-meta"><span>{exam.sections.reduce((sum, section) => sum + section._count.questions, 0)} questions</span></div><Link className="link" href={`/app/examinations/${exam.id}`}>Review</Link></article>)}</div> : <div className="card"><EmptyState title="No examinations available" description="Upload an examination paper or manually import questions. No fabricated tests are shown." /></div>}</>;
}
