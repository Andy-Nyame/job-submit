import assert from "node:assert/strict";

import { prisma } from "../src/server/db/prisma";
import { importOwnedStudyContent } from "../src/server/study-content/import";

const USER_ID = "00000000-0000-4000-8000-000000000401";

async function main() {
  await prisma.user.deleteMany({ where: { id: USER_ID } });
  try {
    const user = await prisma.user.create({ data: { displayName: "Manual Student", email: "manual-student@example.invalid", emailVerifiedAt: new Date(), id: USER_ID, supabaseAuthUserId: "00000000-0000-4000-8000-000000000402" } });
    const note = await importOwnedStudyContent({
      answerKey: { "1": "B" },
      chapters: [{ sections: [{ content: "A manually prepared explanation that remains available without Ollama.", heading: "Core concept" }], title: "Manual Chapter" }],
      markingScheme: "Award one mark for the verified objective selection.",
      questions: [{ marks: 1, number: "1", options: [{ content: "First option", label: "A" }, { content: "Second option", label: "B" }], prompt: "Choose the correct prepared answer.", type: "SINGLE_ANSWER_MULTIPLE_CHOICE" }],
      subjectName: "Manual Accounting",
      title: "Prepared Revision Notes",
      userId: user.id,
    });
    const persisted = await prisma.studyNote.findUniqueOrThrow({ where: { id: note.id }, include: { chapters: { include: { sections: true } }, subject: { include: { examinations: { include: { answerKeys: true, markingSchemes: true, sections: { include: { questions: { include: { options: true } } } } } } } } } });
    const examination = persisted.subject?.examinations[0];
    assert.equal(persisted.origin, "MANUAL_IMPORT");
    assert.equal(persisted.status, "READY");
    assert.equal(persisted.chapters[0].sections[0].kind, "MANUAL_CONTENT");
    assert.equal(examination?.sections[0].questions[0].options.length, 2);
    assert.equal(examination?.answerKeys[0].isVerified, false);
    assert.equal(examination?.markingSchemes[0].isVerified, false);
    console.log(JSON.stringify({ aiRequired: false, answerKeyVerified: false, chapters: persisted.chapters.length, noteOrigin: persisted.origin, questions: examination?.sections[0].questions.length, status: persisted.status }));
  } finally {
    await prisma.user.deleteMany({ where: { id: USER_ID } });
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
