import "server-only";

import { randomUUID } from "node:crypto";

import { subjectSlug } from "@/domain/documents";
import { prisma } from "@/server/db/prisma";

interface ImportedQuestion {
  marks?: number;
  number: string;
  options: Array<{ content: string; label: string }>;
  prompt: string;
  type: "SINGLE_ANSWER_MULTIPLE_CHOICE" | "MULTIPLE_ANSWER_SELECTION" | "TRUE_FALSE" | "FILL_IN_THE_BLANKS" | "SHORT_WRITTEN_ANSWER" | "LONG_WRITTEN_ANSWER" | "ESSAY" | "MATHEMATICAL_CALCULATION" | "CASE_STUDY" | "DIAGRAM_BASED";
}

interface ImportStudyContentInput {
  answerKey?: object;
  chapters: Array<{ sections: Array<{ content: string; heading: string; position?: number }>; title: string }>;
  markingScheme?: string;
  questions: ImportedQuestion[];
  subjectName: string;
  title: string;
  userId: string;
}

export async function importOwnedStudyContent(input: ImportStudyContentInput) {
  const subject = await prisma.subject.upsert({ where: { userId_slug: { userId: input.userId, slug: subjectSlug(input.subjectName) } }, update: { name: input.subjectName }, create: { name: input.subjectName, slug: subjectSlug(input.subjectName), userId: input.userId } });
  return prisma.$transaction(async (transaction) => {
    const created = await transaction.studyNote.create({ data: { origin: "MANUAL_IMPORT", publishedAt: new Date(), status: "READY", subjectId: subject.id, title: input.title, userId: input.userId, version: 1 } });
    for (let chapterIndex = 0; chapterIndex < input.chapters.length; chapterIndex += 1) {
      const chapter = input.chapters[chapterIndex];
      const createdChapter = await transaction.noteChapter.create({ data: { noteId: created.id, position: chapterIndex + 1, title: chapter.title } });
      for (let sectionIndex = 0; sectionIndex < chapter.sections.length; sectionIndex += 1) {
        const section = chapter.sections[sectionIndex];
        await transaction.noteSection.create({ data: { chapterId: createdChapter.id, content: { editedText: section.content, importSource: "MANUAL" }, heading: section.heading, kind: "MANUAL_CONTENT", position: section.position ?? sectionIndex + 1 } });
      }
    }
    if (input.questions.length) {
      const examination = await transaction.examinationDefinition.create({ data: { format: "ORIGINAL_EXAMINATION_PAPER", mode: "UNTIMED", origin: "MANUAL_IMPORT", stableKey: `manual-${randomUUID()}`, status: "DRAFT", subjectId: subject.id, title: `${input.title} — Imported Questions`, userId: input.userId, version: 1 } });
      await transaction.examinationSection.create({ data: { examinationId: examination.id, position: 1, title: "Manually imported questions", questions: { create: input.questions.map((question, index) => ({ availableMarks: question.marks, numberLabel: question.number, options: { create: question.options.map((option, optionIndex) => ({ content: { text: option.content }, label: option.label, position: optionIndex + 1 })) }, position: index + 1, prompt: question.prompt, sourceText: question.prompt, type: question.type })) } } });
      if (input.answerKey !== undefined) await transaction.answerKey.create({ data: { answers: input.answerKey, examinationId: examination.id, isVerified: false, origin: "MANUAL_IMPORT", version: 1 } });
      if (input.markingScheme) await transaction.markingScheme.create({ data: { criteria: { text: input.markingScheme, suppliedBy: "USER" }, examinationId: examination.id, isVerified: false, origin: "MANUAL_IMPORT", version: 1 } });
    }
    return created;
  });
}
