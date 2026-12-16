/**
 * Quest system: converts learning goals into actionable missions.
 *
 * Objectives are stored as structured JSON on `QuestDefinition` and progress is
 * only ever advanced by validated learning events on the server. A quest
 * objective with an empty target means "any concept" (used by daily quests).
 */

import { prisma } from "@/lib/prisma";
import { notFound } from "@/lib/errors";
import { awardXP } from "./reward";

export type QuestType = "DAILY" | "WEEKLY" | "ROADMAP" | "PERSONALIZED";
export type QuestStatus = "ACTIVE" | "COMPLETED" | "DISMISSED" | "EXPIRED";

export type ObjectiveKind =
  | "lesson"
  | "assessment"
  | "challenge"
  | "milestone"
  | "review"
  | "roadmap"
  | "boss";

export interface QuestObjective {
  kind: ObjectiveKind;
  target: string; // skill node id or slug; "" means any
  count: number;
  conceptId?: string;
}

export interface QuestObjectiveProgress {
  kind: string;
  target: string;
  count: number;
  current: number;
  completed: boolean;
}

export interface QuestWithProgress {
  id: string;
  slug: string;
  title: string;
  description: string;
  questType: QuestType;
  rewardXp: number;
  status: QuestStatus;
  progress: QuestObjectiveProgress[];
  startedAt: Date;
  completedAt: Date | null;
  expiresAt: Date | null;
  reason?: string;
}

export interface QuestSignal {
  kind: ObjectiveKind;
  targetId?: string | null;
  targetSlug?: string | null;
}

