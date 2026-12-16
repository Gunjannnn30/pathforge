/**
 * Mastery evidence and skill-node progress.
 *
 * Mastery is never granted by clicking a checkbox. It is computed from
 * assessment evidence, practical work, and successful recall over time, using
 * the five-tier ladder:
 *   Discovered → Understood → Practiced → Demonstrated → Mastered
 *
 * Every tier change is backed by an auditable `UserMasteryEvidence` row. The
 * effective tier is always derived from evidence, never written by a client.
 */

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type MasteryTier =
  | "DISCOVERED"
  | "UNDERSTOOD"
  | "PRACTICED"
  | "DEMONSTRATED"
  | "MASTERED";

export type EvidenceType =
  | "LESSON_COMPLETION"
  | "COMPREHENSION_CHECK"
  | "TOPIC_ASSESSMENT"
  | "PRACTICE_EXERCISE"
  | "REVIEW_SESSION"
  | "PROJECT_MILESTONE"
  | "BOSS_ASSESSMENT"
  | "CHALLENGE_COMPLETION";

export const MASTERY_TIER_ORDER: Record<MasteryTier, number> = {
  DISCOVERED: 1,
  UNDERSTOOD: 2,
  PRACTICED: 3,
  DEMONSTRATED: 4,
  MASTERED: 5,
};

export const MASTERY_TIERS: MasteryTier[] = [
  "DISCOVERED",
  "UNDERSTOOD",
  "PRACTICED",
  "DEMONSTRATED",
  "MASTERED",
];

/** Human copy for each tier: what the learner did, and what is still needed. */
export const MASTERY_LADDER: Array<{
  tier: MasteryTier;
  label: string;
  requires: string;
}> = [
  {
    tier: "DISCOVERED",
    label: "Discovered",
    requires: "Open the topic and study its lesson.",
  },
  {
    tier: "UNDERSTOOD",
    label: "Understood",
    requires: "Pass the topic's comprehension check.",
  },
  {
    tier: "PRACTICED",
    label: "Practiced",
    requires: "Complete a practice exercise or dungeon for this topic.",
  },
  {
    tier: "DEMONSTRATED",
    label: "Demonstrated",
    requires:
      "Pass a demanding assessment, boss encounter, or approved project milestone.",
  },
  {
    tier: "MASTERED",
    label: "Mastered",
    requires:
      "Demonstrate the topic, then pass a spaced review at least two days later.",
  },
];

/**
 * Evidence tiers. `REVIEW_SESSION` is resolved at record time (see
 * `tierForEvidence`) because retention only counts after demonstration.
 */
const BASE_TIER_FOR_EVIDENCE: Record<EvidenceType, MasteryTier> = {
  LESSON_COMPLETION: "DISCOVERED",
  COMPREHENSION_CHECK: "UNDERSTOOD",
  PRACTICE_EXERCISE: "PRACTICED",
  CHALLENGE_COMPLETION: "PRACTICED",
  TOPIC_ASSESSMENT: "UNDERSTOOD",
  PROJECT_MILESTONE: "DEMONSTRATED",
  BOSS_ASSESSMENT: "DEMONSTRATED",
  REVIEW_SESSION: "PRACTICED",
};

/** Days of retention required before a review can promote a node to Mastered. */
export const MASTERY_RETENTION_DAYS = 2;

/** Days after demonstration before a node is due for a spaced review. */
export const REVIEW_INTERVAL_DAYS: Record<MasteryTier, number> = {
  DISCOVERED: 14,
  UNDERSTOOD: 14,
  PRACTICED: 14,
  DEMONSTRATED: 30,
  MASTERED: 21,
};

export interface RecordEvidenceInput {
  userId: string;
  conceptId: string; // skill node id
  evidenceType: EvidenceType;
  evidenceReference?: string | null; // assessment/challenge/milestone/lesson id
  result: "PASS" | "FAIL" | "PARTIAL";
  tier?: MasteryTier; // resolved by the caller when it needs a custom tier
  at?: Date;
}

