/**
 * The learning-to-reward loop.
 *
 * One server-side path for every activity that can move a learner forward:
 * validate the event → record the domain row → record mastery evidence → sync
 * the skill node → advance quests → award XP exactly once → unlock
 * achievements → check roadmap completion → return one reward summary the UI
 * can render.
 *
 * Every stage is idempotent on its own key, so a retried request cannot double
 * award XP, double-count a quest objective, or unlock an achievement twice.
 * Reward and mastery decisions are made here, never in the client.
 */

import { prisma } from "@/lib/prisma";
import { notFound } from "@/lib/errors";
import {
  completeLesson,
  getAssessment,
  submitAssessment,
  submitChallenge,
  type SubmitAssessmentResult,
} from "./content";
import { awardXP, levelForXP, processLearningEvent, rankForLevel, xpProgress } from "./reward";
import {
  MASTERY_LADDER,
  MASTERY_TIER_ORDER,
  computeEffectiveTier,
  recordEvidence,
  syncSkillProgress,
  type MasteryTier,
} from "./mastery";
import { advanceQuests, ensureRotatingQuests, type QuestWithProgress } from "./quest";
import { evaluateAchievements, type UnlockedAchievement } from "./achievements";
import { getReviewQueue } from "./mastery";

export interface RewardSummary {
  xp: {
    awarded: number;
    alreadyAwarded: boolean;
    leveledUp: boolean;
    previousLevel: number;
    newLevel: number;
    totalXP: number;
    level: number;
    rank: string;
    progressPct: number;
    xpForNext: number;
  };
  streak: {
    current: number;
    longest: number;
    increased: boolean;
  };
  mastery: {
    skillNodeId: string;
    previousTier: MasteryTier;
    tier: MasteryTier;
    status: string;
    label: string;
    reviewDueAt: Date | null;
    tierChanged: boolean;
  } | null;
  quests: {
    updated: QuestWithProgress[];
    completed: QuestWithProgress[];
  };
  achievements: UnlockedAchievement[];
  feedback: string | null;
  gaps: string[];
  /** Assessment outcomes only: pass state and per-question feedback. */
  passed?: boolean;
  questionReview?: Array<{ id: string; correct: boolean; explanation: string | null }>;
  next: { href: string; label: string; reason: string } | null;
}

interface SummaryInput {
  userId: string;
  xp: { awarded: number; alreadyAwarded: boolean };
  mastery: RewardSummary["mastery"];
  feedback?: string | null;
  gaps?: string[];
  next?: RewardSummary["next"];
  passed?: boolean;
  questionReview?: RewardSummary["questionReview"];
}

async function buildSummary(
  input: SummaryInput,
  quests: { updated: QuestWithProgress[]; completed: QuestWithProgress[] },
  achievements: UnlockedAchievement[],
  streak: { current: number; longest: number; increased: boolean },
  leveledUp: boolean,
  previousLevel: number,
  newLevel: number,
): Promise<RewardSummary> {
  const profile = await prisma.userGameProfile.upsert({
    where: { userId: input.userId },
    create: { userId: input.userId, level: 1, totalXP: 0 },
    update: {},
  });
  const progress = xpProgress(profile.totalXP);

  return {
    xp: {
      awarded: input.xp.awarded,
      alreadyAwarded: input.xp.alreadyAwarded,
      leveledUp,
      previousLevel,
      newLevel,
      totalXP: profile.totalXP,
      level: profile.level,
      rank: rankForLevel(profile.level),
      progressPct: progress.progressPct,
      xpForNext: progress.needed,
    },
    streak,
    mastery: input.mastery,
    quests,
    achievements,
    feedback: input.feedback ?? null,
    gaps: input.gaps ?? [],
    next: input.next ?? null,
    ...(input.passed === undefined ? {} : { passed: input.passed }),
    ...(input.questionReview ? { questionReview: input.questionReview } : {}),
  };
}

