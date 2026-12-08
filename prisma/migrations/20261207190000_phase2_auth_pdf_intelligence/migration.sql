-- Phase 1 used a local placeholder owner identity. The verified database has
-- no documents, notes, examinations, attempts, or jobs. Refuse to migrate if
-- that changes, rather than deleting real study data while replacing auth.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "UploadedDocument")
     OR EXISTS (SELECT 1 FROM "StudyNote")
     OR EXISTS (SELECT 1 FROM "ExaminationDefinition")
     OR EXISTS (SELECT 1 FROM "ExaminationAttempt")
     OR EXISTS (SELECT 1 FROM "DocumentProcessingJob") THEN
    RAISE EXCEPTION 'Phase 2 identity migration refused: study data now exists';
  END IF;
END $$;

DELETE FROM "User";

ALTER TABLE "UserPreference" ALTER COLUMN "ollamaTimeoutMs" SET DEFAULT 180000;
ALTER TABLE "UserPreference" ADD COLUMN "studyFontScale" INTEGER NOT NULL DEFAULT 100;

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "AccountStatus" AS ENUM ('ACTIVE', 'SUSPENDED');

-- CreateEnum
CREATE TYPE "PageExtractionStatus" AS ENUM ('EXTRACTED', 'EMPTY', 'IMAGE_ONLY', 'NEEDS_REVIEW', 'MANUALLY_CORRECTED', 'FAILED');

-- CreateEnum
CREATE TYPE "CoverageStatus" AS ENUM ('COVERED', 'PARTIAL', 'MISSING', 'NEEDS_REVIEW');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ContentOrigin" ADD VALUE 'AI_SUPPLEMENTARY';
ALTER TYPE "ContentOrigin" ADD VALUE 'MANUAL_IMPORT';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ProcessingJobType" ADD VALUE 'DOCUMENT_PIPELINE';
ALTER TYPE "ProcessingJobType" ADD VALUE 'STRUCTURE_ANALYSIS';
ALTER TYPE "ProcessingJobType" ADD VALUE 'TOPIC_ANALYSIS';

-- DropIndex
DROP INDEX "User_ownerKey_key";

-- AlterTable
ALTER TABLE "Bookmark" ADD COLUMN     "noteId" UUID,
ALTER COLUMN "documentId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "DocumentPage" ADD COLUMN     "correctedText" TEXT,
ADD COLUMN     "extractionStatus" "PageExtractionStatus" NOT NULL DEFAULT 'EXTRACTED',
ADD COLUMN     "hasImages" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "imageCoverageBasisPoints" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "invisibleTextLength" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "textChecksum" VARCHAR(128);

-- AlterTable
ALTER TABLE "DocumentProcessingJob" ADD COLUMN     "cancelRequestedAt" TIMESTAMPTZ(3),
ADD COLUMN     "checkpoint" JSONB,
ADD COLUMN     "completedUnits" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "heartbeatAt" TIMESTAMPTZ(3),
ADD COLUMN     "idempotencyKey" VARCHAR(200) NOT NULL,
ADD COLUMN     "retryAt" TIMESTAMPTZ(3),
ADD COLUMN     "totalUnits" INTEGER;

-- AlterTable
ALTER TABLE "ExaminationDefinition" ADD COLUMN     "extractionConfidence" INTEGER,
ADD COLUMN     "sourcePageStart" INTEGER,
ADD COLUMN     "userId" UUID NOT NULL;

-- AlterTable
ALTER TABLE "Highlight" ADD COLUMN     "noteId" UUID,
ALTER COLUMN "documentId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "Question" ADD COLUMN     "extractionConfidence" INTEGER,
ADD COLUMN     "sourcePageNumber" INTEGER,
ADD COLUMN     "sourceText" TEXT;

