# Pathforge

**A gamified learning platform, and a personal wiki of technical subjects.**

**Live:** https://pathforge-orcin.vercel.app

Pathforge has two halves that share one database and one design language:

1. **The world** — a 3D universe of regions, territories and skill nodes. You move a topic forward by *demonstrating* it: a lesson, a comprehension check, a spaced review, a project milestone. XP, levels, quests and boss encounters are all generated server-side from a validated learning event.
2. **The wiki** — seven subjects (frontend, backend, Python, AI engineering, data analysis, DevOps, product management) as a path of short entries. Every entry has a plain-English explanation, key ideas, a worked example where it helps, common mistakes, sources, a diagram, a quiz and your own notes on the same page. Search covers both the entries and your notes.

The rule both halves answer to: **reward demonstrated learning, not activity.** Nothing is awarded for opening a page, and nothing educational is locked behind a purchase, a streak or grinding.

---

## Stack and skills

**Application**
- Next.js 15 (App Router, server components, route handlers), React 19, TypeScript 5 (strict)
- Tailwind CSS 3 with a custom design system: tokens in `globals.css`, `.panel` / `.eyebrow` / `.numeric` primitives, a canvas starfield, CSS 3D depth, `prefers-reduced-motion` respected everywhere
- Radix UI primitives, lucide-react icons, sonner toasts, class-variance-authority

**Data**
- PostgreSQL 17 with Prisma 6: typed client, versioned SQL migrations, JSONB for content payloads, GIN indexes over generated `tsvector` columns for full-text search
- Content authored as typed TypeScript data (`prisma/wiki/*.ts`), generated into the database by an idempotent seed, and verified against its source roadmap by a script

**Server**
- Node runtime, session cookies (hashed tokens, `HttpOnly`, `SameSite=Lax`), bcrypt password hashing, zod validation at every boundary, an origin check on state-changing requests, in-memory rate limiting
- A reward engine with an idempotent XP ledger (unique `eventId`), server-resolved amounts, mastery tiers, spaced review, quests and achievements
- Lazy environment validation, so the app builds and serves a clear "no database configured" state instead of crashing

**Practices**
- Migrations that are safe to re-run, a seed that is safe to re-run, content-hash gated so a deploy seeds only when content changed
- Tests with Vitest against a real PostgreSQL database, plus pure content tests (quiz generation, roadmap coverage)
- Accessibility: real semantics, keyboard paths, labelled inputs, colour contrast, reduced motion
- Deploy on Vercel from `master`, with migrations applied during the build

---

## What is in the wiki

| Track | Entries | Source roadmap |
|---|---|---|
| Frontend | 45 | https://roadmap.sh/frontend |
| Backend | 47 | https://roadmap.sh/backend |
| Python | 31 | https://roadmap.sh/python |
| AI engineer | 27 | https://roadmap.sh/ai-engineer |
| Data analyst | 22 | https://roadmap.sh/data-analyst |
| DevOps | 26 | https://roadmap.sh/devops |
| Product manager | 23 | https://roadmap.sh/product-manager |

221 entries, 837 quiz questions, 890 roadmap.sh node labels covered. `npm run wiki:verify` prints the coverage per track and fails if any label is neither covered by an entry nor listed as skipped with a reason.

**Content sources and credit.** The topic trees (which topics exist, and how they are grouped) come from the roadmap.sh roadmaps linked above. The explanations, examples, mistakes, diagrams and quiz questions are written for Pathforge and are not copied from roadmap.sh or anywhere else. The fetched node lists are kept in `prisma/wiki/sources/*.json` so coverage can be checked offline and re-checked later.

---

## Where things live

```
prisma/
  schema.prisma              data model (world + wiki + reward ledger)
  migrations/                versioned SQL, applied on deploy
  seed.ts                    world content, then the wiki
  wiki/
    types.ts                 content types and diagram helpers
    <track>.ts               the authored entries, one file per subject
    index.ts                 assembles tracks, generates quizzes, content hash
    seed.ts                  idempotent wiki seed
    sources/*.json           the roadmap.sh node lists coverage is checked against
scripts/
  ensure-content.ts          build step: migrate, then seed only if content changed
  verify-wiki.ts             roadmap.sh coverage check
  demo-progress.ts           a demo learner with real evidence behind every state
src/
  app/(app)/                 the product: hub, world, wiki, quests, review, awards, profile
  app/(app)/wiki/            index, track, topic, search, notes
  app/api/wiki/              quiz submit, notes CRUD
  components/wiki/           diagram, quiz runner, notes panel
  server/services/wiki.ts    wiki queries, quiz scoring, notes, full-text search
  server/services/reward.ts  XP policy, levels, idempotent ledger
  lib/env.ts, lib/prisma.ts  lazy environment and database client
docs/
  REWARDS.md                 XP economy, reward rules, anti-exploitation
  WIKI.md                    how the wiki is built, authored and checked
```