async function currentStreakState(userId: string) {
  const profile = await prisma.userGameProfile.findUnique({
    where: { userId },
    select: { currentStreak: true, longestStreak: true },
  });
  return {
    current: profile?.currentStreak ?? 0,
    longest: profile?.longestStreak ?? 0,
    increased: false,
  };
}

/**
 * After any evidence lands, recompute the node, then decide whether the
 * roadmap itself is complete (every published node demonstrated) and award its
 * milestone reward exactly once.
 */
async function syncRoadmapProgress(userId: string, roadmapId: string) {
  const nodes = await prisma.skillNode.findMany({
    where: { roadmapId, isPublished: true },
    select: { id: true },
  });
  if (nodes.length === 0) return;

  const progress = await prisma.userSkillProgress.findMany({
    where: { userId, skillNodeId: { in: nodes.map((n) => n.id) } },
    select: { skillNodeId: true, tier: true },
  });
  const tierByNode = new Map(progress.map((p) => [p.skillNodeId, p.tier as MasteryTier]));

  const demonstrated = nodes.filter(
    (n) =>
      MASTERY_TIER_ORDER[tierByNode.get(n.id) ?? "DISCOVERED"] >=
      MASTERY_TIER_ORDER.DEMONSTRATED,
  ).length;
  const mastered = nodes.filter((n) => tierByNode.get(n.id) === "MASTERED").length;
  const pct = Math.round((demonstrated / nodes.length) * 100);

  const enrollment = await prisma.roadmapEnrollment.findUnique({
    where: { userId_roadmapId: { userId, roadmapId } },
    select: { id: true, completedAt: true },
  });
  if (!enrollment) return;

  const complete = demonstrated === nodes.length;
  await prisma.roadmapEnrollment.update({
    where: { id: enrollment.id },
    data: {
      progress: pct,
      ...(complete && !enrollment.completedAt ? { completedAt: new Date() } : {}),
    },
  });

  if (complete) {
    await awardXP({
      userId,
      eventType: "roadmap_complete",
      eventId: `roadmap-${roadmapId}-${userId}`,
      reason: `Completed territory: ${nodes.length} nodes demonstrated (${mastered} mastered)`,
      topicId: roadmapId,
    });
  }
}

/** Next best action for this learner, from real state rather than a guess. */
async function nextStepFor(userId: string, skillNodeId?: string | null) {
  if (skillNodeId) {
    const queue = await getReviewQueue(userId, 3);
    const dueHere = queue.find((q) => q.skillNodeId === skillNodeId);
    if (dueHere) {
      return {
        href: `/topics/${skillNodeId}?review=1`,
        label: "Run the review",
        reason: "This topic is due for a spaced review.",
      };
    }
  }

  const queue = await getReviewQueue(userId, 1);
  if (queue.length > 0) {
    return {
      href: `/topics/${queue[0]!.skillNodeId}?review=1`,
      label: `Review ${queue[0]!.title}`,
      reason: "Keeping demonstrated knowledge warm is the fastest way to mastery.",
    };
  }

  const nextNode = await prisma.userSkillProgress.findFirst({
    where: { userId, status: { in: ["discovered", "in_progress", "practiced"] } },
    orderBy: { updatedAt: "desc" },
    include: { skillNode: { select: { id: true, title: true } } },
  });
  if (nextNode) {
    return {
      href: `/topics/${nextNode.skillNodeId}`,
      label: `Continue ${nextNode.skillNode.title}`,
      reason: "You are partway through this node.",
    };
  }

  return {
    href: "/world",
    label: "Open the world map",
    reason: "Choose the next region to explore.",
  };
}

