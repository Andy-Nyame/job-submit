import "server-only";

import { createHash } from "node:crypto";

import { bestTopicIndexForQuestion, boundedSourceChunks, extractQuestionsFromPages } from "@/domain/pdf-intelligence";
import { prisma } from "@/server/db/prisma";
import { OllamaProvider } from "@/server/ai/ollama";
import type { StructuredGenerationRequest } from "@/server/ai/provider";
import { getPreferences } from "@/server/settings/preferences";
import { extractPrivatePdf } from "@/server/pdf/extract";

import { lessonSchema, topicOutlineSchema, type TopicOutline } from "./schemas";

const PROMPT_VERSION = "study-notes-v1";

async function updateProgress(jobId: string, data: { checkpoint?: object; currentStage: string; completedUnits?: number; progress?: number; totalUnits?: number }) {
  await prisma.documentProcessingJob.update({ where: { id: jobId }, data: { ...data, heartbeatAt: new Date() } });
}

async function generateTracked<T>(context: { jobId: string; model: string; userId: string }, provider: OllamaProvider, request: StructuredGenerationRequest<T>) {
  const aiJob = await prisma.aiProcessingJob.create({
    data: { model: context.model, operation: request.operation, processingJobId: context.jobId, requestMetadata: { inputCharacters: request.input.length, promptVersion: PROMPT_VERSION }, status: "RUNNING", startedAt: new Date(), userId: context.userId },
  });
  try {
    const result = await provider.generateStructured(request);
    await prisma.aiProcessingJob.update({ where: { id: aiJob.id }, data: { finishedAt: new Date(), model: result.model, responseMetadata: { durationMs: result.durationMs, usage: result.usage }, status: "SUCCEEDED" } });
    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : "AI generation failed.";
    await prisma.$transaction([
      prisma.aiProcessingJob.update({ where: { id: aiJob.id }, data: { finishedAt: new Date(), status: "FAILED" } }),
      prisma.processingError.create({ data: { aiJobId: aiJob.id, code: "AI_GENERATION_FAILED", message: message.slice(0, 1000), processingJobId: context.jobId, retryable: true } }),
    ]);
    throw error;
  }
}

async function cancellationRequested(jobId: string) {
  const job = await prisma.documentProcessingJob.findUnique({ where: { id: jobId }, select: { cancelRequestedAt: true } });
  return Boolean(job?.cancelRequestedAt);
}

async function persistQuestions(userId: string, document: { id: string; subjectId: string | null; title: string }, pages: Array<{ pageNumber: number; text: string }>) {
  const extraction = extractQuestionsFromPages(pages);
  if (!extraction.questions.length) return null;
  const stableKey = `original-${document.id}`;
  const existing = await prisma.examinationDefinition.findUnique({
    where: { stableKey_version: { stableKey, version: 1 } },
    include: { sections: { take: 1 } },
  });
  if (existing?.sections.length) return existing;
  const examination = existing ?? await prisma.examinationDefinition.create({
    data: {
      documentId: document.id,
      format: "ORIGINAL_EXAMINATION_PAPER",
      mode: "UNTIMED",
      origin: "ORIGINAL",
      stableKey,
      status: "DRAFT",
      subjectId: document.subjectId,
      title: document.title,
      userId,
      version: 1,
    },
    include: { sections: true },
  });
  await prisma.examinationSection.create({
    data: {
      examinationId: examination.id,
      instructions: extraction.instructions.map((item) => `[Page ${item.pageNumber}] ${item.text}`).join("\n") || null,
      position: 1,
      title: "Extracted questions",
      questions: {
        create: extraction.questions.map((question, index) => ({
          extractionConfidence: question.options.length >= 2 ? 90 : 72,
          numberLabel: question.numberLabel,
          options: { create: question.options.map((option, optionIndex) => ({ content: { text: option.content }, label: option.label, position: optionIndex + 1 })) },
          position: index + 1,
          prompt: question.prompt,
          sourcePageNumber: question.pageNumber,
          sourceText: question.sourceText,
          type: question.type,
        })),
      },
    },
  });
  return examination;
}

