# myExamPrep

**Learn. Practise. Excel.**

myExamPrep is a private, multi-user learning and examination-preparation
platform. Version `0.2.1` implements a source-led workflow and a Google OAuth
hotfix on top of the Phase 2 foundation:

1. register and verify an account with Supabase Auth;
2. upload an original educational PDF to private Vercel Blob storage;
3. extract selectable text and preserve page-level warnings and references;
4. identify examination questions and educational topics;
5. generate versioned, source-linked lessons with the existing local
   `qwen3:4b` Ollama model;
6. study, search, correct, bookmark, highlight, and track explicit reading
   progress inside the application.

Manual note and question import remains available when a PDF is scanned or the
local model is offline. Phase 2 does not implement the full examination runner
or automatic marking; extracted questions are saved for that later work.

## Stack

- Next.js 16 App Router, React 19, strict TypeScript, Tailwind CSS 4
- Supabase Auth with email/password, Google OAuth, and server-side session validation
- Prisma 7 and Neon PostgreSQL in the isolated `myexamprep` schema
- private Vercel Blob storage
- `unpdf` for server-side selectable-text extraction
- local Ollama provider (`qwen3:4b` by default)
- Node test runner and ESLint

## Local setup

Requirements: Node.js 20.9+, npm, access to the configured Neon database and
private Blob store, an active Supabase Auth project, and optionally the existing
local Ollama installation.

```bash
cp .env.example .env.local
npm install
npm run db:generate
npm run db:migrate:deploy
npm run dev
```

Open `http://localhost:3000`. In another terminal, run the bounded local
processing worker when documents are queued:

```bash
npm run worker
```

The worker processes one model generation at a time. It checkpoints completed
sections, so retries do not discard or regenerate successful work.

## Verification commands

```bash
npm run db:validate
npm run verify:isolation
npm run lint
npm run typecheck
npm test
npm run build
npm audit --omit=dev
```

The explicit integration checks are not part of the normal unit suite:

```bash
npm run acceptance:pdf
npm run acceptance:scanned-pdf
npm run acceptance:study-pack
npm run acceptance:manual-import
npm run acceptance:ai-offline
```

The PDF checks expect ignored synthetic fixtures under `tmp/pdfs/`. Integration
scripts create isolated synthetic records, verify persisted results, and remove
their records and private Blob objects. The main PDF scenario uses the existing
local Ollama instance and can take several minutes on a MacBook Air.

## Security and privacy

- Supabase stores passwords; the application never implements password storage.
- Private server operations validate the Supabase user and then include the
  local user ID in database queries.
- The designated administrator role is provisioned server-side only after
  Supabase reports the exact owner email as verified. Users cannot edit roles.
- Original PDFs remain unchanged, use private Blob access, and are streamed only
  after an ownership check.
- Ollama configuration remains server-side. Uploaded content is treated as
  untrusted data and cannot modify system configuration.
- Stable IDs, content versions, timestamps, and idempotency keys prepare data
  for a later user-isolated offline synchronization layer. No private content or
  credentials are cached by a service worker in this phase.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md),
[docs/DATABASE.md](docs/DATABASE.md), and
[docs/AUTHENTICATION.md](docs/AUTHENTICATION.md) for boundaries, data design,
and the provider dashboard configuration checklist.
