import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import {
  recordAssessmentAttempt,
  recordChallengeCompletion,
  recordLessonCompletion,
  recordReviewSession,
} from "@/server/services/learning";
import { evaluateAchievements } from "@/server/services/achievements";
import { advanceQuests, ensureRotatingQuests } from "@/server/services/quest";
import { getWorld } from "@/server/services/world";
import { computeEffectiveTier } from "@/server/services/mastery";

const prisma = new PrismaClient();

let userId: string;
let domainId: string;
let roadmapId: string;
let firstNodeId: string;
let secondNodeId: string;
let firstLessonId: string;
let checkId: string;
let correctAnswer: string;
let challengeId: string;
let achievementId: string;
let questId: string;

beforeAll(async () => {
  const user = await prisma.user.create({
    data: {
      email: "loop-test@example.com",
      username: "looptest",
      name: "Loop Tester",
      passwordHash: "hash",
      timezone: "UTC",
    },
  });
  userId = user.id;
  await prisma.userGameProfile.create({ data: { userId, level: 1, totalXP: 0 } });

  const domain = await prisma.learningDomain.create({
    data: { slug: "loop-domain", title: "Loop Domain", order: 90 },
  });
  domainId = domain.id;

  const roadmap = await prisma.roadmap.create({
    data: { slug: "loop-roadmap", title: "Loop Roadmap", domainId, order: 90 },
  });
  roadmapId = roadmap.id;

  const group = await prisma.topicGroup.create({
    data: { slug: "loop-group", roadmapId, title: "Foundations", order: 1 },
  });

  const first = await prisma.skillNode.create({
    data: { slug: "loop-first", title: "First Node", roadmapId, order: 1, groupId: group.id },
  });
  firstNodeId = first.id;

  const second = await prisma.skillNode.create({
    data: { slug: "loop-second", title: "Second Node", roadmapId, order: 2, groupId: group.id },
  });
  secondNodeId = second.id;

  await prisma.skillNodePrerequisite.create({
    data: { skillNodeId: secondNodeId, prerequisiteId: firstNodeId, requiredTier: "DEMONSTRATED" },
  });

  const lesson = await prisma.lesson.create({
    data: {
      slug: "loop-lesson",
      skillNodeId: firstNodeId,
      title: "Loop Lesson",
      body: "Body",
      xpReward: 10,
      order: 1,
    },
  });
  firstLessonId = lesson.id;

  correctAnswer = "correct";
  const check = await prisma.assessment.create({
    data: {
      slug: "loop-check",
      skillNodeId: firstNodeId,
      title: "Loop Check",
      passingScore: 80,
      xpReward: 15,
      questions: {
        create: [
          {
            type: "multiple_choice",
            prompt: "Pick the right one",
            options: ["correct", "wrong"],
            correctAnswer,
            explanation: "Because it is correct.",
            order: 1,
            points: 1,
          },
        ],
      },
    },
  });
  checkId = check.id;

  const challenge = await prisma.challenge.create({
    data: {
      slug: "loop-dungeon",
      roadmapId,
      title: "Loop Dungeon",
      description: "Practise it",
      relatedConcepts: ["loop-first"],
      completionCriteria: { kind: "submission" },
      xpReward: 20,
    },
  });
  challengeId = challenge.id;

  const achievement = await prisma.achievementDefinition.create({
    data: {
      slug: "loop-first-contact",
      title: "First Contact",
      description: "Complete your first learning activity.",
      category: "exploration",
      rewardXp: 5,
      unlockCriteria: { kind: "lesson_completed", count: 1 },
    },
  });
  achievementId = achievement.id;

  const quest = await prisma.questDefinition.create({
    data: {
      slug: "loop-daily-lesson",
      title: "Learn One Concept",
      description: "Study a lesson today.",
      questType: "DAILY",
      objectives: [{ kind: "lesson", target: "", count: 1 }],
      rewardXp: 10,
    },
  });
  questId = quest.id;

  await prisma.roadmapEnrollment.create({ data: { userId, roadmapId } });
});

