# Pathforge — Reward Rules, XP Economy & Progression Logic

This document covers the reward rules, the XP economy, progression logic, the
database migrations, what is implemented, how to run the tests, and the known
limitations. It is the reference for the gamification layer.

**Core principle: reward demonstrated learning, not merely activity.** Every
award is generated server-side from a validated educational event. The client
never submits an XP amount, a level, or a mastery tier.

---

## 1. Reward rules

| Event | XP | Awarded when |
|---|---|---|
| `lesson_complete` | lesson `xpReward` (default 10) | A `LessonCompletion` row exists for the learner |
| `assessment_pass` | assessment `xpReward` (default 15) | A passing `AssessmentAttempt` exists, once per assessment |
| `boss_pass` | 50 | The assessment is a boss and the attempt passed |
| `challenge_pass` | challenge `xpReward` (default 20) | A `ChallengeAttempt` with result `PASS`, once per challenge |
| `milestone_complete` | milestone `xpReward` (default 30) | The milestone completion is approved |
| `quest_complete` | quest `rewardXp` (default 10) | The `UserQuest` reached `COMPLETED`, once per instance |
| `review_session` | 10 | A review session is recorded, once per node per key |
| `achievement_unlocked` | achievement `rewardXp` | Criteria met, once per achievement |
| `roadmap_complete` | roadmap `xpMilestoneReward` (default 200) | Every published node in the roadmap is demonstrated |

Values are read server-side from `XP_POLICY` (`src/server/services/reward.ts`)
and from the content record, which takes precedence for content-backed events.
Administrators change the policy in one place.

### Anti-exploitation rules

- **Idempotency.** Every `XPTransaction` carries a unique `eventId`. Replaying a
  request returns the original award instead of creating a second one.
- **Server-resolved amounts.** A client-supplied `amount` is ignored; the amount
  comes from policy or the content record.
- **Eligibility is re-checked** against the domain row (completion, attempt,
  approved milestone) before an award.
- **Once per item.** Assessments, challenges, quests, achievements, and roadmaps
  award at most once each, enforced by the ledger plus unique constraints.
- **Zero-amount ledger rows.** Ineligible attempts are recorded with amount 0 so
  they are auditable and cannot be retried for a different outcome.
- **No penalties.** A failed attempt writes feedback and no XP. Nothing is
  subtracted, and progress is never reset.
- **Time is not rewarded.** Only outcomes are. Opening a page awards nothing.

---

## 2. XP economy and levels

- Level 1 starts at 0 XP.
- Cumulative XP to reach level `L`: `floor(60 * (L-1)^1.4)`.
- `levelForXP(totalXP)` returns the highest reachable level; the profile's level
  is recomputed on every award, so it can never drift.

Ranks are Pathforge progression labels, not professional certification:

| Level | Rank |
|---|---|
| 1 | Initiate |
| 5 | Explorer |
| 10 | Apprentice |
| 20 | Practitioner |
| 35 | Specialist |
| 50 | Expert |
| 75 | Master |
| 100 | Grandmaster |

The curve is deliberately gradual: a single lesson cannot level a learner up,
and the early levels are the only ones that move quickly.

---

## 3. Progression logic

### The loop

`src/server/services/learning.ts` is the single path for every activity:

1. Validate the event and write the domain row (completion, attempt, submission).
2. Record mastery evidence for the skill node.
3. Recompute the node's tier, status, and review window.
4. Advance matching quest objectives; complete and pay out finished quests.
5. Award XP exactly once.
6. Evaluate achievements and unlock any whose criteria are now met.
7. Recompute roadmap progress and award the roadmap milestone when complete.
8. Return one reward summary: XP, level, streak, mastery change, quest progress,
   achievements, feedback, gaps, and the next best action.

Each stage is idempotent on its own key, so a retried request cannot double
award XP, double-count a quest objective, or unlock an achievement twice.

### Mastery tiers

1. **Discovered** — the lesson was studied.
2. **Understood** — the comprehension check passed.
3. **Practiced** — a practice exercise or dungeon was completed.
4. **Demonstrated** — a demanding assessment, boss encounter, or approved project
   milestone passed.
5. **Mastered** — demonstrated, then retained through a spaced review at least
   two days later.

The effective tier is always the highest tier with a passing
`UserMasteryEvidence` row. A review session only promotes to Mastered when a
demonstration exists and is at least `MASTERY_RETENTION_DAYS` (2) old;
otherwise it records practice. Nothing is granted by a checkbox.

### Spaced review

- Demonstration opens a review window: 30 days for Demonstrated, 21 for Mastered.
- A node past its window becomes `review_due`: a visible, non-alarming indicator.
- A successful review refreshes the window and counts toward Mastered.
- Review-due never removes XP and never blocks the rest of the world.

### World states

Node: `unknown` (prerequisites unmet), `available`, `discovered`, `in_progress`,
`practiced`, `demonstrated`, `mastered`, `review_due`.
Territory and region: `unexplored`, `available`, `in_progress`, `completed`
(every node demonstrated), `mastered`, `review_due`.