async function masterySnapshot(userId: string, skillNodeId: string, previousTier: MasteryTier) {
  const progress = await prisma.userSkillProgress.findUnique({
    where: { userId_skillNodeId: { userId, skillNodeId } },
  });
  const tier = (progress?.tier as MasteryTier | undefined) ?? "DISCOVERED";
  const label =
    MASTERY_LADDER.find((step) => step.tier === tier)?.label ?? "Discovered";
  return {
    skillNodeId,
    previousTier,
    tier,
    status: progress?.status ?? "available",
    label,
    reviewDueAt: progress?.reviewDueAt ?? null,
    tierChanged: MASTERY_TIER_ORDER[tier] > MASTERY_TIER_ORDER[previousTier],
  };
}

// ---------------------------------------------------------------------------
// Lesson
// ---------------------------------------------------------------------------

export async function recordLessonCompletion(input: {
  userId: string;
  lessonId: string;
  idempotencyKey: string;
}) {
  const { userId, lessonId, idempotencyKey } = input;

  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    select: {
      id: true,
      title: true,
      skillNodeId: true,
      skillNode: { select: { slug: true, title: true, roadmapId: true } },
    },
  });
  if (!lesson) throw notFound("Lesson not found.");

  const skillNodeId = lesson.skillNodeId;
  const previousTier = await computeEffectiveTier(userId, skillNodeId);

  await completeLesson(userId, lessonId);

  // Studying a lesson is self-reported progress: it opens the topic
  // (Discovered) and never grants mastery on its own.
  const alreadyRecorded = await prisma.userMasteryEvidence.findFirst({
    where: {
      userId,
      conceptId: skillNodeId,
      evidenceType: "LESSON_COMPLETION",
      evidenceReference: lessonId,
    },
    select: { id: true },
  });
  if (!alreadyRecorded) {
    await recordEvidence({
      userId,
      conceptId: skillNodeId,
      evidenceType: "LESSON_COMPLETION",
      evidenceReference: lessonId,
      result: "PASS",
      tier: "DISCOVERED",
    });
  }
  await syncSkillProgress(userId, skillNodeId);

  const reward = await processLearningEvent({
    userId,
    eventType: "lesson_complete",
    eventId: `lesson-${lessonId}-${idempotencyKey}`,
    reason: `Studied lesson: ${lesson.title}`,
    topicId: skillNodeId,
  });

  await ensureRotatingQuests(userId);
  const quests = await advanceQuests(userId, {
    kind: "lesson",
    targetId: skillNodeId,
    targetSlug: lesson.skillNode.slug,
  });
  const achievements = await evaluateAchievements(userId, `lesson:${lessonId}`);
  await syncRoadmapProgress(userId, lesson.skillNode.roadmapId);

  const mastery = await masterySnapshot(userId, skillNodeId, previousTier);
  const streak = await currentStreakState(userId);

  return buildSummary(
    {
      userId,
      xp: { awarded: reward.xpAwarded, alreadyAwarded: reward.alreadyAwarded },
      mastery,
      feedback: mastery.tierChanged
        ? `Topic moved to ${mastery.label}.`
        : "Lesson recorded. Pass the comprehension check to reach Understood.",
      next: await nextStepFor(userId, skillNodeId),
    },
    quests,
    achievements,
    streak,
    reward.leveledUp,
    reward.previousLevel,
    reward.newLevel,
  );
}

// ---------------------------------------------------------------------------
// Assessment (comprehension check, topic assessment, boss encounter)
// ---------------------------------------------------------------------------

