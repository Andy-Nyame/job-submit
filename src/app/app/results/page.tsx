import type { Metadata } from "next";

import { EmptyState } from "@/components/ui/empty-state";
import { requireOwner } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";

export const metadata: Metadata = { title: "My Results" };

export default async function ResultsPage() {
  const owner = await requireOwner();
  const attempts = await prisma.examinationAttempt.findMany({ where: { userId: owner.id, status: { in: ["SUBMITTED", "MARKING_PENDING", "PARTIALLY_MARKED", "COMPLETED"] } }, orderBy: { createdAt: "desc" }, include: { examination: { select: { title: true } }, markingResult: true } });
  return <><div className="page-heading"><div><p className="eyebrow">Performance history</p><h1>My Results</h1><p>Completed attempts will keep their examination, answer-key, and marking-scheme versions so later edits never rewrite historical results.</p></div></div>{attempts.length ? <div className="document-list">{attempts.map((attempt) => <article className="document-row" key={attempt.id}><div className="document-title"><strong>{attempt.examination.title}</strong><small>{attempt.status.toLowerCase().replaceAll("_", " ")}</small></div><div className="document-meta"><strong>{attempt.markingResult?.percentage ? `${attempt.markingResult.percentage}%` : "Marking pending"}</strong><span>{attempt.submittedAt?.toLocaleDateString() ?? "Not submitted"}</span></div><div className="document-meta"><span>Exam v{attempt.examinationVersion}</span></div><span className="badge">recorded</span></article>)}</div> : <div className="card"><EmptyState title="No results recorded" description="Results, corrections, explanations, and links back to relevant notes will appear only after real examination attempts are submitted and marked." /></div>}</>;
}
