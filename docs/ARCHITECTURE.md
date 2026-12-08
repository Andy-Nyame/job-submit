# myExamPrep architecture

## Runtime boundaries

- `src/app`: routes, layouts, server actions, and narrow HTTP handlers.
- `src/components`: application shell, upload workflow, processing status, and
  focused study-reader controls.
- `src/domain`: framework-independent validation, question parsing, and data
  contracts.
- `src/server/auth`: Supabase session verification, local identity provisioning,
  account-state checks, and role authorization.
- `src/server/documents`: ownership-scoped document and private Blob operations.
- `src/server/pdf`: bounded PDF inspection and page extraction.
- `src/server/processing`: staged, persistent document-to-note pipeline and
  single-concurrency local worker.
- `src/server/ai`: provider interface and schema-validated Ollama adapter.
- `src/server/db`: isolated Prisma client.
- `prisma`: relational model and forward-only migrations.

Server Components query through server-only modules. Client Components receive
only render data or identifiers for narrowly authorized operations. Mutating
route handlers and Server Actions authenticate independently.

## Authentication and administration

Supabase Auth provides registration, email verification, password recovery,
password reset, and persistent sessions. Proxy middleware refreshes cookies;
protected server routes still call `getUser()` and enforce status/ownership.

The verified account `nyameandy8@gmail.com` is provisioned as `ADMIN` on the
server. Every other account defaults to `USER`. The administrator dashboard uses
persisted application data and records purpose-limited administrative actions.
It does not expose a role-editing operation.

## Document processing

The idempotent pipeline persists every stage:

1. extract ordered pages and warnings;
2. identify and persist original questions;
3. check Ollama/model availability;
4. generate a structured topic outline;
5. generate and persist one bounded lesson at a time;
6. validate structured output;
7. record question-to-note coverage;
8. assemble and publish the versioned note.

Each job stores checkpoints, completed units, failures, retry state, and model
request metadata. A document/model/prompt/version identity prevents duplicate
jobs. Cancellation and model outages leave completed sections readable.

Selectable text extraction is AI-independent. Image-only or unreadable pages
are never silently dropped: they receive explicit warnings and remain available
through the original PDF. No local OCR engine or OCR model is bundled; manual
correction/import is the bounded fallback.

## Study content

Generated lessons distinguish extracted grounding, AI explanation,
supplementary knowledge, and uncertainty. Source references point to stored page
identities rather than invented quotations. Users can search notes, choose a
font size, edit into a new version, and persist explicit chapter completion,
bookmarks, highlights, and personal notes.

Subject packs consolidate ready notes while retaining document and examination
year identities. Extracted questions remain versioned and editable for the
future examination engine.

## AI independence and future offline work

Authentication, original PDF access, selectable-text extraction, saved notes,
manual imports, question review, and learning progress do not require Ollama.
AI generation is local-only and accessed from server code.

The data layer uses stable UUIDs, monotonically versioned content, timestamps,
and idempotency keys. Those choices support a later PWA with per-user IndexedDB,
downloaded packs, offline attempts, and a conflict-aware sync queue. Phase 2 does
not install a service worker or cache private responses.
