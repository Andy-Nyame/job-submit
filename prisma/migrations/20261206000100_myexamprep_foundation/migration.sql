-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "myexamprep";

-- CreateEnum
CREATE TYPE "Appearance" AS ENUM ('SYSTEM', 'LIGHT', 'DARK');

-- CreateEnum
CREATE TYPE "ExaminationMode" AS ENUM ('TIMED', 'UNTIMED');

-- CreateEnum
CREATE TYPE "DocumentType" AS ENUM ('EXAMINATION_PAPER', 'LECTURE_NOTES', 'TEXTBOOK', 'MARKING_SCHEME', 'REVISION_MATERIAL', 'OTHER');

-- CreateEnum
CREATE TYPE "DocumentStatus" AS ENUM ('UPLOADING', 'STORED', 'QUEUED', 'PROCESSING', 'READY', 'FAILED');

-- CreateEnum
CREATE TYPE "ContentStatus" AS ENUM ('DRAFT', 'GENERATING', 'READY', 'FAILED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ExaminationFormat" AS ENUM ('TIMED_EXAMINATION', 'UNTIMED_PRACTICE', 'ORIGINAL_EXAMINATION_PAPER', 'GENERATED_PRACTICE_TEST', 'TOPIC_REVISION_TEST');

-- CreateEnum
CREATE TYPE "QuestionType" AS ENUM ('SINGLE_ANSWER_MULTIPLE_CHOICE', 'MULTIPLE_ANSWER_SELECTION', 'TRUE_FALSE', 'FILL_IN_THE_BLANKS', 'SHORT_WRITTEN_ANSWER', 'LONG_WRITTEN_ANSWER', 'ESSAY', 'MATHEMATICAL_CALCULATION', 'CASE_STUDY', 'DIAGRAM_BASED');

-- CreateEnum
CREATE TYPE "AttemptStatus" AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'SUBMITTED', 'MARKING_PENDING', 'PARTIALLY_MARKED', 'COMPLETED', 'ABANDONED');

