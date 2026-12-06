import Link from "next/link";

import { EmptyState } from "@/components/ui/empty-state";
import { UploadIcon } from "@/components/ui/icons";
import { requireOwner } from "@/server/auth/session";
import { checkUserOllama } from "@/server/ai/status";
import { prisma } from "@/server/db/prisma";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default async function OverviewPage() {
  const owner = await requireOwner();
  const [documents, attempts, progress, ai] = await Promise.all([
    prisma.uploadedDocument.findMany({
      where: { userId: owner.id },
      orderBy: { createdAt: "desc" },
      take: 4,
      include: { subject: { select: { name: true } } },
    }),
    prisma.examinationAttempt.findMany({
      where: { userId: owner.id },
      orderBy: { createdAt: "desc" },
      take: 4,
      include: { examination: { select: { title: true } }, markingResult: true },
    }),
    prisma.studyProgress.aggregate({
      where: { userId: owner.id },
      _sum: { attemptedQuestions: true, completedSections: true, correctQuestions: true },
    }),
    checkUserOllama(owner.id),
  ]);

  const completedAttempts = attempts.filter((attempt) => attempt.status === "COMPLETED").length;
  const attempted = progress._sum.attemptedQuestions ?? 0;
  const correct = progress._sum.correctQuestions ?? 0;

  return (
    <>
      <section className="card overview-hero">
        <div>
          <p className="eyebrow">{greeting()}, {owner.displayName}</p>
          <h1>What will you prepare for today?</h1>
          <p>Start with a PDF you already trust. myExamPrep keeps the original private and prepares a clear path from source material to notes, tests, corrections, and revision.</p>
          <Link className="button" href="/app/library#upload"><UploadIcon />Upload study material</Link>
        </div>
        <aside className="start-guide">
          <strong>How to begin</strong>
          <ol><li>Upload one educational PDF.</li><li>Keep the original available for reference.</li><li>Generate study notes in Phase 2.</li><li>Turn verified content into practice.</li></ol>
        </aside>
      </section>

      <div className="section-heading"><h2>Learning progress</h2><p>Only recorded activity is shown</p></div>
      <section className="metric-grid" aria-label="Learning progress overview">
        <div className="card metric"><span className="metric-label">Documents</span><strong className="metric-value">{documents.length}</strong><span className="metric-note">recently available</span></div>
        <div className="card metric"><span className="metric-label">Sections studied</span><strong className="metric-value">{progress._sum.completedSections ?? 0}</strong><span className="metric-note">recorded completions</span></div>
        <div className="card metric"><span className="metric-label">Tests completed</span><strong className="metric-value">{completedAttempts}</strong><span className="metric-note">in recent attempts</span></div>
        <div className="card metric"><span className="metric-label">Verified answers</span><strong className="metric-value">{attempted ? `${correct}/${attempted}` : "—"}</strong><span className="metric-note">no estimate when empty</span></div>
      </section>

      <section className="two-column">
        <div>
          <div className="section-heading"><h2>Continue studying</h2><Link href="/app/study-notes">View notes</Link></div>
          <div className="card panel">
            <EmptyState title="Nothing in progress yet" description="Reading progress will appear after a source document has study content. Upload a PDF to create your first source record." action={<Link className="link" href="/app/library#upload">Open My Library</Link>} />
          </div>
        </div>
        <div>
          <div className="section-heading"><h2>AI processing</h2><Link href="/app/settings">Configure</Link></div>
          <div className="card panel">
            <div className="availability"><span className={`availability-indicator${ai.available ? " online" : ""}`} /><div><strong>{ai.available ? "Ollama is ready" : "AI processing unavailable"}</strong><span>{ai.message}</span></div></div>
            <p className="muted" style={{ fontSize: 12, marginTop: 16 }}>Navigation, private storage, original PDFs, existing content, timing, objective marking, history, progress, and settings remain usable without AI.</p>
          </div>
        </div>
      </section>

      <section className="two-column">
        <div>
          <div className="section-heading"><h2>Recent documents</h2><Link href="/app/library">View library</Link></div>
          <div className="card panel">
            {documents.length ? <div className="document-list">{documents.map((document) => <div className="document-title" key={document.id}><Link href={`/app/library/${document.id}`}>{document.title}</Link><small>{document.subject?.name ?? "No subject"} · {document.status.toLowerCase()}</small></div>)}</div> : <EmptyState title="No study materials" description="Your private document library is empty. Upload a PDF to get started." />}
          </div>
        </div>
        <div>
          <div className="section-heading"><h2>Recent attempts</h2><Link href="/app/results">View results</Link></div>
          <div className="card panel">
            {attempts.length ? <div className="document-list">{attempts.map((attempt) => <div className="document-title" key={attempt.id}><strong>{attempt.examination.title}</strong><small>{attempt.status.toLowerCase().replaceAll("_", " ")}</small></div>)}</div> : <EmptyState title="No examination attempts" description="Attempts and honest results will appear here after the examination engine is introduced." />}
          </div>
        </div>
      </section>
    </>
  );
}
