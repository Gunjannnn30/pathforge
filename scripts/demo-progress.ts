#!/usr/bin/env node
/**
 * Demo progress generator.
 *
 * Creates a demo learner and walks them through the real learning-to-reward
 * loop using the same server services the API uses (so every state in the demo
 * world is backed by genuine evidence). Development convenience only.
 *
 *   npx tsx scripts/demo-progress.ts
 *
 * The account is demo@pathforge.app / pathforge123.
 */
import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma";
import { recordLessonCompletion, recordAssessmentAttempt, recordChallengeCompletion, recordMilestoneCompletion } from "../src/server/services/learning";
import { enrollInRoadmap } from "../src/server/services/content";

const EMAIL = "demo@pathforge.app";
const PASSWORD = "pathforge123";

async function answerAll(assessmentSlug: string) {
  const assessment = await prisma.assessment.findFirst({
    where: { slug: assessmentSlug },
    include: { questions: true },
  });
  if (!assessment) return null;
  const answers: Record<string, string> = {};
  for (const question of assessment.questions) {
    answers[question.id] = question.correctAnswer;
  }
  return { id: assessment.id, answers };
}

async function main() {
  const passwordHash = await bcrypt.hash(PASSWORD, 10);
  const user = await prisma.user.upsert({
    where: { email: EMAIL },
    update: { passwordHash },
    create: {
      email: EMAIL,
      username: "demolearner",
      name: "Demo Learner",
      passwordHash,
      timezone: "Asia/Kolkata",
      bio: "Walking the world one node at a time.",
    },
  });

  await prisma.userGameProfile.upsert({
    where: { userId: user.id },
    create: { userId: user.id, level: 1, totalXP: 0, timezone: "Asia/Kolkata" },
    update: {},
  });

  for (const slug of ["web-developer", "python-programmer", "ai-engineer"]) {
    const roadmap = await prisma.roadmap.findUnique({ where: { slug } });
    if (roadmap) await enrollInRoadmap(user.id, roadmap.id);
  }

  const lessonPlan: Array<{ node: string; check?: string }> = [
    { node: "html-basics", check: "html-basics-check" },
    { node: "css-basics", check: "css-basics-check" },
    { node: "javascript-basics", check: "js-basics-check" },
    { node: "python-variables", check: "py-vars-check" },
    { node: "python-loops", check: "py-loops-check" },
    { node: "python-functions", check: "py-functions-check" },
    { node: "embeddings", check: "embeddings-check" },
  ];

  let counter = 0;
  for (const plan of lessonPlan) {
    const node = await prisma.skillNode.findFirst({ where: { slug: plan.node } });
    if (!node) continue;
    const lesson = await prisma.lesson.findFirst({ where: { skillNodeId: node.id } });
    if (!lesson) continue;

    counter += 1;
    await recordLessonCompletion({
      userId: user.id,
      lessonId: lesson.id,
      idempotencyKey: `demo-lesson-${counter}`,
    });

    if (plan.check) {
      const target = await answerAll(plan.check);
      if (target) {
        await recordAssessmentAttempt({
          userId: user.id,
          assessmentId: target.id,
          answers: target.answers,
          idempotencyKey: `demo-check-${counter}`,
        });
      }
    }
  }

  // A cleared dungeon and a passed boss encounter in the Python territory.
  const dungeon = await prisma.challenge.findUnique({ where: { slug: "python-boss" } });
  if (dungeon) {
    await recordChallengeCompletion({
      userId: user.id,
      challengeId: dungeon.id,
      workReference: "https://gist.github.com/example/pathforge-dungeon",
      idempotencyKey: "demo-dungeon-1",
    });
  }

  const boss = await answerAll("python-boss-assessment");
  if (boss) {
    await recordAssessmentAttempt({
      userId: user.id,
      assessmentId: boss.id,
      answers: boss.answers,
      idempotencyKey: "demo-boss-1",
    });
  }

  const milestone = await prisma.projectMilestone.findFirst({
    where: { project: { slug: "personal-portfolio" } },
    orderBy: { order: "asc" },
  });
  if (milestone) {
    await recordMilestoneCompletion({
      userId: user.id,
      milestoneId: milestone.id,
      evidenceUrl: "https://example.com/portfolio-plan",
      idempotencyKey: "demo-milestone-1",
    });
  }

  // Make retention visible: one topic was demonstrated long enough ago that its
  // review window is open, and one is mastered through a review.
  const loopsNode = await prisma.skillNode.findFirst({ where: { slug: "python-loops" } });
  if (loopsNode) {
    const fortyDaysAgo = new Date(Date.now() - 40 * 86_400_000);
    await prisma.userMasteryEvidence.updateMany({
      where: { userId: user.id, conceptId: loopsNode.id },
      data: { recordedAt: fortyDaysAgo },
    });
    await prisma.userSkillProgress.updateMany({
      where: { userId: user.id, skillNodeId: loopsNode.id },
      data: {
        status: "review_due",
        lastEvidenceAt: fortyDaysAgo,
        reviewDueAt: new Date(Date.now() - 10 * 86_400_000),
      },
    });
  }

  const varsNode = await prisma.skillNode.findFirst({ where: { slug: "python-variables" } });
  if (varsNode) {
    const sixtyDaysAgo = new Date(Date.now() - 60 * 86_400_000);
    await prisma.userMasteryEvidence.updateMany({
      where: { userId: user.id, conceptId: varsNode.id },
      data: { recordedAt: sixtyDaysAgo },
    });
    await prisma.userSkillProgress.updateMany({
      where: { userId: user.id, skillNodeId: varsNode.id },
      data: {
        status: "mastered",
        tier: "MASTERED",
        lastEvidenceAt: new Date(Date.now() - 5 * 86_400_000),
        reviewDueAt: new Date(Date.now() + 16 * 86_400_000),
        completedAt: new Date(Date.now() - 5 * 86_400_000),
      },
    });
  }

  const profile = await prisma.userGameProfile.findUnique({ where: { userId: user.id } });
  const [nodes, mastered] = await Promise.all([
    prisma.userSkillProgress.count({ where: { userId: user.id } }),
    prisma.userSkillProgress.count({ where: { userId: user.id, tier: "MASTERED" } }),
  ]);

  console.log(
    `Demo learner ready: ${EMAIL} / ${PASSWORD} · level ${profile?.level} · ${profile?.totalXP} XP · ${nodes} nodes (${mastered} mastered)`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