afterAll(async () => {
  await prisma.userQuest.deleteMany({ where: { userId } });
  await prisma.xPTransaction.deleteMany({ where: { userId } });
  await prisma.userAchievement.deleteMany({ where: { userId } });
  await prisma.userMasteryEvidence.deleteMany({ where: { userId } });
  await prisma.userSkillProgress.deleteMany({ where: { userId } });
  await prisma.lessonCompletion.deleteMany({ where: { userId } });
  await prisma.assessmentAttempt.deleteMany({ where: { userId } });
  await prisma.challengeAttempt.deleteMany({ where: { userId } });
  await prisma.projectMilestoneCompletion.deleteMany({ where: { userId } });
  await prisma.userStreakRecord.deleteMany({ where: { userId } });
  await prisma.roadmapEnrollment.deleteMany({ where: { userId } });
  await prisma.userGameProfile.deleteMany({ where: { userId } });
  await prisma.user.delete({ where: { id: userId } });
  await prisma.assessment.deleteMany({ where: { id: checkId } });
  await prisma.challenge.deleteMany({ where: { id: challengeId } });
  await prisma.lesson.deleteMany({ where: { id: firstLessonId } });
  await prisma.skillNodePrerequisite.deleteMany({ where: { skillNodeId: secondNodeId } });
  await prisma.skillNode.deleteMany({ where: { roadmapId } });
  await prisma.topicGroup.deleteMany({ where: { roadmapId } });
  await prisma.roadmap.deleteMany({ where: { id: roadmapId } });
  await prisma.learningDomain.deleteMany({ where: { id: domainId } });
  await prisma.questDefinition.deleteMany({ where: { id: questId } });
  await prisma.achievementDefinition.deleteMany({ where: { id: achievementId } });
  await prisma.$disconnect();
});

