# Pathforge

[![Next.js 15](https://img.shields.io/badge/Next.js-15%20App%20Router-000000.svg?style=flat&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB.svg?style=flat&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6.svg?style=flat&logo=typescript&logoColor=white)](tsconfig.json)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17%20%2B%20Prisma%206-336791.svg?style=flat&logo=postgresql&logoColor=white)](prisma/schema.prisma)
[![Content](https://img.shields.io/badge/wiki-221%20entries%20%C2%B7%20837%20questions-6E9F18.svg)](prisma/wiki)
[![Live](https://img.shields.io/badge/live-pathforge--orcin.vercel.app-000000.svg)](https://pathforge-orcin.vercel.app)

> A gamified learning platform and a personal wiki of technical subjects, sharing one database. You move a topic forward by **demonstrating** it, never by opening a page: every XP award is a ledger row tied to a validated learning event, resolved on the server.

**Live:** https://pathforge-orcin.vercel.app

---

## Why I built this

Every learning platform I had used rewarded the wrong thing. Streaks rewarded opening the app. Badges rewarded clicking. Course progress rewarded watching a video to the end, which is not the same as being able to do the thing. Meanwhile the material itself lived in a roadmap image: a tree of topics with no explanation, no example, and no way to check whether you actually understood a node.

Pathforge is two answers to that, in one application:

1. **A world where progress means proof.** Regions, territories and skill nodes, with XP, levels, quests and boss encounters, but every award comes from a learning event the server validated: a lesson completed with its comprehension check, an assessment passed, a project milestone, a spaced review session. Nothing is granted for arriving.
2. **A wiki you would actually use while working.** Seven tracks, 221 short entries, each with a plain-English explanation, key ideas, a worked example, common mistakes, sources, a diagram, a quiz and your own notes on the same page. Search covers the entries and your notes together, because half the time the thing you remember is something you wrote.

The rule both halves answer to: **reward demonstrated learning, not activity.** Nothing educational is locked behind a purchase, a streak or grinding. If you can do the thing, you can prove it and move on.

The build constraints were mine, and they explain most of the code:

- **Content is code.** The wiki lives in typed TypeScript files, reviewed in a diff, seeded idempotently, and checked against the roadmap it came from. No CMS, no hand-edited production rows.
- **The app must survive a bad deploy.** With no database configured it still builds and serves the marketing and auth pages, and data pages say "database unavailable" instead of crashing.
- **Quizzes must stay honest as content changes.** They are generated from each entry's own text, so editing an entry updates its questions instead of leaving a hand-written question behind that no longer matches.

---

## What is in it

### The world

| Surface | What it does |
| :--- | :--- |
| Hub | Today's quests, the next review, the next node, current level and rank. |
| World map | Regions, territories and skill nodes for a roadmap, with your mastery state on each node. |
| Enrolment | Enrol in a roadmap; nodes unlock as their prerequisites are met. |
| Lessons | Read, then answer the comprehension check. XP is awarded on the check, not the read. |
| Assessments | Graded checks per node, with attempts stored. |
| Projects and milestones | A milestone is completed by recording it, and that is what earns the milestone XP. |
| Quests | Generated from your state (a review is due, a node is close to mastery), dismissible. |
| Review | A spaced-review queue built from your mastery evidence. |
| Awards | Achievements, cosmetics and ranks. |

### The wiki

Seven tracks, 221 entries, 837 generated quiz questions:

| Track | Entries | Source roadmap |
| :--- | ---: | :--- |
| Frontend | 45 | https://roadmap.sh/frontend |
| Backend | 47 | https://roadmap.sh/backend |
| Python | 31 | https://roadmap.sh/python |
| AI engineer | 27 | https://roadmap.sh/ai-engineer |
| Data analyst | 22 | https://roadmap.sh/data-analyst |
| DevOps | 26 | https://roadmap.sh/devops |
| Product manager | 23 | https://roadmap.sh/product-manager |

890 roadmap.sh node labels are accounted for: each is either covered by an entry or listed as skipped with a reason, and `npm run wiki:verify` fails if one is neither.

**Credit where it belongs.** The topic trees come from the roadmap.sh roadmaps linked above. The explanations, examples, mistakes, diagrams and quiz questions are written for Pathforge. The fetched node lists are committed under `prisma/wiki/sources/*.json` so coverage can be checked offline and re-checked later.

---

## Small terms used in this repo

| Term | What it means here |
| :--- | :--- |
| **XP ledger** | Every award is a row in `XPTransaction` with a unique `eventId`. Replaying the same request returns the original row instead of awarding twice. |
| **`eventId`** | The idempotency key: it identifies the learning event (this lesson completion, this quiz attempt), not the request. |
| **Mastery** | Per-node state built from evidence (lesson, assessment, review, milestone), with tiers rather than a single percentage. |
| **Spaced review** | A queue that resurfaces a node after an interval, so retention is checked rather than assumed. |
| **Quest** | A short, generated objective derived from your state. Dismissible, not mandatory. |
| **Boss encounter** | A harder challenge on a territory that awards more XP. Same ledger, higher stake. |
| **Skill node** | One topic in the world, with prerequisites, lessons, an assessment and a mastery state. |
| **Region / territory** | The two grouping levels above a skill node in a roadmap. |
| **Roadmap enrolment** | The record that says you are working on a roadmap. It is what makes progress yours rather than global. |
| **Content hash** | `contentVersion()`: a SHA-256 of the built wiki, truncated to 16 characters. A deploy seeds only when this changes. |
| **Idempotent seed** | Running it twice leaves the same data. The wiki seed upserts by slug; the world seed is safe to re-run. |
| **`tsvector` / GIN index** | PostgreSQL full-text: a generated column holding the searchable text, with a GIN index for fast matching. |
| **`websearch_to_tsquery`** | Turns a user's search string into a query safely, including quoted phrases and `-exclusions`, without hand-built SQL. |
| **`ts_rank_cd`** | PostgreSQL's cover-density rank: how often and how closely the query terms appear. Used to order results. |
| **`count(*) OVER ()`** | A window function that returns the total match count alongside each row, so pagination needs one query, not two. |
| **Distractor** | A wrong answer in a multiple-choice question. Here it is always a real sentence from a neighbouring topic. |
| **Passing score** | Per quiz, stored on the `WikiQuiz` row. A pass awards XP; a fail still records the attempt and its review. |
| **JSONB** | Postgres's binary JSON type, used for content payloads and stored answers where the shape is genuinely open. |
| **Server component** | A React component rendered on the server. Most pages here are these; the quiz runner and notes panel are client components. |
| **Route handler** | A Next.js API endpoint under `src/app/api/**/route.ts`. |
| **Lazy environment validation** | `env` is parsed by Zod on first use, not at import, so a build with no `DATABASE_URL` succeeds. |
| **`DatabaseUnavailableError`** | Thrown when a caller needs Postgres and there is none. Handlers turn it into a 503, pages render the explicit unavailable state. |
| **Session cookie** | A hashed token in an `HttpOnly`, `SameSite=Lax` cookie; the database stores the hash, not the token. |
| **Origin check** | State-changing requests must come from the app's own origin, on top of the session cookie. |
| **In-memory rate limit** | A fixed-window counter per key held in the process. Correct for one instance; documented as wrong for a fleet. |

---

## Architecture

```text
                    ┌──────────────────────────────────────────┐
                    │  One Next.js app (App Router)            │
                    │                                          │
   browser ────────►│  pages: hub, world, wiki, quests, review,│
                    │         awards, profile, auth            │
                    │  route handlers: /api/game/*, /api/wiki/*│
                    │         /api/auth/*, /api/health         │
                    └───────────────┬──────────────────────────┘
                                    │
                     server services (src/server/services)
                     learning · reward · wiki · quest · mastery
                     world · achievements · streak · content
                                    │
                                    ▼
                          Prisma 6 ── PostgreSQL 17
                                    ▲
                                    │
              content pipeline: prisma/wiki/*.ts (typed data)
                 buildWiki() → contentVersion() → seedWiki()
                 scripts/ensure-content.ts runs during the build
```

Two properties fall out of that shape:

- **The two halves share one schema.** A `WikiQuizAttempt` and an `AssessmentAttempt` both feed the same reward engine, so XP cannot be earned two different ways with two different rules.
- **The database is content, not configuration.** A deploy brings its own wiki content with it: `ensure-content.ts` migrates, compares the content hash, and seeds only when the content actually changed.

---

## The data model

38 models, grouped by what they serve:

| Group | Models |
| :--- | :--- |
| Accounts | `User`, `Session`, `UserSettings` |
| The world | `LearningDomain`, `Roadmap`, `RoadmapEnrollment`, `SkillNode`, `TopicGroup`, `SkillNodePrerequisite`, `Lesson`, `LessonCompletion`, `Assessment`, `AssessmentQuestion`, `AssessmentAttempt`, `Project`, `ProjectMilestone`, `ProjectMilestoneCompletion` |
| Progression | `UserGameProfile`, `XPTransaction`, `AchievementDefinition`, `UserAchievement`, `QuestDefinition`, `UserQuest`, `Challenge`, `ChallengeAttempt`, `UserMasteryEvidence`, `UserStreakRecord`, `UserSkillProgress`, `CosmeticItem`, `UserCosmeticInventory`, `SeasonalEvent` |
| The wiki | `WikiTrack`, `WikiTopic`, `WikiQuiz`, `WikiQuizQuestion`, `WikiQuizAttempt`, `WikiNote`, `ContentVersion` |

Two choices worth noting. **`XPTransaction.eventId` is unique**, which is the whole anti-cheat story in one constraint. And **`ContentVersion` is a single row keyed `wiki`** holding the hash of the last seed, which is what makes a deploy self-seeding without reseeding on every build.

---

## The code, section by section

### 1. The XP economy (`src/server/services/reward.ts`)

Amounts live in one table, so a policy change is one edit:

```ts
export const XP_POLICY: Record<string, number> = {
  lesson_complete: 10,
  assessment_pass: 15,
  challenge_pass: 20,
  boss_pass: 50,
  milestone_complete: 30,
  quest_complete: 10,
  review_session: 10,
  roadmap_complete: 200,
  wiki_quiz_pass: 12,
} as const;
```

Levels use a curve rather than a flat step, so early progress feels quick and later progress needs real work:

```ts
/** Cumulative XP required to reach `level` (level 1 starts at 0). */
export function xpForLevel(level: number): number {
  if (level <= 1) return 0;
  return Math.floor(60 * Math.pow(level - 1, 1.4));
}

export function levelForXP(totalXP: number): number {
  let level = 1;
  while (xpForLevel(level + 1) <= totalXP) level += 1;
  return level;
}
```

Ranks are labels at fixed levels (Initiate, Explorer, Apprentice, Practitioner, Specialist, Expert, Master, Grandmaster). They are Pathforge progression labels, not professional certification, and the README and the app both say so.

**The award path is where the design lives.** `awardXP()` looks the `eventId` up first:

```ts
const existing = await prisma.xPTransaction.findUnique({
  where: { eventId: input.eventId },
  select: { id: true, userId: true, amount: true, createdAt: true },
});
if (existing) {
  // Idempotent replay: return the original award without duplicating.
  const profile = await prisma.userGameProfile.findUnique({ where: { userId: existing.userId } });
  ...
  return { transaction: existing, profile, ... };
}
```

Three consequences, all deliberate:

- **A double-click cannot double the XP.** The second request returns the first award.
- **An ineligible event still writes a row**, with `amount: 0` and `" [not eligible]"` appended to the reason. That keeps the ledger a complete history of attempts rather than a list of wins, which is what makes progression debuggable.
- **Amounts are resolved on the server.** The client never sends an amount; it sends the event, and the policy decides.

### 2. Quiz generation (`prisma/wiki/index.ts`)

837 questions across 221 entries, generated from the entries themselves. Four types, each answerable from the entry:

```ts
/**
 *  - definition: which line describes this topic
 *  - identify:   which topic does this line describe
 *  - mistake:    which of these is a mistake people make with it
 *  - idea:       which of these is one of its key ideas
 *
 * Neighbours from the same track supply the wrong answers, which keeps the
 * distractors plausible without inventing anything.
 */
```

The definition question, end to end:

```ts
const definitionOptions: string[] = [topic.summary];
const seenDefinitions = new Set([topic.summary]);
for (const peer of pickDistractors([...poolForDefinition, ...wide], `${topic.slug}:def`, 24, (p) => p.slug)) {
  uniquePush(definitionOptions, peer.summary, seenDefinitions);
  if (definitionOptions.length === 4) break;
}
if (definitionOptions.length === 4) {
  push({
    type: "definition",
    prompt: `Which line best describes ${topic.title}?`,
    options: shuffle(definitionOptions, `${topic.slug}:def`),
    correctAnswer: topic.summary,
    explanation: topic.why,
    sectionKey: "what-it-is",
  });
}
```

Details that make this hold up:

- **Distractors are real sentences from neighbouring topics**, never invented wrong answers. A distractor that is obviously nonsense teaches nothing; one from the adjacent topic makes you actually distinguish them.
- **The distractor pool degrades gracefully**: same group first, then the track, then every track, and the question is only emitted when four distinct options exist. A thin entry produces fewer questions rather than a broken one.
- **Shuffling is seeded** (`${topic.slug}:def`), so the same content produces the same quiz on every machine and every rebuild. That is what allows the content hash to mean something.
- **`sectionKey`** points the explanation back at the section of the entry that covers it, so a wrong answer links to the paragraph rather than the page.
- **Authored questions come first** where an entry has them, because a hand-written applied question is sharper than a generated one.

### 3. The content hash (`prisma/wiki/index.ts`, `scripts/ensure-content.ts`)

```ts
export function contentVersion(): string {
  const digest = createHash("sha256").update(JSON.stringify(buildWiki())).digest("hex");
  return digest.slice(0, 16);
}
```

```ts
if (!process.env.DATABASE_URL) {
  console.log("[content] no DATABASE_URL; skipping migrations and seeding.");
  return;
}
execFileSync("npx", ["prisma", "migrate", "deploy"], { stdio: "inherit" });
const version = contentVersion();
const row = await prisma.contentVersion.findUnique({ where: { id: "wiki" } });
if (row?.version === version) { console.log(`[content] up to date (${version}).`); return; }
const result = await seedWiki();
```

This is the piece that makes "content is code" real. A deploy with no content change does no database work; a deploy with a content change migrates and seeds itself; a local build with no database exits cleanly instead of failing. The `try` around the version read handles the first deploy, when the `ContentVersion` table does not exist yet.

### 4. Submitting a quiz (`src/server/services/wiki.ts`)

Scoring, review and XP all happen on the server. The page only ever receives prompts and options:

```ts
for (const question of quiz.questions) {
  totalPoints += question.points;
  const given = String(input.answers[question.id] ?? "").trim();
  const isCorrect = given !== "" && given === String(question.correctAnswer).trim();
  if (isCorrect) correctPoints += question.points;
  review.push({ id: question.id, correct: isCorrect, explanation: question.explanation,
                sectionKey: question.sectionKey, prompt: question.prompt, answer: String(question.correctAnswer) });
}
const score = totalPoints > 0 ? Math.round((correctPoints / totalPoints) * 100) : 0;
const passed = score >= quiz.passingScore;
```

The review payload is built for the attempt record, not for the client's convenience: it is stored with the attempt, so "why was I wrong" survives a page reload. An empty answer counts as wrong rather than as unanswered, which is what a student would expect from a pass mark.

Feedback is written as a sentence a person would say, because a percentage alone does not tell you what to do next:

```ts
const feedback = passed
  ? score === 100 ? "Every answer right. That is the entry learned."
                  : `Passed with ${score}%. Read the ones you missed below, then move on.`
  : `You scored ${score}%. Pass is ${quiz.passingScore}%. Each wrong answer links back to the section that covers it.`;
```

### 5. Search across entries and notes (`src/server/services/wiki.ts`)

One query per table, both using the generated `tsvector` and a GIN index, with the total returned by a window function:

```sql
SELECT t."slug", t."title", t."summary", t."groupTitle" AS group_title, t."depth",
       tr."slug" AS track_slug, tr."title" AS track_title,
       ts_rank_cd(t."searchVector", websearch_to_tsquery('english', ${clean})) AS rank,
       count(*) OVER () AS total
FROM "WikiTopic" t
JOIN "WikiTrack" tr ON tr."id" = t."trackId"
WHERE t."isPublished" = true
  AND t."searchVector" @@ websearch_to_tsquery('english', ${clean})
ORDER BY rank DESC, t."position" ASC
LIMIT ${limit} OFFSET ${offset}
```

The notes query is the interesting one: it joins the note to its topic and track, and falls back to the note's own `trackId` when the note is track-level rather than topic-level:

```sql
LEFT JOIN "WikiTopic" t ON t."id" = n."topicId"
LEFT JOIN "WikiTrack" tr ON tr."id" = COALESCE(n."trackId", t."trackId")
WHERE n."userId" = ${userId} AND n."searchVector" @@ websearch_to_tsquery('english', ${clean})
ORDER BY n."updatedAt" DESC
```

`websearch_to_tsquery` rather than string concatenation is the security-relevant choice: the user's text is a parameter, not SQL. The query is also bounded (`limit` capped at 50), so a search cannot ask for the whole table.

### 6. Surviving a missing database (`src/lib/env.ts`, `src/lib/prisma.ts`)

```ts
// Optional on purpose: Pathforge boots without a database and degrades to an
// explicit "database unavailable" state instead of failing. Anything that
// actually needs Postgres validates this on first use (see src/lib/prisma.ts).
DATABASE_URL: z.string().trim().min(1).optional(),
```

```ts
export class DatabaseUnavailableError extends Error {
  readonly reason: "not_configured" | "unreachable";
  ...
}
/**
 * The Prisma client is created on first real use, never at import time, so a
 * build or a boot without DATABASE_URL neither connects nor fails.
 */
```

The `env` object is parsed once and cached, and the Prisma client is created lazily on a `globalThis` singleton so hot reload does not open a new pool per edit. The result is a build step that works on a laptop with nothing installed, and a production failure that reads "database unavailable" rather than a stack trace.

### 7. Sessions and request handling

Cookies carry a random token (`pathforge_session`); the database stores only its SHA-256 hash, so a database leak does not hand out live sessions. State-changing requests are origin-checked, bodies are parsed with Zod at the boundary, and the rate limiter is a fixed-window counter in process memory with a sweep every minute. That last choice is correct for a single instance and wrong for a fleet, which is stated in Known limits rather than discovered later.

### 8. Content verification (`scripts/verify-wiki.ts`)

The roadmap node lists are committed under `prisma/wiki/sources/*.json` (fetched 2026-12-17). `npm run wiki:verify` prints coverage per track and fails if any label is neither covered by an entry nor listed as skipped with a reason. That is how "221 entries cover 890 roadmap nodes" stays a checkable claim rather than a memory of one afternoon.

---

## Skills this repo demonstrates

**Languages**
- TypeScript in strict mode across the app, the content files and the scripts
- SQL: versioned migrations, generated `tsvector` columns, GIN indexes, window functions, raw parameterised queries through Prisma
- CSS through Tailwind utilities plus a small token system in `globals.css`

**Frameworks and libraries**
- Next.js 15 App Router: server components, route handlers, nested dynamic routes (`/wiki/[trackSlug]/[topicSlug]`), route groups (`(app)`)
- React 19, Radix UI primitives, Tailwind CSS, lucide icons, sonner
- Prisma 6 with PostgreSQL 17: 38 models, JSONB payloads, migrations, idempotent seeds
- Zod for environment and request validation, bcryptjs for password hashing
- Vitest against a real PostgreSQL database, plus pure content tests
- `tsx` for scripts that run during the build

**APIs, data and services**
- REST route handlers under `/api/game/*`, `/api/wiki/*`, `/api/auth/*` and `/api/health`
- PostgreSQL full-text search with `websearch_to_tsquery` and `ts_rank_cd`
- Cookie sessions with hashed tokens, origin checks, in-memory rate limiting
- Vercel deployment with migrations and content seeding in the build step
- Optional AI provider integration behind a provider switch (Ollama, OpenAI, Gemini)

**Concepts a reader can take away**
- Idempotency as a product rule: a unique `eventId` on the XP ledger makes double-award impossible by construction
- Server-authoritative scoring, so a quiz answer or an XP amount never trusts the client
- Content-as-code with a content hash, so a deploy seeds exactly once and only when content changed
- Generating quizzes from the content they test, with real neighbouring sentences as distractors
- Degrading gracefully: an app that builds and serves without a database, and says why
- Seeding, migrating and verifying content inside the build pipeline

---

## Running it locally

```bash
npm install
cp .env.example .env          # point DATABASE_URL at a PostgreSQL 14+ server
npm run db:setup              # migrations + seed (world and wiki)
npm run dev                   # http://localhost:3000
```

With no `DATABASE_URL` the app still builds and serves the marketing page and auth screens; data-backed pages show an explicit "no database configured" state instead of crashing.

| Command | Purpose |
| :--- | :--- |
| `npm run dev` / `build` / `start` | Development, production build, production server |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:seed` | Seed world and wiki content (idempotent) |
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

- Vercel builds from `master`: `prisma generate && tsx scripts/ensure-content.ts && next build`.
- `ensure-content.ts` runs `prisma migrate deploy`, then seeds only when `contentVersion()` differs from the version stored in `ContentVersion`.
- With no `DATABASE_URL` at build time the step logs and exits, so a local build never needs a database.
- Environment variables live in the host, never in the repo: `DATABASE_URL`, `APP_URL`, `SESSION_TTL_DAYS`, and the optional AI provider settings.

---

## Decisions worth knowing

- **Demonstrated, not clicked.** Every XP award is a ledger row with a unique `eventId`, tied to the event that earned it.
- **Quizzes are generated, not hand-written per question.** Four question types built from the entry's own content, with wrong answers drawn from neighbouring topics.
- **Quiz answers never reach the client.** The page receives prompts and options; scoring, explanations and XP happen on the server.
- **Notes are first-class.** Markdown, per topic, searchable through the same full-text index as the entries.
- **Search is one query over two tables** with a GIN index, so a symbol or code fragment still finds something.
- **Content is code.** Typed data, reviewed in a diff, seeded idempotently, checked against the roadmap it came from.
- **The app never depends on a database to build.** Lazy environment validation is what makes the build step safe anywhere.

---

## Known limits

- **The wiki is a starting point, not a substitute for official documentation.** It is written for a technical reader who is new to each topic, with sources on every entry.
- **Quiz grading is exact-match multiple choice.** There are no free-text answers, so a quiz cannot check whether you can *write* the code, only whether you recognise the right idea.
- **Full-text search is English-only** and does not search inside code blocks in notes.
- **Rate limiting is in memory**, correct for a single instance and not for a fleet.
- **The roadmap.sh node lists are a snapshot** fetched 2026-12-17. Re-fetch and re-run `npm run wiki:verify` when the source roadmaps change.
- **The world and the wiki keep separate progress.** A wiki quiz does not move a skill node in the world; they share the reward engine but not the progression state.
- **The content is broad rather than exhaustive.** 221 entries across seven tracks is a usable reference, not a curriculum for any one track.

---

## Frequently asked questions

### Why a game at all? Why not just a wiki?

Because a wiki tells you what you have read, not what you can do. The game layer exists to make the difference visible: a node moves only when an assessment or a milestone says you can do the thing. If the game layer were removed, the wiki would still work, which is the test I used for whether the gamification was decoration.

### How does the app stop someone from farming XP?

Three mechanisms. Every award needs a validated learning event resolved on the server, so a client cannot ask for points. Every award carries a unique `eventId`, so replaying the request returns the original row. And an ineligible event writes an `amount: 0` row, so the attempt is recorded but the ledger does not move. The full policy is in `docs/REWARDS.md`.

### Why is the XP ledger a table instead of a counter on the profile?

Because a counter can be wrong and cannot be audited. The ledger is the source of truth: the profile's `totalXP` is derived, and any discrepancy can be traced to the specific events that produced it. It also makes "why did I get 30 points for that" an answerable question.

### Why generate quiz questions instead of writing them?

837 hand-written questions would drift out of sync with 221 entries the first time an entry was edited. Generating them from the entry means an edit updates its questions, and it means the distractors come from real neighbouring content instead of imagination. A few entries add hand-written applied questions on top, because some ideas deserve a sharper question than a generator can produce.

### How do you keep generated questions from being nonsense?

By only generating a question when the material for it exists. The definition and identify questions need four distinct options, so a thin entry emits fewer questions rather than a broken one. The mistake and idea questions only fire when the entry has at least one mistake or idea. And the explanation is always the entry's own `why` text, so a wrong answer points at real material.

### Why does the shuffle use a seed?

So the same content produces the same quiz everywhere. Without a seed, the content hash would change on every build even when nothing changed, which would trigger a reseed on every deploy. Determinism here is not about fairness; it is about making the hash meaningful.

### What happens if I change a wiki entry?

`contentVersion()` changes, so the next deploy migrates and reseeds, and the entry's questions are rebuilt from the new text. Locally, `npm run content:sync` does the same thing in one step. Nothing has to be edited in two places.

### Why does the app build without a database?

Because a build step that requires a production database is a build step that fails on a laptop, in CI, and on a new contributor's first day. `DATABASE_URL` is optional in the schema, the Prisma client is created lazily, and anything that needs data throws `DatabaseUnavailableError`, which handlers turn into a 503 and pages into an explicit state.

### How is the search built?

PostgreSQL full text, not an external service. Each `WikiTopic` and `WikiNote` has a generated `tsvector` column with a GIN index, and queries use `websearch_to_tsquery` so quotes and exclusions work and the input is a parameter rather than SQL. Ranking is `ts_rank_cd`. The total count comes from `count(*) OVER ()`, so one query returns a page and its total.

### Why are notes searchable but stored separately from the rendered view?

Because the note body is Markdown the user wrote, and the rendered view is derived. Storing both would let them disagree. The search index is built on the stored text, and rendering happens at read time.

### Why does the wiki use roadmap.sh trees?

Because the topic trees are the part that is genuinely hard to get right, and roadmap.sh publishes well-regarded ones with a licence that allows reuse with credit. The explanations and quizzes are original. Committing the fetched node lists means coverage can be re-checked offline, and `wiki:verify` fails loudly if an entry disappears.

### What is the difference between an assessment and a quiz?

An assessment belongs to the world: it gates a skill node and its XP moves progression. A wiki quiz belongs to an entry: it checks comprehension of one page and awards a small amount of XP. They share the reward engine but not the progression state, which is a deliberate separation and also a limitation listed above.

### How are levels calculated?

`xpForLevel(n) = floor(60 × (n − 1)^1.4)`, so level 2 needs 60 XP, and the gap grows as you climb. It is a curve, not a threshold table, which means adding content does not require rebalancing a list of numbers.

### Why is rate limiting in memory?

Because the app is deployed as a single instance, and an in-memory fixed window is honest about its scope. It is wrong the moment there are two instances, and the code says so in a comment rather than pretending otherwise. Redis is the documented replacement.

### How do you know the content is complete?

`npm run wiki:verify` compares the committed roadmap node lists with the entries and prints coverage per track. A label that is neither covered nor explicitly skipped with a reason fails the command. That is the check that turns "221 entries" into a claim about coverage rather than a count.

### What would you build next?

Free-text assessment for the topics where recognition is not enough, a shared progress model so a wiki quiz can move its skill node, and a second review algorithm alongside the current spaced queue so retention can be compared rather than asserted.

---

## Where things live

```text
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

## Docs

- `docs/REWARDS.md` — reward rules, XP economy, progression, anti-exploitation, tests.
- `docs/WIKI.md` — how the wiki content is authored, generated, seeded, checked and searched.

Game ranks (Initiate … Grandmaster) are Pathforge progression labels, not professional certification.
