"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { requireUser } from "@/server/auth/session";
import { importOwnedStudyContent } from "@/server/study-content/import";

const structuredNoteSchema = z.object({
  chapters: z.array(z.object({
    title: z.string().min(2).max(240),
    sections: z.array(z.object({ heading: z.string().min(2).max(300), content: z.string().min(1).max(50_000) })).min(1).max(30),
  })).min(1).max(50),
});

const manualQuestionsSchema = z.array(z.object({
  number: z.string().min(1).max(80),
  prompt: z.string().min(3).max(10_000),
  type: z.enum(["SINGLE_ANSWER_MULTIPLE_CHOICE", "MULTIPLE_ANSWER_SELECTION", "TRUE_FALSE", "FILL_IN_THE_BLANKS", "SHORT_WRITTEN_ANSWER", "LONG_WRITTEN_ANSWER", "ESSAY", "MATHEMATICAL_CALCULATION", "CASE_STUDY", "DIAGRAM_BASED"]).default("SHORT_WRITTEN_ANSWER"),
  marks: z.number().positive().max(1000).optional(),
  options: z.array(z.object({ label: z.string().max(40), content: z.string().max(3000) })).max(20).default([]),
})).max(300);

function read(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function plainChapters(title: string, content: string) {
  const parts = content.split(/^#{1,2}\s+/gmu).map((part) => part.trim()).filter(Boolean);
  return [{ title, sections: parts.map((part, index) => {
    const [first, ...rest] = part.split(/\r?\n/u);
    return { heading: parts.length === 1 ? title : first.slice(0, 300), content: (rest.length ? rest.join("\n") : first).trim(), position: index + 1 };
  }) }];
}

export async function importStudyContentAction(formData: FormData) {
  const user = await requireUser();
  const title = read(formData, "title");
  const subjectName = read(formData, "subject");
  const content = read(formData, "content");
  if (title.length < 2 || title.length > 240 || subjectName.length < 2 || subjectName.length > 160) redirect("/app/study-notes/import?error=details");
  let chapters: Array<{ title: string; sections: Array<{ heading: string; content: string; position?: number }> }>;
  const structuredJson = read(formData, "structuredJson");
  if (structuredJson) {
    try {
      chapters = structuredNoteSchema.parse(JSON.parse(structuredJson)).chapters;
    } catch {
      redirect("/app/study-notes/import?error=structured");
    }
  } else {
    if (content.length < 20 || content.length > 500_000) redirect("/app/study-notes/import?error=content");
    chapters = plainChapters(title, content);
  }

  let questions: z.infer<typeof manualQuestionsSchema> = [];
  const questionsJson = read(formData, "questionsJson");
  if (questionsJson) {
    try {
      questions = manualQuestionsSchema.parse(JSON.parse(questionsJson));
    } catch {
      redirect("/app/study-notes/import?error=questions");
    }
  }
  let answerKey: unknown;
  const answerKeyJson = read(formData, "answerKeyJson");
  if (answerKeyJson) {
    try {
      answerKey = JSON.parse(answerKeyJson);
    } catch {
      redirect("/app/study-notes/import?error=answer-key");
    }
  }
  const markingScheme = read(formData, "markingScheme");
  if (markingScheme.length > 100_000) redirect("/app/study-notes/import?error=marking-scheme");
  const note = await importOwnedStudyContent({ answerKey: answerKey as object | undefined, chapters, markingScheme: markingScheme || undefined, questions, subjectName, title, userId: user.id });
  redirect(`/app/study-notes/${note.id}`);
}