function localDateString(at: Date, timezone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(at);
  const get = (name: string) => parts.find((p) => p.type === name)?.value ?? "01";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

/** ISO week key, e.g. 2026-W51, in the learner's timezone. */
function weekKey(at: Date, timezone: string): string {
  const local = new Date(`${localDateString(at, timezone)}T00:00:00Z`);
  const day = local.getUTCDay() || 7;
  local.setUTCDate(local.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(local.getUTCFullYear(), 0, 1));
  const week = Math.ceil(
    ((local.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7,
  );
  return `${local.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

function endOfLocalDay(at: Date, timezone: string): Date {
  const today = localDateString(at, timezone);
  const tomorrow = new Date(`${today}T00:00:00Z`);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  return tomorrow;
}

async function buildQuestWithProgress(
  uq: import("@prisma/client").UserQuest & {
    quest: import("@prisma/client").QuestDefinition;
  },
): Promise<QuestWithProgress> {
  const objectives = (uq.quest.objectives as unknown as QuestObjective[]) ?? [];
  const progressData = (uq.progressData as Record<string, number>) ?? {};

  const objectiveProgress = objectives.map((obj) => {
    const key = `${obj.kind}:${obj.target}`;
    const current = progressData[key] ?? 0;
    return {
      kind: obj.kind,
      target: obj.target,
      count: obj.count,
      current: Math.min(current, obj.count),
      completed: current >= obj.count,
    };
  });

  return {
    id: uq.id,
    slug: uq.quest.slug,
    title: uq.quest.title,
    description: uq.quest.description,
    questType: uq.quest.questType as QuestType,
    rewardXp: uq.quest.rewardXp,
    status: uq.status as QuestStatus,
    progress: objectiveProgress,
    startedAt: uq.startedAt,
    completedAt: uq.completedAt,
    expiresAt: uq.expiresAt,
    reason: uq.quest.description,
  };
}

export async function listUserQuests(
  userId: string,
  opts: { roadmapId?: string; includeDismissed?: boolean } = {},
): Promise<QuestWithProgress[]> {
  const { roadmapId, includeDismissed = false } = opts;

  const userQuests = await prisma.userQuest.findMany({
    where: {
      userId,
      status: includeDismissed
        ? undefined
        : { in: ["ACTIVE", "COMPLETED"] as QuestStatus[] },
      ...(roadmapId ? { quest: { roadmapId } } : {}),
    },
    include: { quest: true },
    orderBy: [{ startedAt: "desc" }],
  });

  return Promise.all(userQuests.map((uq) => buildQuestWithProgress(uq)));
}

/**
 * Activate the daily (and weekly) quest instances that are due for this
 * learner. Idempotent per period: one instance per definition per day/week.
 */
export async function ensureRotatingQuests(userId: string, at = new Date()) {
  const profile = await prisma.userGameProfile.findUnique({
    where: { userId },
    select: { timezone: true },
  });
  const timezone = profile?.timezone ?? "UTC";

  const [dailyDefs, weeklyDefs] = await Promise.all([
    prisma.questDefinition.findMany({
      where: { questType: "DAILY", isActive: true, roadmapId: null },
    }),
    prisma.questDefinition.findMany({
      where: { questType: "WEEKLY", isActive: true, roadmapId: null },
    }),
  ]);

  const dayKey = localDateString(at, timezone);
  const week = weekKey(at, timezone);

  for (const [defs, periodKey, expiresAt] of [
    [dailyDefs, dayKey, endOfLocalDay(at, timezone)] as const,
    [weeklyDefs, week, null] as const,
  ]) {
    for (const definition of defs) {
      // One instance per definition per period: the compound unique key makes
      // this idempotent without relying on a failed insert.
      await prisma.userQuest.upsert({
        where: {
          userId_questId_periodKey: {
            userId,
            questId: definition.id,
            periodKey,
          },
        },
        create: {
          userId,
          questId: definition.id,
          status: "ACTIVE",
          progressData: {},
          startedAt: at,
          expiresAt,
          periodKey,
        },
        update: {},
      });
    }
  }

  // Retire instances whose window has closed without completion.
  await prisma.userQuest.updateMany({
    where: { userId, status: "ACTIVE", expiresAt: { lt: at } },
    data: { status: "EXPIRED" },
  });
}

export async function activateRoadmapQuests(userId: string, roadmapId: string) {
  const quests = await prisma.questDefinition.findMany({
    where: { roadmapId, isActive: true },
  });

  const activated: import("@prisma/client").UserQuest[] = [];
  for (const q of quests) {
    const existing = await prisma.userQuest.findFirst({
      where: { userId, questId: q.id, periodKey: null },
    });
    if (existing) {
      activated.push(existing);
      continue;
    }
    try {
      const created = await prisma.userQuest.create({
        data: {
          userId,
          questId: q.id,
          status: "ACTIVE",
          progressData: {},
          startedAt: new Date(),
          expiresAt: q.expiresAt,
        },
      });
      activated.push(created);
    } catch {
      // Raced with another activation; ignore.
    }
  }
  return activated;
}

function objectiveMatches(obj: QuestObjective, signal: QuestSignal): boolean {
  if (obj.kind !== signal.kind) return false;
  if (!obj.target) return true; // "" = any concept
  if (signal.targetId && obj.target === signal.targetId) return true;
  if (signal.targetSlug && obj.target === signal.targetSlug) return true;
  return false;
}

/**
 * Advance every active quest whose objectives match a validated learning
 * event. Returns the quests that changed and the ones that just completed.
 */
export async function advanceQuests(userId: string, signal: QuestSignal) {
  const active = await prisma.userQuest.findMany({
    where: { userId, status: "ACTIVE" },
    include: { quest: true },
  });

  const updated: QuestWithProgress[] = [];
  const completed: QuestWithProgress[] = [];

  for (const uq of active) {
    const objectives = (uq.quest.objectives as unknown as QuestObjective[]) ?? [];
    const matching = objectives.filter((o) => objectiveMatches(o, signal));
    if (matching.length === 0) continue;

    const progressData = (uq.progressData as Record<string, number>) ?? {};
    let changed = false;
    for (const objective of matching) {
      const key = `${objective.kind}:${objective.target}`;
      const current = progressData[key] ?? 0;
      if (current >= objective.count) continue;
      progressData[key] = current + 1;
      changed = true;
    }
    if (!changed) continue;

    const allComplete = objectives.every((o) => {
      const key = `${o.kind}:${o.target}`;
      return (progressData[key] ?? 0) >= o.count;
    });

    const saved = await prisma.userQuest.update({
      where: { id: uq.id },
      data: {
        progressData,
        ...(allComplete ? { status: "COMPLETED", completedAt: new Date() } : {}),
      },
      include: { quest: true },
    });

    if (allComplete) {
      await awardXP({
        userId,
        eventType: "quest_complete",
        eventId: `quest-${saved.id}`,
        reason: `Completed quest: ${saved.quest.title}`,
        questId: saved.id,
      });
    }

    const view = await buildQuestWithProgress(saved);
    updated.push(view);
    if (allComplete) completed.push(view);
  }

  return { updated, completed };
}

export async function dismissUserQuest(userId: string, questId: string) {
  const quest = await prisma.userQuest.findFirst({
    where: { id: questId, userId },
    select: { id: true },
  });
  if (!quest) throw notFound("Quest not found.");
  return prisma.userQuest.update({
    where: { id: questId },
    data: { status: "DISMISSED" },
    select: { id: true, status: true },
  });
}

/**
 * A personalized recommendation built from the learner's own evidence:
 * a due review first, then the next available node in an active roadmap.
 */
export async function recommendPersonalizedQuest(userId: string) {
  const { getReviewQueue } = await import("./mastery");
  const queue = await getReviewQueue(userId, 1);
  if (queue.length > 0) {
    const due = queue[0]!;
    return {
      skillNodeId: due.skillNodeId,
      title: `Review: ${due.title}`,
      description: `Your evidence for "${due.title}" is ready to be refreshed. A short review keeps it solid.`,
      reason: "Spaced review",
      href: `/topics/${due.skillNodeId}?review=1`,
    };
  }

  const inProgress = await prisma.userSkillProgress.findFirst({
    where: { userId, status: { in: ["in_progress", "practiced", "discovered"] } },
    orderBy: { updatedAt: "desc" },
    include: { skillNode: { select: { id: true, title: true, roadmapId: true } } },
  });

  if (inProgress) {
    return {
      skillNodeId: inProgress.skillNodeId,
      title: `Continue: ${inProgress.skillNode.title}`,
      description: `You are partway through "${inProgress.skillNode.title}". The next activity moves it forward.`,
      reason: "In progress",
      href: `/topics/${inProgress.skillNodeId}`,
    };
  }

  return null;
}