-- AlterTable
ALTER TABLE "StudyNote" ADD COLUMN     "packId" UUID,
ADD COLUMN     "subjectId" UUID,
ADD COLUMN     "userId" UUID NOT NULL,
ALTER COLUMN "documentId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "User" DROP COLUMN "ownerKey",
ADD COLUMN     "emailVerifiedAt" TIMESTAMPTZ(3),
ADD COLUMN     "role" "UserRole" NOT NULL DEFAULT 'USER',
ADD COLUMN     "status" "AccountStatus" NOT NULL DEFAULT 'ACTIVE',
ADD COLUMN     "supabaseAuthUserId" UUID NOT NULL,
ALTER COLUMN "email" SET NOT NULL;

-- CreateTable
CREATE TABLE "AdminAuditLog" (
    "id" UUID NOT NULL,
    "actorUserId" UUID NOT NULL,
    "action" VARCHAR(160) NOT NULL,
    "targetType" VARCHAR(120) NOT NULL,
    "targetId" VARCHAR(160),
    "purpose" VARCHAR(500) NOT NULL,
    "metadata" JSONB,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminAuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlatformSetting" (
    "id" UUID NOT NULL,
    "key" VARCHAR(160) NOT NULL,
    "value" JSONB NOT NULL,
    "updatedBy" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "PlatformSetting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SubjectStudyPack" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "subjectId" UUID NOT NULL,
    "title" VARCHAR(240) NOT NULL,
    "description" VARCHAR(1000),
    "version" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "SubjectStudyPack_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "StudyPackDocument" (
    "packId" UUID NOT NULL,
    "documentId" UUID NOT NULL,
    "addedAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudyPackDocument_pkey" PRIMARY KEY ("packId","documentId")
);

-- CreateTable
CREATE TABLE "DocumentExtractionWarning" (
    "id" UUID NOT NULL,
    "documentId" UUID NOT NULL,
    "pageNumber" INTEGER,
    "code" VARCHAR(100) NOT NULL,
    "message" VARCHAR(1000) NOT NULL,
    "detail" JSONB,
    "resolvedAt" TIMESTAMPTZ(3),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocumentExtractionWarning_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NoteReadingProgress" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "noteId" UUID NOT NULL,
    "lastChapterId" UUID,
    "lastSectionId" UUID,
    "completedChapterIds" JSONB NOT NULL DEFAULT '[]',
    "progressBasisPoints" INTEGER NOT NULL DEFAULT 0,
    "lastReadAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "NoteReadingProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PersonalNote" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "noteId" UUID NOT NULL,
    "sectionId" UUID,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "PersonalNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "QuestionNoteCoverage" (
    "questionId" UUID NOT NULL,
    "noteId" UUID NOT NULL,
    "sectionId" UUID,
    "status" "CoverageStatus" NOT NULL DEFAULT 'NEEDS_REVIEW',
    "explanation" VARCHAR(1000),
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "QuestionNoteCoverage_pkey" PRIMARY KEY ("questionId","noteId")
);

-- CreateIndex
CREATE INDEX "AdminAuditLog_createdAt_idx" ON "AdminAuditLog"("createdAt" DESC);

