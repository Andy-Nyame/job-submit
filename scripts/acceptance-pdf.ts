import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { del, head, put } from "@vercel/blob";

import { prisma } from "../src/server/db/prisma";
import { processNextDocumentJob } from "../src/server/processing/pipeline";

const USER_ID = "00000000-0000-4000-8000-000000000201";
const AUTH_ID = "00000000-0000-4000-8000-000000000202";
const DOCUMENT_ID = "00000000-0000-4000-8000-000000000210";
const STORAGE_PATH = `myexamprep/documents/${DOCUMENT_ID}/original.pdf`;

async function cleanup() {
  await prisma.user.deleteMany({ where: { id: USER_ID } });
  await del(STORAGE_PATH).catch(() => undefined);
  console.log(JSON.stringify({ cleanup: "complete" }));
}

async function main() {
  if (process.env.ACCEPTANCE_CLEANUP === "1") return cleanup();
  const bytes = await readFile("tmp/pdfs/accounting-examination.pdf");
  await head(STORAGE_PATH).catch(async () => { await put(STORAGE_PATH, bytes, { access: "private", addRandomSuffix: false }); });
  const user = await prisma.user.upsert({ where: { id: USER_ID }, update: {}, create: { displayName: "Acceptance Student", email: "acceptance-student@example.invalid", emailVerifiedAt: new Date(), id: USER_ID, supabaseAuthUserId: AUTH_ID } });
  const category = await prisma.documentCategory.upsert({ where: { type: "EXAMINATION_PAPER" }, update: {}, create: { label: "Examination paper", type: "EXAMINATION_PAPER" } });
  const subject = await prisma.subject.upsert({ where: { userId_slug: { userId: user.id, slug: "accounting-principles" } }, update: {}, create: { name: "Accounting Principles", slug: "accounting-principles", userId: user.id } });
  await prisma.uploadedDocument.upsert({ where: { id: DOCUMENT_ID }, update: {}, create: { categoryId: category.id, examinationYear: 2025, fileSizeBytes: bytes.byteLength, id: DOCUMENT_ID, institution: "Synthetic Acceptance College", mimeType: "application/pdf", originalFilename: "accounting-examination.pdf", status: "QUEUED", storagePath: STORAGE_PATH, subjectId: subject.id, title: "Accounting Principles 2025 Examination", uploadedAt: new Date(), userId: user.id } });
  const job = await prisma.documentProcessingJob.upsert({ where: { userId_idempotencyKey: { userId: user.id, idempotencyKey: `document-pipeline:${DOCUMENT_ID}:v1` } }, update: {}, create: { documentId: DOCUMENT_ID, idempotencyKey: `document-pipeline:${DOCUMENT_ID}:v1`, type: "DOCUMENT_PIPELINE", userId: user.id } });
  if (["FAILED", "CANCELLED", "RUNNING"].includes(job.status)) await prisma.documentProcessingJob.update({ where: { id: job.id }, data: { cancelRequestedAt: null, finishedAt: null, status: "PENDING" } });
  const startedAt = Date.now();
  await processNextDocumentJob();
  const result = await prisma.uploadedDocument.findUniqueOrThrow({ where: { id: DOCUMENT_ID }, include: { pages: true, extractionWarnings: true, examinations: { include: { sections: { include: { questions: { include: { options: true, noteCoverage: true } } } } } }, studyNotes: { include: { chapters: { include: { sections: true } } } }, processingJobs: { include: { aiJobs: true, errors: true } } } });
  const finishedJob = result.processingJobs[0];
  const note = result.studyNotes[0];
  const questions = result.examinations.flatMap((exam) => exam.sections.flatMap((section) => section.questions));
  const serializedNote = JSON.stringify(note?.chapters ?? []);
  assert.equal(finishedJob.status, "SUCCEEDED");
  assert.ok(result.pages.length > 0);
  assert.ok(note?.chapters.length);
  assert.ok(questions.length >= 5);
  const expectedTopics = ["depreciation", "trial balance", "bank reconciliation", "financial position"];
  const missingConcepts = expectedTopics.filter((topic) => !serializedNote.toLowerCase().includes(topic));
  const uncertainSections = note?.chapters.flatMap((chapter) => chapter.sections).filter((section) => JSON.stringify(section.content).includes('"uncertainty":') && !JSON.stringify(section.content).includes('"uncertainty":null')).length ?? 0;
  const aiDurationMs = finishedJob.aiJobs.reduce((sum, aiJob) => {
    const metadata = aiJob.responseMetadata as { durationMs?: number } | null;
    return sum + (metadata?.durationMs ?? 0);
  }, 0);
  console.log(JSON.stringify({
    aiDurationMs,
    chapters: note?.chapters.length ?? 0,
    coverage: { covered: questions.filter((question) => question.noteCoverage.some((coverage) => coverage.status === "COVERED")).length, total: questions.length },
    elapsedMs: Date.now() - startedAt,
    extractionWarnings: result.extractionWarnings.map((warning) => warning.code),
    jobStatus: finishedJob.status,
    mathematicalCheck: /9[,.]?000/u.test(serializedNote) ? "expected straight-line result present" : "expected GH¢9,000 result not found",
    missingConcepts,
    objectiveQuestions: questions.filter((question) => question.options.length >= 2).length,
    pages: result.pages.length,
    persistedAiCalls: finishedJob.aiJobs.length,
    questions: questions.length,
    uncertainSections,
    writtenQuestions: questions.filter((question) => question.options.length === 0).length,
  }, null, 2));
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