export async function recordAssessmentAttempt(input: {
  userId: string;
  assessmentId: string;
  answers: Record<string, unknown>;
  idempotencyKey: string;
}) {
  const { userId, assessmentId, answers, idempotencyKey } = input;

  const assessment = await prisma.assessment.findUnique({
    where: { id: assessmentId },
    include: {
      questions: { orderBy: { order: "asc" } },
      skillNode: { select: { id: true, slug: true, title: true, roadmapId: true } },
    },
  });
  if (!assessment) throw notFound("Assessment not found.");

  const result: SubmitAssessmentResult = await submitAssessment(
    userId,
    assessmentId,
    answers,
  );

  const nodeId = assessment.skillNodeId;
  const previousTier = nodeId ? await computeEffectiveTier(userId, nodeId) : "DISCOVERED";
  let gaps: string[] = [];

  if (result.passed) {
    if (nodeId) {
      const evidenceType = assessment.isBoss ? "BOSS_ASSESSMENT" : "COMPREHENSION_CHECK";
      await recordEvidence({
        userId,
        conceptId: nodeId,
        evidenceType,
        evidenceReference: assessmentId,
        result: "PASS",
        tier: assessment.isBoss ? "DEMONSTRATED" : "UNDERSTOOD",
      });
      await syncSkillProgress(userId, nodeId);
    } else if (assessment.isBoss && assessment.roadmapId) {
      // A boss covers the whole territory: it is evidence for every node.
      const nodes = await prisma.skillNode.findMany({
        where: { roadmapId: assessment.roadmapId, isPublished: true },
        select: { id: true },
      });
      for (const node of nodes) {
        await recordEvidence({
          userId,
          conceptId: node.id,
          evidenceType: "BOSS_ASSESSMENT",
          evidenceReference: assessmentId,
          result: "PASS",
          tier: "DEMONSTRATED",
        });
        await syncSkillProgress(userId, node.id);
      }
    }
  } else {
    // A failed attempt is feedback, not a penalty: no XP, no evidence, and an
    // explicit list of the prerequisites worth revisiting.
    gaps = await identifyGaps(userId, assessment);
  }

  const reward = result.passed
    ? await processLearningEvent({
        userId,
        eventType: "assessment_pass",
        eventId: `assessment-${assessmentId}-${idempotencyKey}`,
        reason: `Passed ${assessment.isBoss ? "boss encounter" : "assessment"}: ${assessment.title}`,
        assessmentId,
        topicId: assessment.skillNodeId ?? undefined,
      })
    : {
        xpAwarded: 0,
        alreadyAwarded: false,
        leveledUp: false,
        previousLevel: 0,
        newLevel: 0,
      };

  await ensureRotatingQuests(userId);
  const quests = result.passed
    ? await advanceQuests(userId, {
        kind: assessment.isBoss ? "boss" : "assessment",
        targetId: nodeId,
        targetSlug: assessment.skillNode?.slug ?? null,
      })
    : { updated: [], completed: [] };
  const achievements = result.passed
    ? await evaluateAchievements(userId, `assessment:${assessmentId}`)
    : [];
  if (result.passed && nodeId && assessment.skillNode) {
    await syncRoadmapProgress(userId, assessment.skillNode.roadmapId);
  } else if (result.passed && assessment.roadmapId) {
    await syncRoadmapProgress(userId, assessment.roadmapId);
  }

  const mastery = nodeId
    ? await masterySnapshot(userId, nodeId, previousTier)
    : null;
  const streak = await currentStreakState(userId);

  const feedback = result.passed
    ? assessment.isBoss
      ? "Boss encounter cleared. The territory's topics are now demonstrated."
      : "Comprehension check passed. Practice will turn this into a demonstrated skill."
    : `${result.feedback} Nothing was lost: your progress is intact, and you can try again after a review.`;

  return buildSummary(
    {
      userId,
      xp: { awarded: reward.xpAwarded, alreadyAwarded: reward.alreadyAwarded },
      mastery,
      feedback,
      gaps,
      passed: result.passed,
      questionReview: Object.entries(result.questionFeedback).map(([id, value]) => ({
        id,
        correct: value.correct,
        explanation: value.explanation,
      })),
      next: await nextStepFor(userId, nodeId),
    },
    quests,
    achievements,
    streak,
    reward.leveledUp,
    reward.previousLevel,
    reward.newLevel,
  );
}

