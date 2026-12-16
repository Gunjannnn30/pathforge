/**
 * Achievement engine.
 *
 * Every achievement has explicit, machine-checkable criteria stored on
 * `AchievementDefinition.unlockCriteria`. The server evaluates those criteria
 * against recorded learning evidence — never against client input — and each
 * achievement is unlocked at most once per learner.
 */

import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { awardXP } from "./reward";
import { MASTERY_TIER_ORDER, type MasteryTier } from "./mastery";

export type AchievementCriteria =
  | { kind: "lesson_completed"; count?: number }
  | { kind: "nodes_discovered"; count?: number; roadmap?: string }
  | { kind: "nodes_demonstrated"; count?: number }
  | { kind: "roadmap_section_completed"; count?: number }
  | { kind: "assessment_passed"; count?: number; difficulty?: string }
  | { kind: "review_completed"; count?: number }
  | { kind: "milestone_completed"; count?: number }
  | { kind: "project_submitted"; count?: number }
  | { kind: "tier_reached"; tier: MasteryTier; count?: number }
  | { kind: "streak_days"; count?: number }
  | { kind: "boss_passed"; count?: number }
  | { kind: "challenge_completed"; count?: number }
  | { kind: "level_reached"; level: number }
  | { kind: "domain_mastered"; count?: number };

export interface CriteriaProgress {
  current: number;
  target: number;
  met: boolean;
  label: string;
}

export interface UnlockedAchievement {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  badgeIcon: string;
  rewardXp: number;
  unlockedAt: Date;
}

async function countDistinctNodesAtLeastTier(
  userId: string,
  tier: MasteryTier,
  roadmapSlug?: string,
): Promise<number> {
  const rows = await prisma.userMasteryEvidence.findMany({
    where: {
      userId,
      result: "PASS",
      tier: { in: Object.keys(MASTERY_TIER_ORDER).filter(
        (t) => MASTERY_TIER_ORDER[t as MasteryTier] >= MASTERY_TIER_ORDER[tier],
      ) as MasteryTier[] },
      ...(roadmapSlug
        ? { skillNode: { roadmap: { slug: roadmapSlug } } }
        : {}),
    },
    select: { conceptId: true },
  });
  return new Set(rows.map((r) => r.conceptId)).size;
}