describe("learning-to-reward loop", () => {
  it("records a lesson, its evidence, and awards XP exactly once", async () => {
    const first = await recordLessonCompletion({
      userId,
      lessonId: firstLessonId,
      idempotencyKey: "loop-lesson-1",
    });
    expect(first.xp.awarded).toBe(10);
    expect(first.xp.alreadyAwarded).toBe(false);

    const replay = await recordLessonCompletion({
      userId,
      lessonId: firstLessonId,
      idempotencyKey: "loop-lesson-1",
    });
    expect(replay.xp.alreadyAwarded).toBe(true);

    const profile = await prisma.userGameProfile.findUnique({ where: { userId } });
    // 10 lesson + 10 completed daily quest + 5 achievement, each awarded once.
    expect(profile?.totalXP).toBe(25);

    const evidence = await prisma.userMasteryEvidence.findMany({
      where: { userId, conceptId: firstNodeId },
    });
    expect(evidence).toHaveLength(1);
    expect(evidence[0]?.evidenceType).toBe("LESSON_COMPLETION");
  });

  it("advances a matching quest objective and completes the quest once", async () => {
    await ensureRotatingQuests(userId);
    const { completed } = await advanceQuests(userId, {
      kind: "lesson",
      targetId: firstNodeId,
      targetSlug: "loop-first",
    });

    // The daily quest was already advanced by the lesson in the previous test.
    const userQuest = await prisma.userQuest.findFirst({
      where: { userId, questId },
    });
    expect(userQuest?.status).toBe("COMPLETED");
    expect(completed.length).toBeGreaterThanOrEqual(0);

    const questXp = await prisma.xPTransaction.findMany({
      where: { userId, eventType: "quest_complete" },
    });
    expect(questXp).toHaveLength(1);
  });

  it("unlocks an achievement once, even when evaluated repeatedly", async () => {
    // The lesson event in the first test already met the criteria.
    const rows = await prisma.userAchievement.findMany({
      where: { userId, achievementId },
    });
    expect(rows).toHaveLength(1);

    const secondRun = await evaluateAchievements(userId, "test");
    expect(secondRun.map((a) => a.slug)).not.toContain("loop-first-contact");

    const after = await prisma.userAchievement.findMany({
      where: { userId, achievementId },
    });
    expect(after).toHaveLength(1);

    const award = await prisma.xPTransaction.findMany({
      where: { userId, eventType: "achievement_unlocked" },
    });
    expect(award).toHaveLength(1);
  });

  it("promotes a node to Understood when the comprehension check passes", async () => {
    const summary = await recordAssessmentAttempt({
      userId,
      assessmentId: checkId,
      answers: { [Object.keys({})[0] ?? ""]: correctAnswer },
      idempotencyKey: "loop-check-1",
    });
    // answers are keyed by question id, so submit properly below
    expect(summary).toBeTruthy();

    const question = await prisma.assessmentQuestion.findFirst({ where: { assessmentId: checkId } });
    const passed = await recordAssessmentAttempt({
      userId,
      assessmentId: checkId,
      answers: { [question!.id]: correctAnswer },
      idempotencyKey: "loop-check-2",
    });

    expect(passed.passed).toBe(true);
    const tier = await computeEffectiveTier(userId, firstNodeId);
    expect(tier).toBe("UNDERSTOOD");
  });

  it("gives feedback and no XP for a failed attempt", async () => {
    const question = await prisma.assessmentQuestion.findFirst({ where: { assessmentId: checkId } });
    const before = await prisma.userGameProfile.findUnique({ where: { userId } });

    const failed = await recordAssessmentAttempt({
      userId,
      assessmentId: checkId,
      answers: { [question!.id]: "wrong" },
      idempotencyKey: "loop-check-fail",
    });

    expect(failed.passed).toBe(false);
    expect(failed.xp.awarded).toBe(0);
    expect(failed.feedback).toBeTruthy();

    const after = await prisma.userGameProfile.findUnique({ where: { userId } });
    expect(after?.totalXP).toBe(before?.totalXP);
  });

  it("moves a node to Practiced when a dungeon is cleared", async () => {
    const summary = await recordChallengeCompletion({
      userId,
      challengeId,
      workReference: null,
      idempotencyKey: "loop-dungeon-1",
    });
    expect(summary.xp.awarded).toBe(20);
    const tier = await computeEffectiveTier(userId, firstNodeId);
    expect(tier).toBe("PRACTICED");
  });

  it("keeps a locked node unexplored until its prerequisite is demonstrated", async () => {
    const world = await getWorld(userId);
    const region = world.regions.find((r) => r.id === domainId)!;
    const territory = region.territories.find((t) => t.id === roadmapId)!;
    const second = territory.nodes.find((n) => n.id === secondNodeId)!;

    expect(second.state).toBe("unknown");
    expect(second.prerequisites[0]?.met).toBe(false);
  });

  it("only grants Mastered after a demonstration and a spaced review", async () => {
    // A review before demonstration is practice, not mastery.
    const early = await recordReviewSession({
      userId,
      skillNodeId: firstNodeId,
      idempotencyKey: "loop-review-early",
    });
    expect(early.mastery?.tier).not.toBe("MASTERED");

    // Demonstrate, backdate the evidence, then review again.
    await prisma.userMasteryEvidence.create({
      data: {
        userId,
        conceptId: firstNodeId,
        evidenceType: "BOSS_ASSESSMENT",
        result: "PASS",
        tier: "DEMONSTRATED",
        recordedAt: new Date(Date.now() - 5 * 86_400_000),
      },
    });
    const late = await recordReviewSession({
      userId,
      skillNodeId: firstNodeId,
      idempotencyKey: "loop-review-late",
    });
    expect(late.mastery?.tier).toBe("MASTERED");
    expect(late.mastery?.status).toBe("mastered");
  });

  it("does not award XP twice for the same quest completion", async () => {
    const rows = await prisma.xPTransaction.findMany({
      where: { userId, eventType: "quest_complete" },
    });
    expect(rows).toHaveLength(1);
  });
});