async function identifyGaps(
  userId: string,
  assessment: {
    skillNodeId: string | null;
    roadmapId: string | null;
    questions: Array<{ id: string }>;
  },
) {
  const gaps: string[] = [];
  if (assessment.roadmapId) {
    const nodes = await prisma.skillNode.findMany({
      where: { roadmapId: assessment.roadmapId, isPublished: true },
      select: { id: true, title: true },
    });
    const progress = await prisma.userSkillProgress.findMany({
      where: { userId, skillNodeId: { in: nodes.map((n) => n.id) } },
      select: { skillNodeId: true, tier: true },
    });
    const tierByNode = new Map(progress.map((p) => [p.skillNodeId, p.tier as MasteryTier]));
    for (const node of nodes) {
      if (MASTERY_TIER_ORDER[tierByNode.get(node.id) ?? "DISCOVERED"] < MASTERY_TIER_ORDER.PRACTICED) {
        gaps.push(node.title);
      }
    }
  }
  return gaps.slice(0, 5);
}

// ---------------------------------------------------------------------------
// Challenge (dungeon) and project milestone
// ---------------------------------------------------------------------------

export async function recordChallengeCompletion(input: {
  userId: string;
  challengeId: string;
  workReference: string | null;
  idempotencyKey: string;
}) {
  const { userId, challengeId, workReference, idempotencyKey } = input;

  const challenge = await prisma.challenge.findUnique({
    where: { id: challengeId },
    include: { roadmap: { select: { id: true, title: true } } },
  });
  if (!challenge) throw notFound("Challenge not found.");

  const related = Array.isArray(challenge.relatedConcepts)
    ? (challenge.relatedConcepts as unknown[]).map(String)
    : [];
  const nodes = related.length
    ? await prisma.skillNode.findMany({
        where: {
          roadmapId: challenge.roadmapId,
          OR: [{ id: { in: related } }, { slug: { in: related } }],
        },
        select: { id: true, slug: true, title: true },
      })
    : [];

  const previousTier = nodes[0]
    ? await computeEffectiveTier(userId, nodes[0].id)
    : "DISCOVERED";

  const result = await submitChallenge(userId, challengeId, workReference);

  for (const node of nodes) {
    await recordEvidence({
      userId,
      conceptId: node.id,
      evidenceType: "CHALLENGE_COMPLETION",
      evidenceReference: challengeId,
      result: "PASS",
      tier: "PRACTICED",
    });
    await syncSkillProgress(userId, node.id);
  }

  const reward = await processLearningEvent({
    userId,
    eventType: "challenge_pass",
    eventId: `challenge-${challengeId}-${idempotencyKey}`,
    reason: `Cleared dungeon: ${challenge.title}`,
    challengeId,
    topicId: nodes[0]?.id,
  });

  await ensureRotatingQuests(userId);
  const quests = await advanceQuests(userId, {
    kind: "challenge",
    targetId: nodes[0]?.id ?? null,
    targetSlug: nodes[0]?.slug ?? null,
  });
  const achievements = await evaluateAchievements(userId, `challenge:${challengeId}`);
  await syncRoadmapProgress(userId, challenge.roadmapId);

  const mastery = nodes[0]
    ? await masterySnapshot(userId, nodes[0].id, previousTier)
    : null;
  const streak = await currentStreakState(userId);

  return buildSummary(
    {
      userId,
      xp: { awarded: reward.xpAwarded, alreadyAwarded: reward.alreadyAwarded },
      mastery,
      feedback: result.feedback,
      next: await nextStepFor(userId, nodes[0]?.id ?? null),
    },
    quests,
    achievements,
    streak,
    reward.leveledUp,
    reward.previousLevel,
    reward.newLevel,
  );
}

