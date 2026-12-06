# Database foundation

Prisma connects to PostgreSQL with `schema=myexamprep` added to the configured
URL. The foundation migration creates that schema and all new objects inside its
search path. Legacy tables in `public` are not dropped or queried.

## Main entity groups

- Identity: `User`, `UserPreference`.
- Documents: `Subject`, `DocumentCategory`, `UploadedDocument`, `DocumentPage`,
  `ExtractedContent`.
- Study content: `StudyNote`, `NoteChapter`, `NoteSection`, `SourceReference`,
  `Highlight`, `Bookmark`, `ReadingProgress`.
- Examinations: `ExaminationDefinition`, `ExaminationSection`, `Question`,
  `QuestionOption`, `AnswerKey`, `MarkingScheme`.
- Activity: `ExaminationAttempt`, `StudentAnswer`, `MarkingResult`,
  `QuestionFeedback`, `StudyProgress`.
- Processing: `DocumentProcessingJob`, `AiProcessingJob`, `ProcessingError`,
  `ContentGenerationMetadata`.

Study notes, examinations, answer keys, and marking schemes are versioned.
Attempts record the exact versions used. Questions form a self-referential tree,
allowing labels such as `1(b)(ii)` while sections retain shared instructions and
answer-count rules.

Ownership uses required user foreign keys on uploaded sources, attempts,
progress, and jobs. Other records are reached through those owned roots. All
private reads and mutations must include the authenticated user boundary.