/** Evaluate one criteria definition against the learner's recorded evidence. */
export async function evaluateCriteria(
  userId: string,
  criteria: AchievementCriteria,
): Promise<CriteriaProgress> {
  switch (criteria.kind) {
    case "lesson_completed": {
      const target = criteria.count ?? 1;
      const current = await prisma.lessonCompletion.count({ where: { userId } });
      return {
        current,
        target,
        met: current >= target,
        label: `${Math.min(current, target)}/${target} lessons studied`,
      };
    }
    case "nodes_discovered": {
      const target = criteria.count ?? 5;
      const current = await countDistinctNodesAtLeastTier(
        userId,
        "DISCOVERED",
        criteria.roadmap,
      );
      return {
        current,
        target,
        met: current >= target,
        label: `${Math.min(current, target)}/${target} concepts explored`,
      };
    }
    case "nodes_demonstrated": {
      const target = criteria.count ?? 1;
      const current = await countDistinctNodesAtLeastTier(userId, "DEMONSTRATED");
      return {
        current,
        target,
        met: current >= target,
        label: `${Math.min(current, target)}/${target} concepts demonstrated`,
      };
    }
    case "roadmap_section_completed": {
      const target = criteria.count ?? 1;
      const groups = await prisma.topicGroup.findMany({
        select: {
          id: true,
          nodes: { where: { isPublished: true }, select: { id: true } },
        },
      });
      const progress = await prisma.userSkillProgress.findMany({
        where: { userId },
        select: { skillNodeId: true, tier: true },
      });
      const tierByNode = new Map(progress.map((p) => [p.skillNodeId, p.tier as MasteryTier]));
      let completed = 0;
      for (const group of groups) {
        if (group.nodes.length === 0) continue;
        const done = group.nodes.every(
          (n) =>
            MASTERY_TIER_ORDER[tierByNode.get(n.id) ?? "DISCOVERED"] >=
            MASTERY_TIER_ORDER.DEMONSTRATED,
        );
        if (done) completed += 1;
      }
      return {
        current: completed,
        target,
        met: completed >= target,
        label: `${Math.min(completed, target)}/${target} sections completed`,
      };
    }
    case "assessment_passed": {
      const target = criteria.count ?? 1;
      const attempts = await prisma.assessmentAttempt.findMany({
        where: {
          userId,
          passed: true,
          ...(criteria.difficulty
            ? { assessment: { skillNode: { difficulty: criteria.difficulty as never } } }
            : {}),
        },
        select: { assessmentId: true },
      });
      const current = new Set(attempts.map((a) => a.assessmentId)).size;
      return {
        current,
        target,
        met: current >= target,
        label: `${Math.min(current, target)}/${target} assessments passed`,
      };
    }
    case "review_completed": {
      const target = criteria.count ?? 1;
      const current = await prisma.userMasteryEvidence.count({
        where: { userId, evidenceType: "REVIEW_SESSION", result: "PASS" },
      });
      return {
        current,
        target,
        met: current >= target,
        label: `${Math.min(current, target)}/${target} reviews completed`,
      };
    }
    case "milestone_completed": {
      const target = criteria.count ?? 1;
      const current = await prisma.projectMilestoneCompletion.count({
        where: { userId, approved: true },
      });
      return {
        current,
        target,
        met: current >= target,
        label: `${Math.min(current, target)}/${target} milestones completed`,
      };
    }
    case "project_submitted": {
      const target = criteria.count ?? 1;
      const rows = await prisma.projectMilestoneCompletion.findMany({
        where: { userId, approved: true },
        select: { milestone: { select: { projectId: true } } },
      });
      const current = new Set(rows.map((r) => r.milestone.projectId)).size;
      return {
        current,
        target,
        met: current >= target,
        label: `${Math.min(current, target)}/${target} projects submitted`,
      };
    }
    case "tier_reached": {
      const target = criteria.count ?? 1;
      const tiers = Object.keys(MASTERY_TIER_ORDER).filter(
        (t) =>
          MASTERY_TIER_ORDER[t as MasteryTier] >= MASTERY_TIER_ORDER[criteria.tier],
      ) as MasteryTier[];
      const current = await prisma.userSkillProgress.count({
        where: { userId, tier: { in: tiers } },
      });
      return {
        current,
        target,
        met: current >= target,
        label: `${Math.min(current, target)}/${target} at ${criteria.tier.toLowerCase()}`,
      };
    }
    case "streak_days": {
      const target = criteria.count ?? 3;
      const current = await prisma.userStreakRecord.count({ where: { userId } });
      return {
        current,
        target,
        met: current >= target,
        label: `${Math.min(current, target)}/${target} learning days`,
      };
    }
    case "boss_passed": {
      const target = criteria.count ?? 1;
      const attempts = await prisma.assessmentAttempt.findMany({
        where: { userId, passed: true, assessment: { isBoss: true } },
        select: { assessmentId: true },
      });
      const current = new Set(attempts.map((a) => a.assessmentId)).size;
      return {
        current,
        target,
        met: current >= target,
        label: `${Math.min(current, target)}/${target} bosses defeated`,
      };
    }
    case "challenge_completed": {
      const target = criteria.count ?? 1;
      const attempts = await prisma.challengeAttempt.findMany({
        where: { userId, result: "PASS" },
        select: { challengeId: true },
      });
      const current = new Set(attempts.map((a) => a.challengeId)).size;
      return {
        current,
        target,
        met: current >= target,
        label: `${Math.min(current, target)}/${target} dungeons cleared`,
      };
    }
    case "level_reached": {
      const profile = await prisma.userGameProfile.findUnique({
        where: { userId },
        select: { level: true },
      });
      const current = profile?.level ?? 1;
      return {
        current,
        target: criteria.level,
        met: current >= criteria.level,
        label: `Level ${Math.min(current, criteria.level)}/${criteria.level}`,
      };
    }
    case "domain_mastered": {
      const target = criteria.count ?? 1;
      const domains = await prisma.learningDomain.findMany({
        where: { isPublished: true },
        select: {
          id: true,
          roadmaps: {
            select: {
              skillNodes: { where: { isPublished: true }, select: { id: true } },
            },
          },
        },
      });
      const progress = await prisma.userSkillProgress.findMany({
        where: { userId },
        select: { skillNodeId: true, tier: true },
      });
      const tierByNode = new Map(progress.map((p) => [p.skillNodeId, p.tier as MasteryTier]));
      let masteredDomains = 0;
      for (const domain of domains) {
        const nodeIds = domain.roadmaps.flatMap((r) => r.skillNodes.map((n) => n.id));
        if (nodeIds.length === 0) continue;
        if (nodeIds.every((id) => tierByNode.get(id) === "MASTERED")) masteredDomains += 1;
      }
      return {
        current: masteredDomains,
        target,
        met: masteredDomains >= target,
        label: `${Math.min(masteredDomains, target)}/${target} regions mastered`,
      };
    }
    default: {
      return { current: 0, target: 1, met: false, label: "Not yet measurable" };
    }
  }
}

