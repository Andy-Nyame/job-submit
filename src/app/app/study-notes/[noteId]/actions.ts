"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { requireUser } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";

export async function addBookmarkAction(formData: FormData) {
  const user = await requireUser();
  const parsed = z.object({ noteId: z.uuid(), sectionId: z.uuid(), label: z.string().trim().max(240).optional() }).safeParse({ noteId: formData.get("noteId"), sectionId: formData.get("sectionId"), label: formData.get("label") || undefined });
  if (!parsed.success) return;
  const section = await prisma.noteSection.findFirst({ where: { id: parsed.data.sectionId, chapter: { note: { id: parsed.data.noteId, userId: user.id } } } });
  if (!section) return;
  await prisma.bookmark.create({ data: { label: parsed.data.label ?? section.heading, noteId: parsed.data.noteId, sectionId: section.id, userId: user.id } });
  revalidatePath(`/app/study-notes/${parsed.data.noteId}`);
}

export async function addAnnotationAction(formData: FormData) {
  const user = await requireUser();
  const parsed = z.object({
    noteId: z.uuid(),
    sectionId: z.uuid(),
    selectedText: z.string().trim().min(1).max(5000),
    personalNote: z.string().trim().max(5000).optional(),
  }).safeParse({ noteId: formData.get("noteId"), sectionId: formData.get("sectionId"), selectedText: formData.get("selectedText"), personalNote: formData.get("personalNote") || undefined });
  if (!parsed.success) return;
  const section = await prisma.noteSection.findFirst({ where: { id: parsed.data.sectionId, chapter: { note: { id: parsed.data.noteId, userId: user.id } } } });
  if (!section) return;
  await prisma.$transaction(async (transaction) => {
    await transaction.highlight.create({ data: { color: "emerald", note: parsed.data.personalNote, noteId: parsed.data.noteId, sectionId: section.id, selectedText: parsed.data.selectedText, userId: user.id } });
    if (parsed.data.personalNote) await transaction.personalNote.create({ data: { content: parsed.data.personalNote, noteId: parsed.data.noteId, sectionId: section.id, userId: user.id } });
  });
  revalidatePath(`/app/study-notes/${parsed.data.noteId}`);
}

export async function editSectionAction(formData: FormData) {
  const user = await requireUser();
  const parsed = z.object({ noteId: z.uuid(), sectionId: z.uuid(), heading: z.string().trim().min(2).max(300), content: z.string().trim().min(20).max(50_000) }).safeParse({ noteId: formData.get("noteId"), sectionId: formData.get("sectionId"), heading: formData.get("heading"), content: formData.get("content") });
  if (!parsed.success) return;
  const original = await prisma.studyNote.findFirst({
    where: { id: parsed.data.noteId, userId: user.id },
    include: { chapters: { orderBy: { position: "asc" }, include: { sections: { orderBy: { position: "asc" } } } }, references: true },
  });
  if (!original) return;
  const nextVersion = (await prisma.studyNote.aggregate({ where: { documentId: original.documentId, userId: user.id }, _max: { version: true } }))._max.version ?? original.version;
  const created = await prisma.$transaction(async (transaction) => {
    const note = await transaction.studyNote.create({ data: { documentId: original.documentId, generatedAt: original.generatedAt, origin: "USER_EDITED", packId: original.packId, publishedAt: new Date(), status: "READY", subjectId: original.subjectId, title: original.title, userId: user.id, version: nextVersion + 1 } });
    const sectionMap = new Map<string, string>();
    for (const chapter of original.chapters) {
      const newChapter = await transaction.noteChapter.create({ data: { noteId: note.id, position: chapter.position, summary: chapter.summary, title: chapter.title } });
      for (const section of chapter.sections) {
        const edited = section.id === parsed.data.sectionId;
        const newSection = await transaction.noteSection.create({ data: { chapterId: newChapter.id, content: edited ? { editedText: parsed.data.content, editedAt: new Date().toISOString(), previousVersionSectionId: section.id } : JSON.parse(JSON.stringify(section.content)), heading: edited ? parsed.data.heading : section.heading, kind: edited ? "USER_CORRECTION" : section.kind, position: section.position } });
        sectionMap.set(section.id, newSection.id);
      }
    }
    for (const reference of original.references) {
      await transaction.sourceReference.create({ data: { excerpt: reference.excerpt, noteId: note.id, pageId: reference.pageId, sectionId: reference.sectionId ? sectionMap.get(reference.sectionId) : null, sourceLabel: reference.sourceLabel } });
    }
    return note;
  });
  redirect(`/app/study-notes/${created.id}`);
}