type Db = Prisma.TransactionClient | typeof prisma;

/**
 * Resolve the tier a piece of evidence can support. A review session only
 * promotes to Mastered when the learner has already demonstrated the topic at
 * least `MASTERY_RETENTION_DAYS` ago; otherwise it is practice.
 */
export async function tierForEvidence(
  input: RecordEvidenceInput,
  db: Db = prisma,
): Promise<MasteryTier> {
  if (input.tier) return input.tier;

  if (input.evidenceType !== "REVIEW_SESSION") {
    return BASE_TIER_FOR_EVIDENCE[input.evidenceType];
  }

  const lastDemonstration = await db.userMasteryEvidence.findFirst({
    where: {
      userId: input.userId,
      conceptId: input.conceptId,
      result: "PASS",
      tier: { in: ["DEMONSTRATED", "MASTERED"] },
    },
    orderBy: { recordedAt: "desc" },
    select: { recordedAt: true },
  });

  if (!lastDemonstration) return "PRACTICED";

  const ageMs = (input.at ?? new Date()).getTime() - lastDemonstration.recordedAt.getTime();
  const ageDays = ageMs / 86_400_000;
  return ageDays >= MASTERY_RETENTION_DAYS ? "MASTERED" : "PRACTICED";
}

/** Record a piece of mastery evidence. */
export async function recordEvidence(input: RecordEvidenceInput, db: Db = prisma) {
  const tier = await tierForEvidence(input, db);
  return db.userMasteryEvidence.create({
    data: {
      userId: input.userId,
      conceptId: input.conceptId,
      evidenceType: input.evidenceType,
      evidenceReference: input.evidenceReference ?? null,
      result: input.result,
      tier,
      ...(input.at ? { recordedAt: input.at } : {}),
    },
  });
}

/**
 * Effective mastery tier for a (user, skillNode): the highest tier reached by
 * any passing evidence.
 */
export async function computeEffectiveTier(
  userId: string,
  conceptId: string,
  db: Db = prisma,
): Promise<MasteryTier> {
  const evidence = await db.userMasteryEvidence.findMany({
    where: { userId, conceptId, result: "PASS" },
    select: { tier: true },
  });

  let best: MasteryTier = "DISCOVERED";
  for (const e of evidence) {
    if (MASTERY_TIER_ORDER[e.tier] > MASTERY_TIER_ORDER[best]) {
      best = e.tier;
    }
  }
  return best;
}

export interface SkillMasteryState {
  skillNodeId: string;
  storedStatus: string;
  storedTier: MasteryTier;
  effectiveTier: MasteryTier;
  reviewDueAt: Date | null;
  lastEvidenceAt: Date | null;
  evidence: import("@prisma/client").UserMasteryEvidence[];
}

export async function getSkillMasteryState(
  userId: string,
  skillNodeId: string,
): Promise<SkillMasteryState | null> {
  const [progress, evidence, effectiveTier] = await Promise.all([
    prisma.userSkillProgress.findUnique({
      where: { userId_skillNodeId: { userId, skillNodeId } },
    }),
    prisma.userMasteryEvidence.findMany({
      where: { userId, conceptId: skillNodeId },
      orderBy: { recordedAt: "desc" },
    }),
    computeEffectiveTier(userId, skillNodeId),
  ]);

  if (!progress && evidence.length === 0) return null;

  return {
    skillNodeId,
    storedStatus: progress?.status ?? "available",
    storedTier: progress?.tier ?? "DISCOVERED",
    effectiveTier,
    reviewDueAt: progress?.reviewDueAt ?? null,
    lastEvidenceAt: progress?.lastEvidenceAt ?? null,
    evidence,
  };
}

/**
 * Recompute and persist a skill node's progress row from its evidence:
 * tier, display status, review window, and completion stamp.
 */
