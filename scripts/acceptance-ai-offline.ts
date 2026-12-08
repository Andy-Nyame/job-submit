import assert from "node:assert/strict";

import { checkUserOllama } from "../src/server/ai/status";
import { prisma } from "../src/server/db/prisma";
import { importOwnedStudyContent } from "../src/server/study-content/import";

const USER_ID = "00000000-0000-4000-8000-000000000501";

async function main() {
  await prisma.user.deleteMany({ where: { id: USER_ID } });
  try {
    const user = await prisma.user.create({ data: { displayName: "Offline Student", email: "offline-student@example.invalid", emailVerifiedAt: new Date(), id: USER_ID, supabaseAuthUserId: "00000000-0000-4000-8000-000000000502" } });
    await prisma.userPreference.create({ data: { ollamaEndpoint: "http://127.0.0.1:1", ollamaModel: "qwen3:4b", ollamaTimeoutMs: 1000, userId: user.id } });
    const note = await importOwnedStudyContent({ chapters: [{ sections: [{ content: "Persisted lesson content remains readable while the configured AI endpoint is unavailable.", heading: "Offline lesson" }], title: "Saved chapter" }], questions: [], subjectName: "Offline Study", title: "Saved Offline Notes", userId: user.id });
    const stored = await prisma.studyNote.findUniqueOrThrow({ where: { id: note.id }, include: { chapters: { include: { sections: true } } } });
    const chapter = stored.chapters[0];
    const section = chapter.sections[0];
    await prisma.$transaction([
      prisma.noteReadingProgress.create({ data: { completedChapterIds: [chapter.id], lastChapterId: chapter.id, lastSectionId: section.id, noteId: note.id, progressBasisPoints: 10_000, userId: user.id } }),
      prisma.bookmark.create({ data: { label: "Return here", noteId: note.id, sectionId: section.id, userId: user.id } }),
      prisma.highlight.create({ data: { noteId: note.id, sectionId: section.id, selectedText: "remains readable", userId: user.id } }),
      prisma.personalNote.create({ data: { content: "Review this saved section.", noteId: note.id, sectionId: section.id, userId: user.id } }),
    ]);
    const [availability, persisted] = await Promise.all([
      checkUserOllama(user.id),
      prisma.studyNote.findFirst({ where: { id: note.id, userId: user.id }, include: { bookmarks: true, highlights: true, personalNotes: true, readingProgress: true } }),
    ]);
    assert.equal(availability.available, false);
    assert.equal(persisted?.status, "READY");
    assert.equal(persisted?.bookmarks.length, 1);
    assert.equal(persisted?.highlights.length, 1);
    assert.equal(persisted?.personalNotes.length, 1);
    assert.equal(persisted?.readingProgress[0].progressBasisPoints, 10_000);
    console.log(JSON.stringify({ aiAvailable: availability.available, bookmarks: persisted?.bookmarks.length, highlights: persisted?.highlights.length, notesReadable: persisted?.status === "READY", personalNotes: persisted?.personalNotes.length, readingProgressBasisPoints: persisted?.readingProgress[0].progressBasisPoints }));
  } finally {
    await prisma.user.deleteMany({ where: { id: USER_ID } });
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
