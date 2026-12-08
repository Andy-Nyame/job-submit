import assert from "node:assert/strict";

import { prisma } from "../src/server/db/prisma";
import { buildOwnedStudyPack } from "../src/server/study-packs/build";

const USER_ID = "00000000-0000-4000-8000-000000000301";
const AUTH_ID = "00000000-0000-4000-8000-000000000302";

async function main() {
  await prisma.user.deleteMany({ where: { id: USER_ID } });
  try {
    const user = await prisma.user.create({ data: { displayName: "Pack Student", email: "pack-student@example.invalid", emailVerifiedAt: new Date(), id: USER_ID, supabaseAuthUserId: AUTH_ID } });
    const category = await prisma.documentCategory.upsert({ where: { type: "EXAMINATION_PAPER" }, update: {}, create: { label: "Examination paper", type: "EXAMINATION_PAPER" } });
    const subject = await prisma.subject.create({ data: { name: "Accounting", slug: "accounting", userId: user.id } });
    const documents = [];
    for (const year of [2024, 2025]) {
      const document = await prisma.uploadedDocument.create({ data: { categoryId: category.id, examinationYear: year, mimeType: "application/pdf", originalFilename: `accounting-${year}.pdf`, status: "READY", storagePath: `myexamprep/acceptance/pack-${year}.pdf`, subjectId: subject.id, title: `Accounting Paper ${year}`, uploadedAt: new Date(), userId: user.id } });
      const page = await prisma.documentPage.create({ data: { documentId: document.id, pageNumber: 1, plainText: `Accounting examination ${year}` } });
      const note = await prisma.studyNote.create({ data: { documentId: document.id, origin: "MANUAL_IMPORT", publishedAt: new Date(), status: "READY", subjectId: subject.id, title: `Accounting Notes ${year}`, userId: user.id, version: 1 } });
      const chapter = await prisma.noteChapter.create({ data: { noteId: note.id, position: 1, title: "Trial Balance" } });
      const section = await prisma.noteSection.create({ data: { chapterId: chapter.id, content: { year, text: `Distinct explanation from ${year}` }, heading: `Trial Balance ${year}`, kind: "MANUAL_CONTENT", position: 1 } });
      await prisma.sourceReference.create({ data: { noteId: note.id, pageId: page.id, sectionId: section.id, sourceLabel: `Source page ${year}` } });
      await prisma.examinationDefinition.create({ data: { documentId: document.id, format: "ORIGINAL_EXAMINATION_PAPER", mode: "UNTIMED", origin: "ORIGINAL", stableKey: `pack-${year}`, status: "DRAFT", subjectId: subject.id, title: `Accounting ${year}`, userId: user.id, version: 1, sections: { create: { position: 1, questions: { create: { numberLabel: "1", position: 1, prompt: `Distinct original question ${year}`, sourcePageNumber: 1, sourceText: `Distinct original question ${year}`, type: "SHORT_WRITTEN_ANSWER" } }, title: "Questions" } } } });
      documents.push(document);
    }
    const pack = await prisma.subjectStudyPack.create({ data: { subjectId: subject.id, title: "Accounting Multi-Year Pack", userId: user.id, documents: { create: documents.map((document) => ({ documentId: document.id })) } } });
    const result = await buildOwnedStudyPack(user.id, pack.id);
    assert.equal(result.status, "BUILT");
    const built = await prisma.studyNote.findUniqueOrThrow({ where: { id: result.note.id }, include: { chapters: { include: { sections: { include: { references: true } } } }, pack: { include: { documents: true } } } });
    const examinations = await prisma.examinationDefinition.findMany({ where: { userId: user.id }, include: { sections: { include: { questions: true } } } });
    assert.equal(built.chapters.length, 1);
    assert.equal(built.chapters[0].sections.length, 2);
    assert.equal(built.pack?.documents.length, 2);
    assert.equal(examinations.length, 2);
    assert.deepEqual(examinations.map((exam) => exam.sections[0].questions[0].prompt).sort(), ["Distinct original question 2024", "Distinct original question 2025"]);
    const sourceLabels = built.chapters[0].sections.flatMap((section) => section.references.map((reference) => reference.sourceLabel));
    assert.ok(sourceLabels.some((label) => label?.includes("2024")));
    assert.ok(sourceLabels.some((label) => label?.includes("2025")));
    console.log(JSON.stringify({ consolidatedTopics: built.chapters.length, distinctSections: built.chapters[0].sections.length, documents: built.pack?.documents.length, examinationYears: documents.map((document) => document.examinationYear), originalQuestions: examinations.length, sourceYearsPreserved: [2024, 2025] }));
  } finally {
    await prisma.user.deleteMany({ where: { id: USER_ID } });
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