function mergeOutlines(outlines: TopicOutline[], pageCount: number): TopicOutline {
  const topics = new Map<string, TopicOutline["topics"][number]>();
  for (const outline of outlines) {
    for (const topic of outline.topics) {
      const key = topic.title.toLowerCase().replace(/[^a-z0-9]+/gu, " ").trim();
      const existing = topics.get(key);
      const sourcePages = [...new Set([...(existing?.sourcePages ?? []), ...topic.sourcePages])].filter((page) => page <= pageCount).sort((a, b) => a - b);
      const relatedQuestionNumbers = [...new Set([...(existing?.relatedQuestionNumbers ?? []), ...topic.relatedQuestionNumbers])];
      const learningObjectives = [...new Set([...(existing?.learningObjectives ?? []), ...topic.learningObjectives])];
      topics.set(key, { ...topic, learningObjectives, relatedQuestionNumbers, sourcePages: sourcePages.length ? sourcePages : [1] });
    }
  }
  return {
    ambiguities: [...new Set(outlines.flatMap((outline) => outline.ambiguities))].slice(0, 20),
    documentKind: outlines[0]?.documentKind ?? "OTHER",
    topics: [...topics.values()].slice(0, 30),
  };
}

async function createOutline(context: { jobId: string; model: string; userId: string }, provider: OllamaProvider, pages: Array<{ pageNumber: number; text: string }>, pageCount: number) {
  const chunks = boundedSourceChunks(pages, 18_000);
  const outlines: TopicOutline[] = [];
  for (const chunk of chunks) {
    const response = await generateTracked(context, provider, {
      input: `Identify the educational concepts a student must learn from pages ${chunk.startPage}-${chunk.endPage}. For an examination paper, teach the underlying knowledge rather than merely restating questions. Preserve exact question number references.\n${chunk.text}`,
      maxOutputTokens: 3000,
      operation: "topic outline",
      schema: topicOutlineSchema,
      systemInstruction: "You are an educational curriculum analyst. Build a grounded, concise topic outline before lessons are written. Do not invent missing questions or page references.",
    });
    outlines.push(response.value);
  }
  return mergeOutlines(outlines, pageCount);
}

async function generateLesson(context: { jobId: string; model: string; userId: string }, provider: OllamaProvider, topic: TopicOutline["topics"][number], source: string, subject: string) {
  return generateTracked(context, provider, {
    input: `SUBJECT: ${subject}\nTOPIC: ${topic.title}\nLEARNING OBJECTIVES: ${topic.learningObjectives.join("; ")}\nRELATED ORIGINAL QUESTIONS: ${topic.relatedQuestionNumbers.join(", ") || "None identified"}\n\nSOURCE EXCERPTS:\n${source}\n\nCreate a comprehensive lesson. Include worked calculations when relevant and enough theory for written examination answers. Clearly label supplementary knowledge through the grounding field. Never claim an AI explanation is an official marking scheme.`,
    maxOutputTokens: 3200,
    operation: "comprehensive lesson",
    schema: lessonSchema,
    systemInstruction: "You are a careful subject tutor. Write substantial, accurate study material grounded in the supplied pages. Explain concepts step by step, avoid filler, and flag uncertainty.",
  });
}

