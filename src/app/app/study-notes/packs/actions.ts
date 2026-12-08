"use server";

import { redirect } from "next/navigation";
import { z } from "zod";

import { requireUser } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";
import { buildOwnedStudyPack } from "@/server/study-packs/build";

export async function createStudyPackAction(formData: FormData) {
  const user = await requireUser();
  const title = z.string().trim().min(2).max(240).safeParse(formData.get("title"));
  const documentIds = formData.getAll("documentId").filter((value): value is string => typeof value === "string");
  if (!title.success || !documentIds.length) redirect("/app/study-notes/packs?error=selection");
  const documents = await prisma.uploadedDocument.findMany({ where: { id: { in: documentIds }, userId: user.id }, select: { id: true, subjectId: true } });
  const subjectIds = [...new Set(documents.map((document) => document.subjectId).filter(Boolean))];
  if (documents.length !== documentIds.length || subjectIds.length !== 1) redirect("/app/study-notes/packs?error=subject");
  const pack = await prisma.subjectStudyPack.create({ data: { subjectId: subjectIds[0]!, title: title.data, userId: user.id, documents: { create: documents.map((document) => ({ documentId: document.id })) } } });
  redirect(`/app/study-notes/packs?created=${pack.id}`);
}

export async function buildStudyPackAction(formData: FormData) {
  const user = await requireUser();
  const packId = z.uuid().safeParse(formData.get("packId"));
  if (!packId.success) return;
  const result = await buildOwnedStudyPack(user.id, packId.data);
  if (result.status === "NOT_FOUND") return;
  if (result.status === "NO_NOTES") redirect("/app/study-notes/packs?error=notes");
  redirect(`/app/study-notes/${result.note.id}`);
}

export async function renameStudyPackAction(formData: FormData) {
  const user = await requireUser();
  const packId = z.uuid().safeParse(formData.get("packId"));
  const title = z.string().trim().min(2).max(240).safeParse(formData.get("title"));
  if (!packId.success || !title.success) redirect("/app/study-notes/packs?error=selection");
  const result = await prisma.subjectStudyPack.updateMany({ where: { id: packId.data, userId: user.id }, data: { title: title.data, version: { increment: 1 } } });
  if (!result.count) redirect("/app/study-notes/packs?error=not-found");
  redirect("/app/study-notes/packs?status=renamed");
}

export async function deleteStudyPackAction(formData: FormData) {
  const user = await requireUser();
  const packId = z.uuid().safeParse(formData.get("packId"));
  if (!packId.success) return;
  await prisma.subjectStudyPack.deleteMany({ where: { id: packId.data, userId: user.id } });
  redirect("/app/study-notes/packs?status=deleted");
}
