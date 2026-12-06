import type { Metadata } from "next";

import { EmptyState } from "@/components/ui/empty-state";
import { requireOwner } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";

export const metadata: Metadata = { title: "Smart Revision" };

export default async function RevisionPage() {
  const owner = await requireOwner();
  const progress = await prisma.studyProgress.findMany({ where: { userId: owner.id }, orderBy: { lastActivityAt: "desc" }, include: { document: { select: { title: true } }, subject: { select: { name: true } } } });
  return <><div className="page-heading"><div><p className="eyebrow">Focused follow-up</p><h1>Smart Revision</h1><p>This workspace will use actual study and question-level evidence to prioritize weak areas without inventing mastery scores.</p></div></div>{progress.length ? <div className="document-list">{progress.map((item) => <article className="document-row" key={item.id}><div className="document-title"><strong>{item.subject?.name ?? item.document?.title ?? "Study activity"}</strong><small>Last activity {item.lastActivityAt.toLocaleDateString()}</small></div><div className="document-meta"><strong>{(item.masteryBasisPoints / 100).toFixed(0)}%</strong><span>recorded mastery</span></div><div className="document-meta"><span>{item.attemptedQuestions} questions attempted</span></div><span className="badge">tracked</span></article>)}</div> : <div className="card"><EmptyState title="No revision evidence yet" description="Smart revision needs real study progress and examination feedback. It will remain empty until those records exist." /></div>}</>;
}
