# Database and ownership

Prisma connects to PostgreSQL with `schema=myexamprep`. All current application
objects live in that isolated schema. The discontinued JobSubmit/Capt. Bob Cedis
public-schema tables were removed only after their migration history and closed
foreign-key graph established exclusive legacy ownership.

## Main entity groups

- Identity: `User`, `UserPreference`, `AdminAuditLog`, `PlatformSetting`.
- Documents: `Subject`, `DocumentCategory`, `UploadedDocument`, `DocumentPage`,
  `ExtractedContent`, `ExtractionWarning`.
- Study content: `StudyPack`, `StudyPackDocument`, `StudyNote`, `NoteChapter`,
  `NoteSection`, `SourceReference`, `Highlight`, `Bookmark`,
  `NoteReadingProgress`, `PersonalNote`.
- Examinations: `ExaminationDefinition`, `ExaminationSection`, `Question`,
  `QuestionOption`, `QuestionNoteCoverage`, `AnswerKey`, `MarkingScheme`.
- Activity: `ExaminationAttempt`, `StudentAnswer`, `MarkingResult`,
  `QuestionFeedback`, `StudyProgress`.
- Processing: `DocumentProcessingJob`, `AiProcessingJob`, `ProcessingError`,
  `ContentGenerationMetadata`.

Study notes, examinations, answer keys, and marking schemes are versioned.
Attempts retain the exact versions used, so later edits cannot silently alter
historical results. Questions preserve original labels and may form a
self-referential tree for nested structures such as `1(b)(ii)`.

## Authorization boundary

Supabase Auth IDs map uniquely to local users. Uploaded documents, notes,
examinations, attempts, jobs, packs, and reading activity have an explicit user
root. Every private server query includes the authenticated local user ID; an
object ID alone is never authorization. Administrative access requires the
server-provisioned `ADMIN` role and is audited.

The ownership integration check creates two synthetic identities, confirms
cross-user document/note/job reads are rejected, confirms the ordinary default
role is `USER`, and removes the test records.

## Migrations

Migrations are forward-only. The Phase 2 identity migration refuses to delete
the original placeholder owner if study data exists, preventing an accidental
cascade. Processing records use idempotency keys and checkpoints to make job
recovery and future offline synchronization deterministic.
