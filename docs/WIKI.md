# The wiki: content, generation, seeding, search

The wiki is a personal encyclopaedia of technical subjects built into Pathforge.
This document covers how it is put together, how to change it, and what keeps it
honest.

## Shape

- **Track** — one subject (`frontend`, `backend`, `python`, `ai-engineer`,
  `data-analyst`, `devops`, `product-manager`). Has a title, a one-line tagline,
  a description, a role, a theme colour, an order and the roadmap.sh URL it came
  from.
- **Topic** — one wiki entry. Belongs to a track and a section (`groupTitle`).
  Carries the prose, the diagram, the sources, the roadmap.sh labels it answers
  for (`covers`), and a reading estimate.
- **Quiz** — one per topic. Four or more questions, a passing score and an XP
  reward. Questions store the correct answer and an explanation; the client
  never receives either before submitting.
- **Quiz attempt** — a score, the answers, and the XP that was awarded.
- **Note** — a learner's own Markdown note, against a topic or a track. Private
  to that learner, full-text searchable.

## Authoring

Content lives in `prisma/wiki/<track>.ts` as typed data:

```ts
{
  slug: "http",
  title: "HTTP",
  group: "Foundations",
  depth: "core",
  covers: ["What is HTTP?"],
  summary: "One plain sentence: what it is and why you would learn it.",
  why: "Why it matters, in two or three short sentences.",
  ideas: ["Key idea, one per line.", "Three to five of them."],
  example: "A worked example in words.",
  code: "...",           // optional, only where code is clearer than prose
  mistakes: ["A thing people actually do wrong."],
  sources: [["MDN: Overview of HTTP", "https://..."]],
  diagram: d.flow("What happens when you open a page", ["Step one", "Step two"]),
  quiz: [{ type: "applied", prompt: "...", options: [...], answer: "...", explanation: "..." }],
}
```

Rules the content follows:

- **Plain English, short sentences, one idea per line.** An example before the
  theory where an example helps.
- **Nothing copied.** roadmap.sh supplies the topic tree; every sentence is
  written for Pathforge.
- **Depth varies honestly.** `core` entries get a worked example and a diagram;
  `brief` entries are one screen and say so.
- **Four diagram shapes**, generated from the data so no art is hand-drawn:
  `flow` (a path or pipeline), `layers` (a stack), `compare` (a tradeoff) and
  `branch` (one idea and its parts). They render as HTML and CSS, so text stays
  selectable, wraps on a phone and is read correctly by a screen reader.

## Coverage

`covers` lists the roadmap.sh node labels an entry answers for. A single entry
can cover several labels (for example one "web security" entry covers CORS, CSP,
HTTPS and the OWASP risks), and a label can be listed in `skipped` with a reason
when it is a prompt rather than a topic.

`npm run wiki:verify` compares the union of `covers` and `skipped` against the
node list in `prisma/wiki/sources/<track>.json` and fails on anything missing,
anything invented, or a duplicate slug. It runs in CI and takes a second.

## Quiz generation

`prisma/wiki/index.ts` builds the quiz for each entry from the entry itself:

| Type | Question | Wrong answers |
|---|---|---|
| `definition` | Which line best describes this topic? | Neighbouring entries' one-liners |
| `identify` | Which topic does this line describe? | Neighbouring entries' titles |
| `mistake` | Which of these is a common mistake with it? | Other entries' mistakes |
| `idea` | Which of these is one of its key ideas? | Key ideas from other sections |

Distractors are chosen deterministically from the same track (same section where
possible), so the quiz is reproducible and an edit to one entry updates its
questions. Authored questions in `quiz: [...]` are added first, because they are
the sharpest.

Each question carries a `sectionKey` (`what-it-is`, `key-ideas`,
`common-mistakes`, …), which is how a wrong answer links back to the paragraph
that covers it.

## Seeding and deploy

- `prisma/wiki/seed.ts` upserts tracks and topics by slug, replaces a topic's
  questions wholesale (so no stale question survives), unpublishes topics that
  were removed, and records `contentVersion()` in `ContentVersion`.
- `scripts/ensure-content.ts` runs during the build: `prisma migrate deploy`,
  then the seed only when the stored version differs. Same content, no work.
- `npm run db:seed` runs the whole seed (world and wiki) and is safe to repeat.

## Search

Two tables, one query shape:

- `WikiTopic.searchVector` is a generated `tsvector` over title, summary and
  `searchText` (which concatenates ideas, example, mistakes and covered labels).
- `WikiNote.searchVector` is a generated `tsvector` over the note's title and
  body, filtered by `userId`.

Both have a GIN index from the migration. Queries use
`websearch_to_tsquery('english', $1)` so a phrase or an `OR` works, ranked by
`ts_rank_cd`. If a query has no searchable lexemes (a bare symbol, a fragment),
the search falls back to a substring match rather than returning nothing.

## Progress and rewards

A quiz pass awards XP through the same ledger as assessments: event type
`wiki_quiz_pass`, event id `wiki-quiz:<quizId>:<userId>`, amount from the quiz
row, awarded once per quiz per learner. A pass also counts as a qualifying
activity for the streak. Notes award nothing, because writing is not evidence of
learning.