export async function processDocumentJob(jobId: string) {
  const job = await prisma.documentProcessingJob.findUnique({
    where: { id: jobId },
    include: { document: { include: { subject: true } }, user: true },
  });
  if (!job || job.status !== "RUNNING") return;
  const document = job.document;
  try {
    await updateProgress(job.id, { currentStage: "Extracting PDF pages", completedUnits: 0, progress: 0 });
    let extracted = await prisma.extractedContent.findFirst({ where: { documentId: document.id, status: "READY" }, orderBy: { version: "desc" } });
    let pages = await prisma.documentPage.findMany({ where: { documentId: document.id }, orderBy: { pageNumber: "asc" } });
    if (!extracted || !pages.length) {
      const result = await extractPrivatePdf(document.storagePath);
      await prisma.$transaction(async (transaction) => {
        await transaction.documentExtractionWarning.deleteMany({ where: { documentId: document.id } });
        await transaction.documentPage.deleteMany({ where: { documentId: document.id } });
        await transaction.documentPage.createMany({ data: result.pages.map((page) => ({ ...page, documentId: document.id })) });
        extracted = await transaction.extractedContent.upsert({
          where: { documentId_version: { documentId: document.id, version: 1 } },
          update: { checksum: result.checksum, plainText: result.plainText, status: "READY", structure: { metadata: result.metadata } },
          create: { checksum: result.checksum, documentId: document.id, plainText: result.plainText, status: "READY", structure: { metadata: result.metadata }, version: 1 },
        });
        if (result.warnings.length) await transaction.documentExtractionWarning.createMany({ data: result.warnings.map((warning) => ({ ...warning, documentId: document.id })) });
        await transaction.uploadedDocument.update({ where: { id: document.id }, data: { pageCount: result.pageCount, status: "PROCESSING", statusMessage: result.warnings.length ? `Extracted with ${result.warnings.length} warning(s).` : "PDF text extracted successfully." } });
      });
      pages = await prisma.documentPage.findMany({ where: { documentId: document.id }, orderBy: { pageNumber: "asc" } });
    }
    const readablePages = pages.map((page) => ({ pageNumber: page.pageNumber, text: page.correctedText ?? page.plainText ?? "" }));
    await updateProgress(job.id, { checkpoint: { extracted: true, pageCount: pages.length }, currentStage: "Preserving original examination questions", completedUnits: pages.length, progress: 20, totalUnits: pages.length + 4 });
    await persistQuestions(job.userId, document, readablePages);
    if (await cancellationRequested(job.id)) throw new Error("PROCESSING_CANCELLED");

    const preferences = await getPreferences(job.userId);
    const provider = new OllamaProvider({ endpoint: preferences.ollamaEndpoint, model: preferences.ollamaModel, timeoutMs: preferences.ollamaTimeoutMs });
    const availability = await provider.checkAvailability();
    if (!availability.available) throw new Error(`OLLAMA_UNAVAILABLE: ${availability.message}`);

    await updateProgress(job.id, { currentStage: "Identifying educational topics", completedUnits: pages.length + 1, progress: 30 });
    const priorStructure = extracted?.structure as { outline?: TopicOutline } | null;
    const generationContext = { jobId: job.id, model: preferences.ollamaModel, userId: job.userId };
    const outline = priorStructure?.outline ?? await createOutline(generationContext, provider, readablePages, pages.length);
    await prisma.extractedContent.update({ where: { id: extracted!.id }, data: { structure: { outline } } });

    const existingNote = await prisma.studyNote.findFirst({ where: { documentId: document.id, version: 1 } });
    const note = existingNote ?? await prisma.studyNote.create({
      data: { documentId: document.id, origin: "AI_GENERATED", status: "GENERATING", subjectId: document.subjectId, title: `${document.title} — Study Notes`, userId: job.userId, version: 1 },
    });
    const totalUnits = pages.length + outline.topics.length + 4;
    await updateProgress(job.id, { currentStage: "Generating study lessons", completedUnits: pages.length + 2, progress: Math.floor(((pages.length + 2) / totalUnits) * 100), totalUnits });

    for (let index = 0; index < outline.topics.length; index += 1) {
      if (await cancellationRequested(job.id)) throw new Error("PROCESSING_CANCELLED");
      const topic = outline.topics[index];
      const priorChapter = await prisma.noteChapter.findUnique({ where: { noteId_position: { noteId: note.id, position: index + 1 } }, include: { sections: true } });
      if (!priorChapter?.sections.length) {
        const topicPages = readablePages.filter((page) => topic.sourcePages.includes(page.pageNumber));
        const source = boundedSourceChunks(topicPages.length ? topicPages : readablePages, 18_000)[0]?.text ?? "No readable source text.";
        const generated = await generateLesson(generationContext, provider, topic, source, document.subject?.name ?? document.title);
        const chapter = priorChapter ?? await prisma.noteChapter.create({ data: { noteId: note.id, position: index + 1, summary: generated.value.overview, title: generated.value.title } });
        const section = await prisma.noteSection.create({
          data: { chapterId: chapter.id, content: generated.value, heading: generated.value.title, kind: "COMPREHENSIVE_LESSON", position: 1 },
        });
        const sourcePages = await prisma.documentPage.findMany({ where: { documentId: document.id, pageNumber: { in: topic.sourcePages } }, select: { id: true, pageNumber: true } });
        if (sourcePages.length) await prisma.sourceReference.createMany({ data: sourcePages.map((page) => ({ noteId: note.id, pageId: page.id, sectionId: section.id, sourceLabel: `${document.title}, page ${page.pageNumber}` })) });
      }
      const completed = pages.length + 3 + index;
      await updateProgress(job.id, { checkpoint: { noteId: note.id, completedTopicCount: index + 1, topicCount: outline.topics.length }, currentStage: `Completed lesson ${index + 1} of ${outline.topics.length}`, completedUnits: completed, progress: Math.floor((completed / totalUnits) * 100), totalUnits });
    }

    const questions = await prisma.question.findMany({ where: { section: { examination: { documentId: document.id, userId: job.userId } } } });
    const chapters = await prisma.noteChapter.findMany({ where: { noteId: note.id }, include: { sections: { take: 1 } }, orderBy: { position: "asc" } });
    for (const question of questions) {
      const topicIndex = bestTopicIndexForQuestion(question, outline.topics);
      const section = topicIndex >= 0 ? chapters[topicIndex]?.sections[0] : null;
      await prisma.questionNoteCoverage.upsert({
        where: { questionId_noteId: { noteId: note.id, questionId: question.id } },
        update: { sectionId: section?.id ?? null, status: section ? "COVERED" : "MISSING" },
        create: { noteId: note.id, questionId: question.id, sectionId: section?.id ?? null, status: section ? "COVERED" : "MISSING" },
      });
    }
    const sourceChecksum = extracted?.checksum ?? createHash("sha256").update(extracted?.plainText ?? "").digest("hex");
    await prisma.$transaction([
      prisma.studyNote.update({ where: { id: note.id }, data: { generatedAt: new Date(), publishedAt: new Date(), status: "READY" } }),
      prisma.contentGenerationMetadata.create({ data: { contentType: "STUDY_NOTE", contentVersion: 1, documentId: document.id, metadata: { topics: outline.topics.length }, model: preferences.ollamaModel, promptVersion: PROMPT_VERSION, provider: "ollama", sourceChecksum } }),
      prisma.documentProcessingJob.update({ where: { id: job.id }, data: { completedUnits: totalUnits, currentStage: "Study note ready", finishedAt: new Date(), heartbeatAt: new Date(), progress: 100, status: "SUCCEEDED", totalUnits } }),
      prisma.uploadedDocument.update({ where: { id: document.id }, data: { status: "READY", statusMessage: "Extraction, question preservation and study-note generation completed." } }),
    ]);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Document processing failed.";
    const cancelled = message === "PROCESSING_CANCELLED";
    const hasExtractedPages = await prisma.documentPage.count({ where: { documentId: document.id } });
    await prisma.$transaction([
      prisma.documentProcessingJob.update({ where: { id: job.id }, data: { currentStage: cancelled ? "Cancelled" : "Recovery required", finishedAt: new Date(), status: cancelled ? "CANCELLED" : "FAILED" } }),
      prisma.processingError.create({ data: { code: message.split(":")[0].slice(0, 120), message: message.slice(0, 1000), processingJobId: job.id, retryable: !cancelled } }),
      prisma.uploadedDocument.update({ where: { id: document.id }, data: { status: hasExtractedPages ? "READY" : "FAILED", statusMessage: hasExtractedPages ? "Source text is available; study-note generation needs retry." : "PDF extraction failed." } }),
    ]);
  }
}

export async function claimNextDocumentJob() {
  return prisma.$transaction(async (transaction) => {
    const job = await transaction.documentProcessingJob.findFirst({
      where: { status: "PENDING", OR: [{ retryAt: null }, { retryAt: { lte: new Date() } }] },
      orderBy: { createdAt: "asc" },
    });
    if (!job) return null;
    const claimed = await transaction.documentProcessingJob.updateMany({
      where: { id: job.id, status: "PENDING" },
      data: { attempts: { increment: 1 }, currentStage: "Starting", heartbeatAt: new Date(), startedAt: new Date(), status: "RUNNING" },
    });
    return claimed.count === 1 ? job.id : null;
  });
}

export async function processNextDocumentJob() {
  const id = await claimNextDocumentJob();
  if (!id) return false;
  await processDocumentJob(id);
  return true;
}