Prerequisites are inspectable: a locked node lists what it needs and the tier
required, and remains visible. Nothing essential is hidden behind purchases,
streaks, or grinding.

### Quests

- **Daily** and **weekly** instances are activated once per period per learner
  (unique `userId + questId + periodKey`), and expire at the end of the window.
- **Roadmap** quests activate when a learner enters a territory.
- Objectives match validated events; an empty target means "any concept".
- Progress advances only from events that passed validation, and a completed
  quest pays out exactly once.

### Achievements

Criteria are stored on `AchievementDefinition.unlockCriteria` and evaluated
against recorded evidence, never against client input. Supported kinds:
`lesson_completed`, `nodes_discovered`, `nodes_demonstrated`,
`roadmap_section_completed`, `assessment_passed`, `review_completed`,
`milestone_completed`, `project_submitted`, `tier_reached`, `streak_days`,
`boss_passed`, `challenge_completed`, `level_reached`, `domain_mastered`.
Unlock is at most once per learner, and the gallery shows progress toward each.

### Streaks

A streak counts qualifying learning days (lesson, assessment, challenge,
milestone, review) in the learner's timezone. Repeated activity the same day
does not double-count. Ending a streak never removes XP, and learners can hide
the streak display.

---

## 4. Database migrations

`prisma/migrations/20261217000100_universe_progression/` adds, without changing
any existing column:

- `TopicGroup` (locations: themed groups of skill nodes inside a territory) and
  `SkillNode.groupId`.
- `LearningDomain.theme`, `.icon`, `.unlockLevel` (region presentation and
  unlock level).
- `Assessment.rubric`, `.hints` (criteria shown before a boss encounter).
- `Challenge.tasks`, `.hints` (dungeon task sequence).
- `UserQuest.periodKey` plus unique `(userId, questId, periodKey)` (one instance
  per period).
- `UserSkillProgress.reviewDueAt`, `.lastEvidenceAt` (spaced review).

Apply with `npm run db:migrate`. The migration is additive and safe on an
existing database; no data is dropped or rewritten.

---

## 5. Implemented in this release

- Learner profile, level, rank, XP progress, XP ledger with idempotency.
- Server-side reward engine for lessons, assessments, bosses, dungeons,
  milestones, quests, reviews, achievements, and roadmap completion.
- Mastery evidence pipeline with the five-tier ladder and spaced review.
- Quest engine: rotating daily/weekly instances, roadmap quests, objective
  matching, dismissal, personalized recommendation.
- Achievement engine with machine-checkable criteria, progress, and one-time
  unlock.
- World projection: regions, territories, locations, nodes, prerequisite
  unlocking, and per-node states.
- Reward summary returned by every activity endpoint (XP, level-up, mastery
  change, quest progress, achievements, feedback, gaps, next action).
- Universe-look UI: atlas map, hub dashboard, territory skill tree, topic page
  with mastery ladder and evidence, review queue, achievement gallery.
- Automated tests for the whole loop (see below).

---

## 6. Test commands

```bash
npm run db:start      # start the local embedded PostgreSQL
npm run db:setup      # migrations + seed content
npm test              # vitest: applies migrations to TEST_DATABASE_URL, runs all tests
npm run typecheck     # tsc --noEmit
npm run build         # production build
npm run dev           # http://localhost:3000
```

The suite covers: XP awarded exactly once and replay behaviour, ineligible events
awarding zero, level and rank computation, lesson evidence, quest progress and
single payout, achievement unlock idempotency, comprehension-check promotion,
failed attempts producing feedback with no XP, dungeon promotion, prerequisite
gating in the world, mastery requiring demonstration plus spaced review, and
streak recording.

---

## 7. Known limitations

1. **Sparks currency is not implemented.** Cosmetics unlock by criteria at zero
   cost. No real-money purchase, loot boxes, or paid advantage exists.
2. **Challenge review is self-reported.** A dungeon submission is marked `PASS`
   on submit; instructor or rubric review is deferred. The task sequence and
   hints are content, not an automated grader.
3. **Boss "health" is progress, not skill.** The bar shows answered questions.
   The pass threshold is the real gate.
4. **Seasonal events** are modelled (`SeasonalEvent`) but have no UI or activity
   wiring yet.
5. **No social features.** No leaderboards, study groups, or public profiles.
6. **Personalized quests** are rule-based (due reviews, in-progress nodes), not
   generative. The AI companion never grants mastery.
7. **Review sessions** are recorded from the learner's own recall action, with
   the node's comprehension check offered as verification. A stronger
   verification would require a dedicated recall assessment per node.
8. **Seed content depth** varies: six nodes ship with full lessons and real
   three-question checks, the rest carry short lessons and a single placeholder
   question. Content depth is a content task, not an engine one.
9. **Rate limiting is in-memory** (single node). Production should use Redis.
10. **`scripts/db.mjs` targets the embedded PostgreSQL binaries** and needs the
    platform-specific package for the host OS.
