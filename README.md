# Pathforge

A gamified learning RPG: regions of knowledge, territories you can walk, and
skill nodes that only brighten when you demonstrate them.

The rule the whole product answers to: **reward demonstrated learning, not
merely activity.** XP, levels, quests, achievements, and boss encounters exist to
make the learning stick, and every reward is generated server-side from a
validated educational event.

## Quickstart

```bash
npm install
cp .env.example .env          # then point DATABASE_URL at a PostgreSQL instance
npm run db:start              # local embedded PostgreSQL (development)
npm run db:setup              # migrations + seed content
npm run dev                   # http://localhost:3000
```

Optional demo data (a learner with real evidence behind every state):

```bash
npx tsx scripts/demo-progress.ts   # demo@pathforge.app / pathforge123
```

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build and server |
| `npm test` | Full test suite (needs `TEST_DATABASE_URL`) |
| `npm run typecheck` | TypeScript, no emit |
| `npm run db:migrate` / `npm run db:seed` | Migrations / seed content |

## Where things live

- `src/server/services/learning.ts` — the learning-to-reward loop.
- `src/server/services/reward.ts` — XP policy, levels, idempotent ledger.
- `src/server/services/mastery.ts` — evidence, tiers, spaced review.
- `src/server/services/quest.ts` — quest instances and objective progress.
- `src/server/services/achievements.ts` — criteria evaluation and unlock.
- `src/server/services/world.ts` — regions, territories, locations, node states.
- `src/app/(app)/` — the product surface (hub, world, territory, topic, quests,
  review, achievements, profile).
- `docs/REWARDS.md` — reward rules, XP economy, progression logic, migrations,
  implemented features, tests, limitations.

## Notes

- Game ranks (Initiate … Grandmaster) are Pathforge progression labels, not
  professional certification.
- Nothing educational is locked behind a purchase, a streak, or grinding.
- The world is the product surface, but every topic is also reachable from the
  plain roadmap list and search.