export async function recordMilestoneCompletion(input: {
  userId: string;
  milestoneId: string;
  evidenceUrl: string | null;
  idempotencyKey: string;
}) {
  const { userId, milestoneId, evidenceUrl, idempotencyKey } = input;

  const milestone = await prisma.projectMilestone.findUnique({
    where: { id: milestoneId },
    include: {
      project: {
        select: {
          id: true,
          title: true,
          skillNodeId: true,
          roadmapId: true,
          skillNode: { select: { id: true, slug: true } },
        },
      },
    },
  });
  if (!milestone) throw notFound("Milestone not found.");

  const previousTier = milestone.project.skillNodeId
    ? await computeEffectiveTier(userId, milestone.project.skillNodeId)
    : "DISCOVERED";

  await prisma.projectMilestoneCompletion.upsert({
    where: { userId_milestoneId: { userId, milestoneId } },
    create: {
      userId,
      milestoneId,
      evidenceUrl,
      reviewed: true,
      approved: true,
      submittedAt: new Date(),
    },
    update: { evidenceUrl, reviewed: true, approved: true },
  });

  if (milestone.project.skillNodeId) {
    await recordEvidence({
      userId,
      conceptId: milestone.project.skillNodeId,
      evidenceType: "PROJECT_MILESTONE",
      evidenceReference: milestoneId,
      result: "PASS",
      tier: "DEMONSTRATED",
    });
    await syncSkillProgress(userId, milestone.project.skillNodeId);
  }

  const reward = await processLearningEvent({
    userId,
    eventType: "milestone_complete",
    eventId: `milestone-${milestoneId}-${idempotencyKey}`,
    reason: `Completed milestone: ${milestone.title}`,
    milestoneId,
  });

  await ensureRotatingQuests(userId);
  const quests = await advanceQuests(userId, {
    kind: "milestone",
    targetId: milestoneId,
  });
  const achievements = await evaluateAchievements(userId, `milestone:${milestoneId}`);
  if (milestone.project.roadmapId) {
    await syncRoadmapProgress(userId, milestone.project.roadmapId);
  }

  const mastery = milestone.project.skillNodeId
    ? await masterySnapshot(userId, milestone.project.skillNodeId, previousTier)
    : null;
  const streak = await currentStreakState(userId);

  return buildSummary(
    {
      userId,
      xp: { awarded: reward.xpAwarded, alreadyAwarded: reward.alreadyAwarded },
      mastery,
      feedback: `Milestone recorded as portfolio evidence for ${milestone.project.title}.`,
      next: await nextStepFor(userId, milestone.project.skillNodeId),
    },
    quests,
    achievements,
    streak,
    reward.leveledUp,
    reward.previousLevel,
    reward.newLevel,
  );
}

// ---------------------------------------------------------------------------
// Review session (spaced retention)
// ---------------------------------------------------------------------------

export async function recordReviewSession(input: {
  userId: string;
  skillNodeId: string;
  idempotencyKey: string;
}) {
  const { userId, skillNodeId, idempotencyKey } = input;

  const node = await prisma.skillNode.findUnique({
    where: { id: skillNodeId },
    select: { id: true, slug: true, title: true, roadmapId: true },
  });
  if (!node) throw notFound("Topic not found.");

  const previousTier = await computeEffectiveTier(userId, skillNodeId);

  await recordEvidence({
    userId,
    conceptId: skillNodeId,
    evidenceType: "REVIEW_SESSION",
    evidenceReference: `review-${idempotencyKey}`,
    result: "PASS",
  });
  await syncSkillProgress(userId, skillNodeId);

  const reward = await processLearningEvent({
    userId,
    eventType: "review_session",
    eventId: `review-${skillNodeId}-${idempotencyKey}`,
    reason: `Reviewed: ${node.title}`,
  });

  await ensureRotatingQuests(userId);
  const quests = await advanceQuests(userId, {
    kind: "review",
    targetId: skillNodeId,
    targetSlug: node.slug,
  });
  const achievements = await evaluateAchievements(userId, `review:${skillNodeId}`);
  await syncRoadmapProgress(userId, node.roadmapId);

  const mastery = await masterySnapshot(userId, skillNodeId, previousTier);
  const streak = await currentStreakState(userId);

  const feedback =
    mastery.tier === "MASTERED"
      ? "Retained. This topic is now mastered."
      : "Review recorded. Mastery needs a demonstration first, then a review a couple of days later.";

  return buildSummary(
    {
      userId,
      xp: { awarded: reward.xpAwarded, alreadyAwarded: reward.alreadyAwarded },
      mastery,
      feedback,
      next: await nextStepFor(userId, skillNodeId),
    },
    quests,
    achievements,
    streak,
    reward.leveledUp,
    reward.previousLevel,
    reward.newLevel,
  );
}