export async function syncSkillProgress(
  userId: string,
  skillNodeId: string,
  db: Db = prisma,
) {
  const effectiveTier = await computeEffectiveTier(userId, skillNodeId, db);

  const last = await db.userMasteryEvidence.findFirst({
    where: { userId, conceptId: skillNodeId, result: "PASS" },
    orderBy: { recordedAt: "desc" },
    select: { recordedAt: true },
  });

  const lastEvidenceAt = last?.recordedAt ?? null;
  const reviewDueAt =
    lastEvidenceAt && MASTERY_TIER_ORDER[effectiveTier] >= MASTERY_TIER_ORDER.DEMONSTRATED
      ? new Date(
          lastEvidenceAt.getTime() +
            REVIEW_INTERVAL_DAYS[effectiveTier] * 86_400_000,
        )
      : null;

  const now = new Date();
  const isReviewDue = reviewDueAt ? reviewDueAt.getTime() <= now.getTime() : false;

  const statusMap: Record<MasteryTier, string> = {
    DISCOVERED: "discovered",
    UNDERSTOOD: "understood",
    PRACTICED: "practiced",
    DEMONSTRATED: "demonstrated",
    MASTERED: "mastered",
  };
  const status = isReviewDue ? "review_due" : statusMap[effectiveTier];

  return db.userSkillProgress.upsert({
    where: { userId_skillNodeId: { userId, skillNodeId } },
    create: {
      userId,
      skillNodeId,
      status,
      tier: effectiveTier,
      xpEarned: 0,
      lastEvidenceAt,
      reviewDueAt,
      completedAt: effectiveTier === "MASTERED" ? now : null,
    },
    update: {
      status,
      tier: effectiveTier,
      lastEvidenceAt,
      reviewDueAt,
      ...(effectiveTier === "MASTERED" ? { completedAt: now } : {}),
    },
  });
}

/** Get all mastery states for a user across a roadmap's skill nodes. */
export async function getRoadmapMastery(userId: string, roadmapId: string) {
  const nodes = await prisma.skillNode.findMany({
    where: { roadmapId, isPublished: true },
    select: { id: true, title: true, difficulty: true, order: true },
    orderBy: { order: "asc" },
  });

  const states = await Promise.all(
    nodes.map((n) => getSkillMasteryState(userId, n.id)),
  );

  return nodes.map((n, i) => ({ ...n, state: states[i] }));
}

/** Distribution of mastery tiers across all of a user's progressed nodes. */
export async function getMasteryDistribution(userId: string) {
  const progresses = await prisma.userSkillProgress.findMany({
    where: { userId },
    select: { tier: true, status: true },
  });

  const distribution: Record<string, number> = {};
  for (const tier of MASTERY_TIERS) distribution[tier] = 0;
  for (const p of progresses) {
    distribution[p.tier] = (distribution[p.tier] ?? 0) + 1;
  }

  const mastered = progresses.filter((p) => p.tier === "MASTERED").length;
  const demonstrated = progresses.filter(
    (p) => MASTERY_TIER_ORDER[p.tier] >= MASTERY_TIER_ORDER.DEMONSTRATED,
  ).length;
  const total = progresses.length;

  return {
    total,
    mastered,
    demonstrated,
    distribution,
    masteryPct: total > 0 ? Math.round((mastered / total) * 100) : 0,
  };
}

/** Nodes whose review window has opened, most overdue first. */
export async function getReviewQueue(userId: string, limit = 12) {
  const rows = await prisma.userSkillProgress.findMany({
    where: {
      userId,
      reviewDueAt: { lte: new Date() },
      tier: { in: ["DEMONSTRATED", "MASTERED"] },
    },
    orderBy: { reviewDueAt: "asc" },
    take: limit,
    include: {
      skillNode: {
        select: {
          id: true,
          title: true,
          roadmapId: true,
          roadmap: { select: { id: true, title: true } },
        },
      },
    },
  });

  return rows.map((r) => ({
    skillNodeId: r.skillNodeId,
    title: r.skillNode.title,
    roadmapId: r.skillNode.roadmapId,
    roadmapTitle: r.skillNode.roadmap.title,
    tier: r.tier,
    reviewDueAt: r.reviewDueAt,
  }));
}
