import { NextResponse } from "next/server";
import { z } from "zod";

import { requireUserForApi } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";

const inputSchema = z.object({
  action: z.enum(["view", "complete", "font"]),
  chapterId: z.uuid().nullable().optional(),
  sectionId: z.uuid().nullable().optional(),
  fontScale: z.number().int().min(90).max(130).optional(),
});

export async function POST(request: Request, context: { params: Promise<{ noteId: string }> }) {
  const user = await requireUserForApi();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const input = inputSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return NextResponse.json({ error: "Invalid progress update." }, { status: 400 });
  const { noteId } = await context.params;
  const note = await prisma.studyNote.findFirst({ where: { id: noteId, userId: user.id }, include: { _count: { select: { chapters: true } } } });
  if (!note) return NextResponse.json({ error: "Not found." }, { status: 404 });
  if (input.data.action === "font" && input.data.fontScale) {
    await prisma.userPreference.upsert({ where: { userId: user.id }, update: { studyFontScale: input.data.fontScale }, create: { studyFontScale: input.data.fontScale, userId: user.id } });
    return NextResponse.json({ ok: true });
  }
  const prior = await prisma.noteReadingProgress.findUnique({ where: { userId_noteId: { noteId, userId: user.id } } });
  const completed = Array.isArray(prior?.completedChapterIds) ? prior.completedChapterIds.filter((id): id is string => typeof id === "string") : [];
  if (input.data.action === "complete" && input.data.chapterId && !completed.includes(input.data.chapterId)) completed.push(input.data.chapterId);
  const progressBasisPoints = note._count.chapters ? Math.min(10_000, Math.round((completed.length / note._count.chapters) * 10_000)) : 0;
  await prisma.noteReadingProgress.upsert({
    where: { userId_noteId: { noteId, userId: user.id } },
    update: { completedChapterIds: completed, lastChapterId: input.data.chapterId, lastReadAt: new Date(), lastSectionId: input.data.sectionId, progressBasisPoints },
    create: { completedChapterIds: completed, lastChapterId: input.data.chapterId, lastSectionId: input.data.sectionId, noteId, progressBasisPoints, userId: user.id },
  });
  return NextResponse.json({ ok: true, progressBasisPoints });
}
