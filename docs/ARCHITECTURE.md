# myExamPrep architecture

## Runtime boundaries

- `src/app`: routes, layouts, metadata, server actions, and narrow API handlers.
- `src/components`: responsive shell and focused interface components.
- `src/domain`: framework-independent validation and examination/document contracts.
- `src/server/auth`: single-owner signed-session enforcement.
- `src/server/db`: the isolated Prisma database client.
- `src/server/documents`: private storage registration and owner-scoped data access.
- `src/server/ai`: provider interface and the Ollama implementation.
- `src/server/settings`: persisted user preferences.
- `prisma`: the complete relational model and isolated foundation migration.

Server Components query through server modules. Client Components receive only
the fields needed to render or to initiate a narrowly authorized operation.
Mutating routes and Server Actions authenticate independently.

## Implemented in Phase 1

- responsive application navigation and focused reading workspace;
- light/dark appearance and persisted preferences;
- secure single-owner sessions without public registration;
- private, validated PDF upload registration, retrieval, listing, and deletion;
- document metadata and honest processing states;
- Ollama endpoint/model availability check and graceful offline reporting;
- complete relational foundations for study content, exams, attempts, marking,
  progress, processing errors, and generation provenance.

## Prepared, not implemented

PDF extraction, OCR, note generation, test reconstruction/generation, the timed
exam runner, and written-answer marking have versioned models and route space,
but no placeholder implementation. Existing content and non-AI features are
designed to remain usable while Ollama is offline.

## Future processing boundary

Long inputs must be split into bounded page/chapter jobs. A content checksum,
provider/model identifiers, prompt version, and output version prevent needless
regeneration and keep historical examinations reproducible.
