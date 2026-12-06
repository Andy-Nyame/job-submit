# myExamPrep

**Learn. Practise. Excel.**

myExamPrep is a private learning and examination preparation platform. Version
`0.1.0` establishes the foundation for a source-led workflow:

1. store an original educational PDF privately;
2. extract and structure its content in bounded processing jobs;
3. create traceable study notes;
4. prepare an original or generated examination without flattening written questions;
5. retain attempts, marking versions, feedback, results, and learning progress.

Phase 1 implements the application shell, owner authentication, settings,
private PDF registration/storage/access/deletion, the study workspace, data
contracts, persistence schema, and Ollama availability checks. It does **not**
claim to extract PDFs, generate notes, run full examinations, or mark written
answers. Those capabilities are intentionally reserved for later phases.

## Stack

- Next.js 16 App Router and React 19
- strict TypeScript and Tailwind CSS 4
- Prisma 7 with Neon PostgreSQL
- private Vercel Blob storage
- server-only local Ollama provider foundation (`qwen3:4b` by default)
- Node's built-in test runner and ESLint

The app uses npm, as indicated by `package-lock.json`.

## Local setup

Requirements: Node.js 20.9+, npm 10+, the configured PostgreSQL database, and
optionally the existing private Blob store and local Ollama installation.

```bash
npm install
npm run db:generate
npm run db:migrate:deploy
npm run dev
```

Before running the commands, create `.env.local` from `.env.example` on a new
checkout, or merge the new variables into an existing local file without
overwriting retained database and Blob credentials. Generate a unique owner
access key (12+ characters) and a random session secret (32+ characters). Never
commit them. Open
`http://localhost:3000` and sign in with the configured owner access key.

Useful checks:

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Isolation and privacy

- PostgreSQL access is forced into the `myexamprep` schema. The discontinued
  application's `public` schema is not modified by application queries or the
  Phase 1 migration.
- Blob objects are private and use a `myexamprep/documents/` prefix. File reads
  and deletions require the authenticated owner and an owner-scoped database
  lookup.
- Original PDFs are stored unchanged. Phase 1 sends no uploaded document to
  Ollama or another AI provider.
- There is no public registration route. The signed session cookie is HTTP-only,
  same-site, and secure in production.
- Every private domain record is rooted in or queryable through an owning user.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) and
[docs/DATABASE.md](docs/DATABASE.md) for implementation boundaries.