-- CreateEnum
CREATE TYPE "ProcessingStatus" AS ENUM ('PENDING', 'RUNNING', 'SUCCEEDED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "ProcessingJobType" AS ENUM ('PDF_EXTRACTION', 'NOTE_GENERATION', 'EXAM_RECONSTRUCTION', 'PRACTICE_GENERATION', 'WRITTEN_MARKING');

-- CreateEnum
CREATE TYPE "ContentOrigin" AS ENUM ('ORIGINAL', 'AI_GENERATED', 'USER_EDITED');

-- CreateTable
CREATE TABLE "User" (
    "id" UUID NOT NULL,
    "ownerKey" VARCHAR(100) NOT NULL,
    "email" VARCHAR(320),
    "displayName" VARCHAR(120) NOT NULL DEFAULT 'Student',
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserPreference" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "appearance" "Appearance" NOT NULL DEFAULT 'SYSTEM',
    "defaultExaminationMode" "ExaminationMode" NOT NULL DEFAULT 'UNTIMED',
    "defaultExaminationMinutes" INTEGER NOT NULL DEFAULT 60,
    "ollamaEndpoint" VARCHAR(500) NOT NULL DEFAULT 'http://127.0.0.1:11434',
    "ollamaModel" VARCHAR(160) NOT NULL DEFAULT 'qwen3:4b',
    "ollamaTimeoutMs" INTEGER NOT NULL DEFAULT 10000,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "UserPreference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subject" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "name" VARCHAR(160) NOT NULL,
    "slug" VARCHAR(180) NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Subject_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentCategory" (
    "id" UUID NOT NULL,
    "type" "DocumentType" NOT NULL,
    "label" VARCHAR(100) NOT NULL,
    "description" VARCHAR(500),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocumentCategory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UploadedDocument" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "subjectId" UUID,
    "categoryId" UUID NOT NULL,
    "title" VARCHAR(240) NOT NULL,
    "academicLevel" VARCHAR(120),
    "institution" VARCHAR(200),
    "examinationYear" INTEGER,
    "originalFilename" VARCHAR(255) NOT NULL,
    "mimeType" VARCHAR(100) NOT NULL DEFAULT 'application/pdf',
    "storagePath" VARCHAR(700) NOT NULL,
    "fileSizeBytes" BIGINT,
    "pageCount" INTEGER,
    "status" "DocumentStatus" NOT NULL DEFAULT 'UPLOADING',
    "statusMessage" VARCHAR(500),
    "uploadedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "UploadedDocument_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentPage" (
    "id" UUID NOT NULL,
    "documentId" UUID NOT NULL,
    "pageNumber" INTEGER NOT NULL,
    "plainText" TEXT,
    "layoutData" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "DocumentPage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExtractedContent" (
    "id" UUID NOT NULL,
    "documentId" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
    "plainText" TEXT,
    "structure" JSONB,
    "checksum" VARCHAR(128),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ExtractedContent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudyNote" (
    "id" UUID NOT NULL,
    "documentId" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "title" VARCHAR(240) NOT NULL,
    "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
    "origin" "ContentOrigin" NOT NULL DEFAULT 'AI_GENERATED',
    "generatedAt" TIMESTAMPTZ(3),
    "publishedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "StudyNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NoteChapter" (
    "id" UUID NOT NULL,
    "noteId" UUID NOT NULL,
    "title" VARCHAR(240) NOT NULL,
    "position" INTEGER NOT NULL,
    "summary" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "NoteChapter_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NoteSection" (
    "id" UUID NOT NULL,
    "chapterId" UUID NOT NULL,
    "parentSectionId" UUID,
    "heading" VARCHAR(300) NOT NULL,
    "kind" VARCHAR(60) NOT NULL DEFAULT 'EXPLANATION',
    "content" JSONB NOT NULL,
    "position" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "NoteSection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SourceReference" (
    "id" UUID NOT NULL,
    "noteId" UUID NOT NULL,
    "sectionId" UUID,
    "pageId" UUID,
    "sourceLabel" VARCHAR(240),
    "excerpt" TEXT,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SourceReference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Highlight" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "documentId" UUID NOT NULL,
    "pageId" UUID,
    "sectionId" UUID,
    "selectedText" TEXT NOT NULL,
    "color" VARCHAR(30) NOT NULL DEFAULT 'emerald',
    "note" VARCHAR(1000),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Highlight_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Bookmark" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "documentId" UUID NOT NULL,
    "pageId" UUID,
    "sectionId" UUID,
    "label" VARCHAR(240),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Bookmark_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReadingProgress" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "documentId" UUID NOT NULL,
    "currentPage" INTEGER,
    "currentSection" VARCHAR(300),
    "progressBasisPoints" INTEGER NOT NULL DEFAULT 0,
    "lastReadAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ReadingProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExaminationDefinition" (
    "id" UUID NOT NULL,
    "documentId" UUID,
    "noteId" UUID,
    "subjectId" UUID,
    "stableKey" VARCHAR(100) NOT NULL,
    "version" INTEGER NOT NULL,
    "title" VARCHAR(240) NOT NULL,
    "format" "ExaminationFormat" NOT NULL,
    "mode" "ExaminationMode" NOT NULL,
    "durationMinutes" INTEGER,
    "instructions" TEXT,
    "status" "ContentStatus" NOT NULL DEFAULT 'DRAFT',
    "origin" "ContentOrigin" NOT NULL DEFAULT 'ORIGINAL',
    "totalMarks" DECIMAL(8,2),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ExaminationDefinition_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExaminationSection" (
    "id" UUID NOT NULL,
    "examinationId" UUID NOT NULL,
    "title" VARCHAR(240) NOT NULL,
    "instructions" TEXT,
    "position" INTEGER NOT NULL,
    "requiredQuestionCount" INTEGER,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ExaminationSection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Question" (
    "id" UUID NOT NULL,
    "sectionId" UUID NOT NULL,
    "parentQuestionId" UUID,
    "numberLabel" VARCHAR(80) NOT NULL,
    "type" "QuestionType" NOT NULL,
    "prompt" TEXT NOT NULL,
    "sharedMaterial" JSONB,
    "availableMarks" DECIMAL(8,2),
    "position" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "Question_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuestionOption" (
    "id" UUID NOT NULL,
    "questionId" UUID NOT NULL,
    "label" VARCHAR(40) NOT NULL,
    "content" JSONB NOT NULL,
    "position" INTEGER NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuestionOption_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AnswerKey" (
    "id" UUID NOT NULL,
    "examinationId" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "answers" JSONB NOT NULL,
    "origin" "ContentOrigin" NOT NULL DEFAULT 'ORIGINAL',
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AnswerKey_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MarkingScheme" (
    "id" UUID NOT NULL,
    "examinationId" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "criteria" JSONB NOT NULL,
    "origin" "ContentOrigin" NOT NULL DEFAULT 'ORIGINAL',
    "isVerified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MarkingScheme_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ExaminationAttempt" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "examinationId" UUID NOT NULL,
    "status" "AttemptStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "examinationVersion" INTEGER NOT NULL,
    "answerKeyVersion" INTEGER,
    "markingSchemeVersion" INTEGER,
    "startedAt" TIMESTAMPTZ(3),
    "submittedAt" TIMESTAMPTZ(3),
    "completedAt" TIMESTAMPTZ(3),
    "elapsedSeconds" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "ExaminationAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudentAnswer" (
    "id" UUID NOT NULL,
    "attemptId" UUID NOT NULL,
    "questionId" UUID NOT NULL,
    "response" JSONB NOT NULL,
    "savedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "submittedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "StudentAnswer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MarkingResult" (
    "id" UUID NOT NULL,
    "attemptId" UUID NOT NULL,
    "awardedMarks" DECIMAL(8,2),
    "availableMarks" DECIMAL(8,2),
    "percentage" DECIMAL(5,2),
    "summary" TEXT,
    "markedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "MarkingResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuestionFeedback" (
    "id" UUID NOT NULL,
    "resultId" UUID NOT NULL,
    "questionId" UUID NOT NULL,
    "awardedMarks" DECIMAL(8,2),
    "isCorrect" BOOLEAN,
    "explanation" TEXT,
    "correction" TEXT,
    "sourceRefs" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuestionFeedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudyProgress" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "subjectId" UUID,
    "documentId" UUID,
    "masteryBasisPoints" INTEGER NOT NULL DEFAULT 0,
    "completedSections" INTEGER NOT NULL DEFAULT 0,
    "attemptedQuestions" INTEGER NOT NULL DEFAULT 0,
    "correctQuestions" INTEGER NOT NULL DEFAULT 0,
    "lastActivityAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "StudyProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DocumentProcessingJob" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "documentId" UUID NOT NULL,
    "type" "ProcessingJobType" NOT NULL,
    "status" "ProcessingStatus" NOT NULL DEFAULT 'PENDING',
    "progress" INTEGER NOT NULL DEFAULT 0,
    "currentStage" VARCHAR(200),
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "inputChecksum" VARCHAR(128),
    "startedAt" TIMESTAMPTZ(3),
    "finishedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "DocumentProcessingJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AiProcessingJob" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "processingJobId" UUID,
    "provider" VARCHAR(80) NOT NULL DEFAULT 'ollama',
    "model" VARCHAR(160) NOT NULL,
    "operation" VARCHAR(120) NOT NULL,
    "status" "ProcessingStatus" NOT NULL DEFAULT 'PENDING',
    "requestMetadata" JSONB,
    "responseMetadata" JSONB,
    "startedAt" TIMESTAMPTZ(3),
    "finishedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "AiProcessingJob_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProcessingError" (
    "id" UUID NOT NULL,
    "processingJobId" UUID,
    "aiJobId" UUID,
    "code" VARCHAR(120) NOT NULL,
    "message" VARCHAR(1000) NOT NULL,
    "detail" JSONB,
    "retryable" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProcessingError_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContentGenerationMetadata" (
    "id" UUID NOT NULL,
    "documentId" UUID,
    "examinationId" UUID,
    "contentType" VARCHAR(100) NOT NULL,
    "contentVersion" INTEGER NOT NULL,
    "provider" VARCHAR(80) NOT NULL,
    "model" VARCHAR(160) NOT NULL,
    "promptVersion" VARCHAR(80) NOT NULL,
    "sourceChecksum" VARCHAR(128),
    "generatedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata" JSONB,

    CONSTRAINT "ContentGenerationMetadata_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_ownerKey_key" ON "User"("ownerKey");

-- CreateIndex
CREATE UNIQUE INDEX "UserPreference_userId_key" ON "UserPreference"("userId");

-- CreateIndex
CREATE INDEX "Subject_userId_name_idx" ON "Subject"("userId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "Subject_userId_slug_key" ON "Subject"("userId", "slug");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentCategory_type_key" ON "DocumentCategory"("type");

-- CreateIndex
CREATE UNIQUE INDEX "UploadedDocument_storagePath_key" ON "UploadedDocument"("storagePath");

-- CreateIndex
CREATE INDEX "UploadedDocument_userId_createdAt_idx" ON "UploadedDocument"("userId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "UploadedDocument_userId_status_idx" ON "UploadedDocument"("userId", "status");

-- CreateIndex
CREATE INDEX "UploadedDocument_subjectId_idx" ON "UploadedDocument"("subjectId");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentPage_documentId_pageNumber_key" ON "DocumentPage"("documentId", "pageNumber");

-- CreateIndex
CREATE UNIQUE INDEX "ExtractedContent_documentId_version_key" ON "ExtractedContent"("documentId", "version");

-- CreateIndex
CREATE INDEX "StudyNote_documentId_status_idx" ON "StudyNote"("documentId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "StudyNote_documentId_version_key" ON "StudyNote"("documentId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "NoteChapter_noteId_position_key" ON "NoteChapter"("noteId", "position");

-- CreateIndex
CREATE INDEX "NoteSection_parentSectionId_idx" ON "NoteSection"("parentSectionId");

-- CreateIndex
CREATE UNIQUE INDEX "NoteSection_chapterId_position_key" ON "NoteSection"("chapterId", "position");

-- CreateIndex
CREATE INDEX "SourceReference_noteId_idx" ON "SourceReference"("noteId");

-- CreateIndex
CREATE INDEX "SourceReference_pageId_idx" ON "SourceReference"("pageId");

-- CreateIndex
CREATE INDEX "Highlight_userId_documentId_idx" ON "Highlight"("userId", "documentId");

-- CreateIndex
CREATE INDEX "Bookmark_userId_documentId_idx" ON "Bookmark"("userId", "documentId");

-- CreateIndex
CREATE UNIQUE INDEX "ReadingProgress_userId_documentId_key" ON "ReadingProgress"("userId", "documentId");

-- CreateIndex
CREATE INDEX "ExaminationDefinition_documentId_idx" ON "ExaminationDefinition"("documentId");

-- CreateIndex
CREATE INDEX "ExaminationDefinition_subjectId_idx" ON "ExaminationDefinition"("subjectId");

-- CreateIndex
CREATE UNIQUE INDEX "ExaminationDefinition_stableKey_version_key" ON "ExaminationDefinition"("stableKey", "version");

-- CreateIndex
CREATE UNIQUE INDEX "ExaminationSection_examinationId_position_key" ON "ExaminationSection"("examinationId", "position");

-- CreateIndex
CREATE INDEX "Question_parentQuestionId_idx" ON "Question"("parentQuestionId");

-- CreateIndex
CREATE UNIQUE INDEX "Question_sectionId_position_key" ON "Question"("sectionId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "QuestionOption_questionId_position_key" ON "QuestionOption"("questionId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "AnswerKey_examinationId_version_key" ON "AnswerKey"("examinationId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "MarkingScheme_examinationId_version_key" ON "MarkingScheme"("examinationId", "version");

-- CreateIndex
CREATE INDEX "ExaminationAttempt_userId_createdAt_idx" ON "ExaminationAttempt"("userId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "ExaminationAttempt_userId_status_idx" ON "ExaminationAttempt"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "StudentAnswer_attemptId_questionId_key" ON "StudentAnswer"("attemptId", "questionId");

-- CreateIndex
CREATE UNIQUE INDEX "MarkingResult_attemptId_key" ON "MarkingResult"("attemptId");

-- CreateIndex
CREATE UNIQUE INDEX "QuestionFeedback_resultId_questionId_key" ON "QuestionFeedback"("resultId", "questionId");

-- CreateIndex
CREATE INDEX "StudyProgress_userId_lastActivityAt_idx" ON "StudyProgress"("userId", "lastActivityAt" DESC);

-- CreateIndex
CREATE INDEX "DocumentProcessingJob_status_createdAt_idx" ON "DocumentProcessingJob"("status", "createdAt");

-- CreateIndex
CREATE INDEX "DocumentProcessingJob_userId_documentId_idx" ON "DocumentProcessingJob"("userId", "documentId");

-- CreateIndex
CREATE INDEX "AiProcessingJob_userId_status_idx" ON "AiProcessingJob"("userId", "status");

-- CreateIndex
CREATE INDEX "ProcessingError_processingJobId_idx" ON "ProcessingError"("processingJobId");

-- CreateIndex
CREATE INDEX "ProcessingError_aiJobId_idx" ON "ProcessingError"("aiJobId");

-- CreateIndex
CREATE INDEX "ContentGenerationMetadata_documentId_contentType_contentVer_idx" ON "ContentGenerationMetadata"("documentId", "contentType", "contentVersion");

-- CreateIndex
CREATE INDEX "ContentGenerationMetadata_examinationId_contentType_content_idx" ON "ContentGenerationMetadata"("examinationId", "contentType", "contentVersion");

-- AddForeignKey
ALTER TABLE "UserPreference" ADD CONSTRAINT "UserPreference_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subject" ADD CONSTRAINT "Subject_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UploadedDocument" ADD CONSTRAINT "UploadedDocument_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UploadedDocument" ADD CONSTRAINT "UploadedDocument_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UploadedDocument" ADD CONSTRAINT "UploadedDocument_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "DocumentCategory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentPage" ADD CONSTRAINT "DocumentPage_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "UploadedDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExtractedContent" ADD CONSTRAINT "ExtractedContent_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "UploadedDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudyNote" ADD CONSTRAINT "StudyNote_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "UploadedDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NoteChapter" ADD CONSTRAINT "NoteChapter_noteId_fkey" FOREIGN KEY ("noteId") REFERENCES "StudyNote"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NoteSection" ADD CONSTRAINT "NoteSection_chapterId_fkey" FOREIGN KEY ("chapterId") REFERENCES "NoteChapter"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NoteSection" ADD CONSTRAINT "NoteSection_parentSectionId_fkey" FOREIGN KEY ("parentSectionId") REFERENCES "NoteSection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SourceReference" ADD CONSTRAINT "SourceReference_noteId_fkey" FOREIGN KEY ("noteId") REFERENCES "StudyNote"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SourceReference" ADD CONSTRAINT "SourceReference_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "NoteSection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SourceReference" ADD CONSTRAINT "SourceReference_pageId_fkey" FOREIGN KEY ("pageId") REFERENCES "DocumentPage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Highlight" ADD CONSTRAINT "Highlight_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Highlight" ADD CONSTRAINT "Highlight_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "UploadedDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Highlight" ADD CONSTRAINT "Highlight_pageId_fkey" FOREIGN KEY ("pageId") REFERENCES "DocumentPage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Highlight" ADD CONSTRAINT "Highlight_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "NoteSection"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bookmark" ADD CONSTRAINT "Bookmark_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bookmark" ADD CONSTRAINT "Bookmark_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "UploadedDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bookmark" ADD CONSTRAINT "Bookmark_pageId_fkey" FOREIGN KEY ("pageId") REFERENCES "DocumentPage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bookmark" ADD CONSTRAINT "Bookmark_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "NoteSection"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReadingProgress" ADD CONSTRAINT "ReadingProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReadingProgress" ADD CONSTRAINT "ReadingProgress_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "UploadedDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExaminationDefinition" ADD CONSTRAINT "ExaminationDefinition_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "UploadedDocument"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExaminationDefinition" ADD CONSTRAINT "ExaminationDefinition_noteId_fkey" FOREIGN KEY ("noteId") REFERENCES "StudyNote"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExaminationDefinition" ADD CONSTRAINT "ExaminationDefinition_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExaminationSection" ADD CONSTRAINT "ExaminationSection_examinationId_fkey" FOREIGN KEY ("examinationId") REFERENCES "ExaminationDefinition"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Question" ADD CONSTRAINT "Question_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "ExaminationSection"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Question" ADD CONSTRAINT "Question_parentQuestionId_fkey" FOREIGN KEY ("parentQuestionId") REFERENCES "Question"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuestionOption" ADD CONSTRAINT "QuestionOption_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnswerKey" ADD CONSTRAINT "AnswerKey_examinationId_fkey" FOREIGN KEY ("examinationId") REFERENCES "ExaminationDefinition"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MarkingScheme" ADD CONSTRAINT "MarkingScheme_examinationId_fkey" FOREIGN KEY ("examinationId") REFERENCES "ExaminationDefinition"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExaminationAttempt" ADD CONSTRAINT "ExaminationAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExaminationAttempt" ADD CONSTRAINT "ExaminationAttempt_examinationId_fkey" FOREIGN KEY ("examinationId") REFERENCES "ExaminationDefinition"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentAnswer" ADD CONSTRAINT "StudentAnswer_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "ExaminationAttempt"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudentAnswer" ADD CONSTRAINT "StudentAnswer_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MarkingResult" ADD CONSTRAINT "MarkingResult_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "ExaminationAttempt"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuestionFeedback" ADD CONSTRAINT "QuestionFeedback_resultId_fkey" FOREIGN KEY ("resultId") REFERENCES "MarkingResult"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuestionFeedback" ADD CONSTRAINT "QuestionFeedback_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudyProgress" ADD CONSTRAINT "StudyProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudyProgress" ADD CONSTRAINT "StudyProgress_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudyProgress" ADD CONSTRAINT "StudyProgress_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "UploadedDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentProcessingJob" ADD CONSTRAINT "DocumentProcessingJob_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentProcessingJob" ADD CONSTRAINT "DocumentProcessingJob_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "UploadedDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiProcessingJob" ADD CONSTRAINT "AiProcessingJob_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AiProcessingJob" ADD CONSTRAINT "AiProcessingJob_processingJobId_fkey" FOREIGN KEY ("processingJobId") REFERENCES "DocumentProcessingJob"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProcessingError" ADD CONSTRAINT "ProcessingError_processingJobId_fkey" FOREIGN KEY ("processingJobId") REFERENCES "DocumentProcessingJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProcessingError" ADD CONSTRAINT "ProcessingError_aiJobId_fkey" FOREIGN KEY ("aiJobId") REFERENCES "AiProcessingJob"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentGenerationMetadata" ADD CONSTRAINT "ContentGenerationMetadata_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "UploadedDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ContentGenerationMetadata" ADD CONSTRAINT "ContentGenerationMetadata_examinationId_fkey" FOREIGN KEY ("examinationId") REFERENCES "ExaminationDefinition"("id") ON DELETE CASCADE ON UPDATE CASCADE;
