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

The app boots without a database: with no `DATABASE_URL` it still builds and
serves the marketing page and auth screens, and every data-backed page shows an
explicit "no database configured" state instead of crashing. Connect PostgreSQL
to see regions, roadmaps, quests and progress.

## Running PostgreSQL locally

`DATABASE_URL` is the only database setting the app reads. It takes a standard
PostgreSQL connection string with the Prisma `schema` parameter:

```bash
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/pathforge?schema=public"
```

For a local instance, copy `.env.example` to `.env` (the defaults there match the
embedded database) and run:

```bash
npm run db:start     # start the local embedded PostgreSQL on PG_PORT (5432)
npm run db:setup     # create the schema (prisma migrate deploy) and seed content
npm run db:status    # is it running?
npm run db:stop      # stop it
```

Any PostgreSQL 14+ server works the same way; point `DATABASE_URL` at it and run
`npm run db:migrate` once, then `npm run db:seed` for the starter content. To
check the connection, `GET /api/health` answers `200 {"status":"ok"}` when the
database is reachable and `503` with the reason when it is not.

Environment validation is lazy: nothing is read or validated when a module is
imported, and the Prisma client connects on first query. That is why
`npm run build` succeeds on a machine with no environment configured at all.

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
| `GET /api/health` | Liveness plus the database state (`ok`, `not_configured`, `unreachable`) |

## Where things live

- `src/server/services/learning.ts` — the learning-to-reward loop.
- `src/server/services/reward.ts` — XP policy, levels, idempotent ledger.
- `src/server/services/mastery.ts` — evidence, tiers, spaced review.
- `src/server/services/quest.ts` — quest instances and objective progress.
- `src/server/services/achievements.ts` — criteria evaluation and unlock.
- `src/server/services/world.ts` — regions, territories, locations, node states.
- `src/lib/env.ts` — lazily validated environment (nothing checked at import time).
- `src/lib/prisma.ts` — lazy Prisma client, database status, and the typed
  "database unavailable" error the API turns into a 503.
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
