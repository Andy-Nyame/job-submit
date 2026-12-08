"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { requireUser } from "@/server/auth/session";
import { prisma } from "@/server/db/prisma";

export async function updateQuestionAction(formData: FormData) {
  const user = await requireUser();
  const parsed = z.object({ examId: z.uuid(), questionId: z.uuid(), numberLabel: z.string().trim().min(1).max(80), prompt: z.string().trim().min(3).max(20_000), marks: z.string().optional() }).safeParse({ examId: formData.get("examId"), questionId: formData.get("questionId"), numberLabel: formData.get("numberLabel"), prompt: formData.get("prompt"), marks: formData.get("marks") });
  if (!parsed.success) return;
  const owned = await prisma.question.findFirst({ where: { id: parsed.data.questionId, section: { examination: { id: parsed.data.examId, userId: user.id } } }, select: { id: true } });
  if (!owned) return;
  const marks = parsed.data.marks ? Number(parsed.data.marks) : null;
  await prisma.question.update({ where: { id: owned.id }, data: { availableMarks: Number.isFinite(marks) ? marks : null, extractionConfidence: 100, numberLabel: parsed.data.numberLabel, prompt: parsed.data.prompt } });
  revalidatePath(`/app/examinations/${parsed.data.examId}`);
}

export async function saveAssessmentReferenceAction(formData: FormData) {
  const user = await requireUser();
  const parsed = z.object({ examId: z.uuid(), answerKey: z.string().trim().max(100_000), markingScheme: z.string().trim().max(100_000) }).safeParse({ examId: formData.get("examId"), answerKey: formData.get("answerKey") ?? "", markingScheme: formData.get("markingScheme") ?? "" });
  if (!parsed.success) return;
  const exam = await prisma.examinationDefinition.findFirst({ where: { id: parsed.data.examId, userId: user.id } });
  if (!exam) return;
  let answers: unknown = {};
  if (parsed.data.answerKey) {
    try { answers = JSON.parse(parsed.data.answerKey); } catch { return; }
  }
  await prisma.$transaction(async (transaction) => {
    if (parsed.data.answerKey) await transaction.answerKey.upsert({ where: { examinationId_version: { examinationId: exam.id, version: 1 } }, update: { answers: answers as object, origin: "MANUAL_IMPORT" }, create: { answers: answers as object, examinationId: exam.id, isVerified: false, origin: "MANUAL_IMPORT", version: 1 } });
    if (parsed.data.markingScheme) await transaction.markingScheme.upsert({ where: { examinationId_version: { examinationId: exam.id, version: 1 } }, update: { criteria: { suppliedBy: "USER", text: parsed.data.markingScheme }, origin: "MANUAL_IMPORT" }, create: { criteria: { suppliedBy: "USER", text: parsed.data.markingScheme }, examinationId: exam.id, isVerified: false, origin: "MANUAL_IMPORT", version: 1 } });
  });
  revalidatePath(`/app/examinations/${exam.id}`);
}