// ---------------------------------------------------------------------------
// Hub
// ---------------------------------------------------------------------------

export async function getHub(userId: string) {
  const [profile, worldNodes, quests, reviewQueue, distribution, recentXp, achievements] =
    await Promise.all([
      prisma.userGameProfile.upsert({
        where: { userId },
        create: { userId, level: 1, totalXP: 0 },
        update: {},
      }),
      prisma.skillNode.findMany({
        where: { isPublished: true },
        select: { id: true, title: true, slug: true, roadmapId: true },
      }),
      prisma.userQuest.findMany({
        where: { userId, status: { in: ["ACTIVE", "COMPLETED"] } },
        include: { quest: true },
        orderBy: { startedAt: "desc" },
        take: 6,
      }),
      getReviewQueue(userId, 5),
      prisma.userSkillProgress.groupBy({
        by: ["tier"],
        where: { userId },
        _count: { tier: true },
      }),
      prisma.xPTransaction.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
      prisma.userAchievement.findMany({
        where: { userId },
        include: { achievement: true },
        orderBy: { unlockedAt: "desc" },
        take: 4,
      }),
    ]);

  const progress = xpProgress(profile.totalXP);

  const enrolled = await prisma.roadmapEnrollment.findMany({
    where: { userId },
    orderBy: { startedAt: "desc" },
    include: { roadmap: { select: { id: true, title: true, role: true } } },
    take: 3,
  });

  const activeRoadmap = enrolled.find((e) => !e.completedAt) ?? enrolled[0] ?? null;

  const questViews = await Promise.all(
    quests.map(async (uq) => {
      const objectives = (uq.quest.objectives as unknown as Array<{ kind: string; target: string; count: number }>) ?? [];
      const data = (uq.progressData as Record<string, number>) ?? {};
      return {
        id: uq.id,
        title: uq.quest.title,
        description: uq.quest.description,
        questType: uq.quest.questType,
        status: uq.status,
        rewardXp: uq.quest.rewardXp,
        expiresAt: uq.expiresAt,
        progress: objectives.map((o) => ({
          kind: o.kind,
          current: Math.min(data[`${o.kind}:${o.target}`] ?? 0, o.count),
          count: o.count,
          completed: (data[`${o.kind}:${o.target}`] ?? 0) >= o.count,
        })),
      };
    }),
  );

  const next = await nextStepFor(userId, null);

  return {
    profile: {
      level: profile.level,
      totalXP: profile.totalXP,
      rank: rankForLevel(profile.level),
      levelForXP: levelForXP(profile.level + 1),
      currentStreak: profile.currentStreak,
      longestStreak: profile.longestStreak,
      hideStreakDisplay: profile.hideStreakDisplay,
      progress,
    },
    activeRoadmap,
    quests: questViews,
    reviewQueue,
    distribution: distribution.map((d) => ({ tier: d.tier, count: d._count.tier })),
    recentXp,
    achievements: achievements.map((a) => ({
      slug: a.achievement.slug,
      title: a.achievement.title,
      category: a.achievement.category,
      badgeIcon: a.achievement.badgeIcon,
      unlockedAt: a.unlockedAt,
    })),
    next,
    nodeCount: worldNodes.length,
  };
}