---

## Running it locally

```bash
npm install
cp .env.example .env          # point DATABASE_URL at a PostgreSQL 14+ server
npm run db:setup              # migrations + seed (world and wiki)
npm run dev                   # http://localhost:3000
```

With no `DATABASE_URL` the app still builds and serves the marketing page and auth screens; data-backed pages show an explicit "no database configured" state instead of crashing.

Useful commands:

| Command | Purpose |
|---|---|
| `npm run dev` / `npm run build` / `npm start` | Development, production build, production server |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:seed` | Seed world + wiki content (idempotent) |
| `npm run content:sync` | Migrate, then seed only if the content hash changed |
| `npm run wiki:verify` | Check wiki coverage against the roadmap.sh node lists |
| `npm test` | Test suite (needs `TEST_DATABASE_URL`) |
| `npm run typecheck` | TypeScript, no emit |
| `GET /api/health` | Liveness plus database state |

Demo learner with real evidence behind every state:

```bash
npx tsx scripts/demo-progress.ts    # demo@pathforge.app / pathforge123
```

---

## How it deploys

- Vercel builds from `master`. The build is `prisma generate && tsx scripts/ensure-content.ts && next build`.
- `ensure-content.ts` runs `prisma migrate deploy` and then seeds only when `contentVersion()` differs from the version stored in `ContentVersion`. A content change ships with its own data; an unchanged deploy does no database work.
- With no `DATABASE_URL` at build time the step logs and exits, so a local build never needs a database.
- Environment variables live in the host, never in the repo: `DATABASE_URL`, `APP_URL`, `SESSION_TTL_DAYS`, and optional AI provider settings.

---

## Decisions worth knowing

- **Demonstrated, not clicked.** Every XP award is a ledger row with a unique `eventId`, tied to the event that earned it. Replaying a request returns the original award instead of a second one.
- **Quizzes are generated, not hand-written per question.** Four question types per entry are built from the entry's own content (definition, identify, mistake, key idea), with wrong answers drawn from neighbouring topics in the same track. That keeps 837 questions consistent with 221 entries, and a content edit updates its questions automatically. A few entries add hand-written applied questions on top.
- **Quiz answers never reach the client.** The page receives prompts and options; scoring, explanations and XP happen on the server, and a wrong answer links back to the section that covers it.
- **Notes are first-class.** Markdown, per topic, searchable through the same full-text index as the entries, with the note text stored separately from the rendered view.
- **Search is one query over two tables** with a GIN index on a generated `tsvector`, plus a substring fallback so a symbol or a code fragment still finds something.
- **Content is code.** The wiki is TypeScript data reviewed in a diff, seeded idempotently, and checked against the roadmap it came from. No CMS, no hand-edited production rows.
- **The app never depends on a database to build.** Lazy env validation is what makes the build step safe on a machine with nothing configured.

---

## Known limits

- The wiki content is written for a technical reader who is new to each topic. It is a starting point with sources, not a substitute for the official documentation.
- Quiz grading is exact-match multiple choice. There are no free-text answers yet, so a quiz cannot check whether you can *write* the code, only whether you recognise the right idea.
- Full-text search is English-only and does not search inside code blocks in notes.
- Rate limiting is in-memory, which is correct for a single instance and not for a fleet.
- The roadmap.sh node lists are a snapshot (`prisma/wiki/sources/*.json`, fetched 2026-12-17). Re-fetch them and re-run `npm run wiki:verify` when the source roadmaps change.
- The world half and the wiki half keep separate progress: a wiki quiz does not move a skill node in the world.

---

## Docs

- `docs/REWARDS.md` — reward rules, XP economy, progression, anti-exploitation, tests.
- `docs/WIKI.md` — how the wiki content is authored, generated, seeded, checked and searched.

Game ranks (Initiate … Grandmaster) are Pathforge progression labels, not professional certification.
