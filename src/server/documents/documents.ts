import "server-only";

import { del, head } from "@vercel/blob";

import {
  DOCUMENT_TYPES,
  PDF_MIME_TYPE,
  documentStoragePath,
  subjectSlug,
  type DocumentUploadInput,
} from "@/domain/documents";
import { prisma } from "@/server/db/prisma";

export async function registerDocumentUpload(
  userId: string,
  input: DocumentUploadInput,
) {
  const expectedPath = documentStoragePath(input.documentId);
  const knownType = DOCUMENT_TYPES.find(([type]) => type === input.type);
  if (!knownType) throw new Error("Unsupported document category.");

  return prisma.$transaction(async (transaction) => {
    const category = await transaction.documentCategory.upsert({
      where: { type: input.type },
      update: { label: knownType[1] },
      create: { label: knownType[1], type: input.type },
    });
    const slug = subjectSlug(input.subject);
    const subject = await transaction.subject.upsert({
      where: { userId_slug: { slug, userId } },
      update: { name: input.subject },
      create: { name: input.subject, slug, userId },
    });

    return transaction.uploadedDocument.create({
      data: {
        academicLevel: input.academicLevel,
        categoryId: category.id,
        examinationYear: input.examinationYear,
        id: input.documentId,
        institution: input.institution,
        originalFilename: input.originalFilename,
        storagePath: expectedPath,
        subjectId: subject.id,
        title: input.title,
        userId,
      },
      select: { id: true, storagePath: true },
    });
  });
}

export async function completeDocumentUpload(input: {
  documentId: string;
  pathname: string;
  userId: string;
}) {
  const expectedPath = documentStoragePath(input.documentId);
  if (input.pathname !== expectedPath) {
    throw new Error("Uploaded file path does not match its reservation.");
  }
  const reservation = await prisma.uploadedDocument.findFirst({
    where: { id: input.documentId, status: "UPLOADING", userId: input.userId },
    select: { storagePath: true },
  });
  if (!reservation || reservation.storagePath !== expectedPath) {
    throw new Error("The private upload reservation was not found.");
  }
  const metadata = await head(input.pathname);
  if (metadata.contentType !== PDF_MIME_TYPE) {
    throw new Error("Uploaded file is not a PDF.");
  }
  return prisma.$transaction(async (transaction) => {
    const result = await transaction.uploadedDocument.updateMany({
      where: { id: input.documentId, status: "UPLOADING", userId: input.userId },
      data: {
        fileSizeBytes: metadata.size,
        status: "QUEUED",
        statusMessage: "Stored privately and queued for PDF extraction.",
        storagePath: metadata.pathname,
        uploadedAt: new Date(),
      },
    });
    if (result.count !== 1) throw new Error("The private upload could not be finalized.");
    return transaction.documentProcessingJob.upsert({
      where: { userId_idempotencyKey: { userId: input.userId, idempotencyKey: `document-pipeline:${input.documentId}:v1` } },
      update: {},
      create: {
        documentId: input.documentId,
        idempotencyKey: `document-pipeline:${input.documentId}:v1`,
        currentStage: "Waiting for the local processing worker",
        type: "DOCUMENT_PIPELINE",
        userId: input.userId,
      },
      select: { id: true },
    });
  });
}

export async function listDocuments(userId: string, limit = 50) {
  return prisma.uploadedDocument.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: limit,
    include: {
      category: { select: { label: true, type: true } },
      readingProgress: {
        where: { userId },
        select: { progressBasisPoints: true },
        take: 1,
      },
      subject: { select: { name: true } },
      _count: { select: { examinations: true, studyNotes: true } },
    },
  });
}

export async function getOwnedDocument(userId: string, documentId: string) {
  return prisma.uploadedDocument.findFirst({
    where: { id: documentId, userId },
    include: {
      category: { select: { label: true, type: true } },
      readingProgress: {
        where: { userId },
        take: 1,
      },
      studyNotes: {
        orderBy: { version: "desc" },
        take: 1,
        include: { chapters: { orderBy: { position: "asc" }, include: { sections: { orderBy: { position: "asc" } } } } },
      },
      processingJobs: { orderBy: { createdAt: "desc" }, take: 1, include: { errors: { orderBy: { createdAt: "desc" }, take: 5 } } },
      extractionWarnings: { where: { resolvedAt: null }, orderBy: [{ pageNumber: "asc" }, { createdAt: "asc" }] },
      examinations: {
        where: { origin: "ORIGINAL" },
        include: {
          sections: {
            orderBy: { position: "asc" },
            include: {
              questions: {
                orderBy: { position: "asc" },
                include: { options: { orderBy: { position: "asc" } } },
              },
            },
          },
        },
      },
      subject: { select: { name: true } },
      _count: { select: { bookmarks: true, examinations: true, highlights: true, studyNotes: true } },
    },
  });
}

export async function deleteOwnedDocument(userId: string, documentId: string) {
  const document = await prisma.uploadedDocument.findFirst({
    where: { id: documentId, userId },
    select: { id: true, storagePath: true },
  });
  if (!document) return false;

  await del(document.storagePath);
  const result = await prisma.uploadedDocument.deleteMany({
    where: { id: document.id, userId },
  });
  return result.count === 1;
}