/**
 * Unlock every achievement whose criteria are met. Idempotent: the unique
 * (userId, achievementId) constraint and the XP ledger's eventId make a repeat
 * call a no-op.
 */
export async function evaluateAchievements(
  userId: string,
  evidenceReference?: string | null,
): Promise<UnlockedAchievement[]> {
  const [definitions, earned] = await Promise.all([
    prisma.achievementDefinition.findMany({ where: { isPublished: true } }),
    prisma.userAchievement.findMany({
      where: { userId },
      select: { achievementId: true },
    }),
  ]);

  const earnedIds = new Set(earned.map((e) => e.achievementId));
  const unlocked: UnlockedAchievement[] = [];

  for (const definition of definitions) {
    if (earnedIds.has(definition.id)) continue;

    const criteria = definition.unlockCriteria as unknown as AchievementCriteria;
    const progress = await evaluateCriteria(userId, criteria);
    if (!progress.met) continue;

    try {
      const record = await prisma.userAchievement.create({
        data: {
          userId,
          achievementId: definition.id,
          evidenceReference: evidenceReference ?? progress.label,
        },
      });

      if (definition.rewardXp > 0) {
        await awardXP({
          userId,
          eventType: "achievement_unlocked",
          eventId: `achievement-${definition.slug}-${userId}`,
          reason: `Achievement unlocked: ${definition.title}`,
          amount: definition.rewardXp,
        });
      }

      unlocked.push({
        id: definition.id,
        slug: definition.slug,
        title: definition.title,
        description: definition.description,
        category: definition.category,
        badgeIcon: definition.badgeIcon,
        rewardXp: definition.rewardXp,
        unlockedAt: record.unlockedAt,
      });
    } catch (error) {
      // Unique constraint: another request unlocked it first. Not an error.
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002"
      ) {
        continue;
      }
      throw error;
    }
  }

  return unlocked;
}

/** Gallery data: every definition with the learner's progress toward it. */
export async function getAchievementGallery(userId: string) {
  const [definitions, earned] = await Promise.all([
    prisma.achievementDefinition.findMany({
      where: { isPublished: true },
      orderBy: [{ category: "asc" }, { title: "asc" }],
    }),
    prisma.userAchievement.findMany({
      where: { userId },
      orderBy: { unlockedAt: "desc" },
    }),
  ]);

  const earnedById = new Map(earned.map((e) => [e.achievementId, e]));

  return Promise.all(
    definitions.map(async (definition) => {
      const earnedRow = earnedById.get(definition.id);
      const criteria = definition.unlockCriteria as unknown as AchievementCriteria;
      const progress = earnedRow
        ? { current: 1, target: 1, met: true, label: "Unlocked" }
        : await evaluateCriteria(userId, criteria);

      return {
        id: definition.id,
        slug: definition.slug,
        title: definition.title,
        description: definition.description,
        category: definition.category,
        badgeIcon: definition.badgeIcon,
        rewardXp: definition.rewardXp,
        earned: !!earnedRow,
        unlockedAt: earnedRow?.unlockedAt ?? null,
        evidenceReference: earnedRow?.evidenceReference ?? null,
        progress,
      };
    }),
  );
}