-- CreateIndex
CREATE INDEX "AdminAuditLog_actorUserId_createdAt_idx" ON "AdminAuditLog"("actorUserId", "createdAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "PlatformSetting_key_key" ON "PlatformSetting"("key");

-- CreateIndex
CREATE INDEX "SubjectStudyPack_userId_updatedAt_idx" ON "SubjectStudyPack"("userId", "updatedAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "SubjectStudyPack_userId_subjectId_title_key" ON "SubjectStudyPack"("userId", "subjectId", "title");

-- CreateIndex
CREATE INDEX "StudyPackDocument_documentId_idx" ON "StudyPackDocument"("documentId");

-- CreateIndex
CREATE INDEX "DocumentExtractionWarning_documentId_pageNumber_idx" ON "DocumentExtractionWarning"("documentId", "pageNumber");

-- CreateIndex
CREATE INDEX "NoteReadingProgress_userId_lastReadAt_idx" ON "NoteReadingProgress"("userId", "lastReadAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "NoteReadingProgress_userId_noteId_key" ON "NoteReadingProgress"("userId", "noteId");

-- CreateIndex
CREATE INDEX "PersonalNote_userId_noteId_idx" ON "PersonalNote"("userId", "noteId");

-- CreateIndex
CREATE INDEX "QuestionNoteCoverage_noteId_status_idx" ON "QuestionNoteCoverage"("noteId", "status");

-- CreateIndex
CREATE INDEX "Bookmark_userId_noteId_idx" ON "Bookmark"("userId", "noteId");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentProcessingJob_userId_idempotencyKey_key" ON "DocumentProcessingJob"("userId", "idempotencyKey");

-- CreateIndex
CREATE INDEX "ExaminationDefinition_userId_updatedAt_idx" ON "ExaminationDefinition"("userId", "updatedAt" DESC);

-- CreateIndex
CREATE INDEX "Highlight_userId_noteId_idx" ON "Highlight"("userId", "noteId");

-- CreateIndex
CREATE INDEX "StudyNote_userId_updatedAt_idx" ON "StudyNote"("userId", "updatedAt" DESC);

-- CreateIndex
CREATE INDEX "StudyNote_packId_version_idx" ON "StudyNote"("packId", "version");

-- CreateIndex
CREATE UNIQUE INDEX "User_supabaseAuthUserId_key" ON "User"("supabaseAuthUserId");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- AddForeignKey
ALTER TABLE "AdminAuditLog" ADD CONSTRAINT "AdminAuditLog_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubjectStudyPack" ADD CONSTRAINT "SubjectStudyPack_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SubjectStudyPack" ADD CONSTRAINT "SubjectStudyPack_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudyPackDocument" ADD CONSTRAINT "StudyPackDocument_packId_fkey" FOREIGN KEY ("packId") REFERENCES "SubjectStudyPack"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudyPackDocument" ADD CONSTRAINT "StudyPackDocument_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "UploadedDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentExtractionWarning" ADD CONSTRAINT "DocumentExtractionWarning_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "UploadedDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudyNote" ADD CONSTRAINT "StudyNote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudyNote" ADD CONSTRAINT "StudyNote_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StudyNote" ADD CONSTRAINT "StudyNote_packId_fkey" FOREIGN KEY ("packId") REFERENCES "SubjectStudyPack"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Highlight" ADD CONSTRAINT "Highlight_noteId_fkey" FOREIGN KEY ("noteId") REFERENCES "StudyNote"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Bookmark" ADD CONSTRAINT "Bookmark_noteId_fkey" FOREIGN KEY ("noteId") REFERENCES "StudyNote"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NoteReadingProgress" ADD CONSTRAINT "NoteReadingProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NoteReadingProgress" ADD CONSTRAINT "NoteReadingProgress_noteId_fkey" FOREIGN KEY ("noteId") REFERENCES "StudyNote"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NoteReadingProgress" ADD CONSTRAINT "NoteReadingProgress_lastChapterId_fkey" FOREIGN KEY ("lastChapterId") REFERENCES "NoteChapter"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NoteReadingProgress" ADD CONSTRAINT "NoteReadingProgress_lastSectionId_fkey" FOREIGN KEY ("lastSectionId") REFERENCES "NoteSection"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonalNote" ADD CONSTRAINT "PersonalNote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonalNote" ADD CONSTRAINT "PersonalNote_noteId_fkey" FOREIGN KEY ("noteId") REFERENCES "StudyNote"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PersonalNote" ADD CONSTRAINT "PersonalNote_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "NoteSection"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ExaminationDefinition" ADD CONSTRAINT "ExaminationDefinition_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuestionNoteCoverage" ADD CONSTRAINT "QuestionNoteCoverage_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuestionNoteCoverage" ADD CONSTRAINT "QuestionNoteCoverage_noteId_fkey" FOREIGN KEY ("noteId") REFERENCES "StudyNote"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "QuestionNoteCoverage" ADD CONSTRAINT "QuestionNoteCoverage_sectionId_fkey" FOREIGN KEY ("sectionId") REFERENCES "NoteSection"("id") ON DELETE SET NULL ON UPDATE CASCADE;
