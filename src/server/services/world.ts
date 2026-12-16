/**
 * The Pathforge world: regions, territories, locations, and nodes.
 *
 * The world is not a separate game. It is a projection of the real learning
 * content (domains → roadmaps → topic groups → skill nodes) plus each learner's
 * evidence, so every visual state on the map maps back to something they did
 * or can do next.
 *
 * Node states:
 *   unknown      prerequisites not met, nothing studied yet
 *   available    prerequisites met, ready to begin
 *   discovered   lesson opened/studied, no check passed yet
 *   in_progress  comprehension check passed, practice still to come
 *   practiced    a practice exercise or dungeon is complete
 *   demonstrated a demanding assessment, boss, or milestone is passed
 *   mastered     demonstrated, then retained through a spaced review
 *   review_due   retention window has opened (calm prompt, never a penalty)
 */

import { prisma } from "@/lib/prisma";
import {
  MASTERY_TIER_ORDER,
  MASTERY_LADDER,
  type MasteryTier,
} from "./mastery";

export type NodeState =
  | "unknown"
  | "available"
  | "discovered"
  | "in_progress"
  | "practiced"
  | "demonstrated"
  | "mastered"
  | "review_due";

export type AreaState =
  | "unexplored"
  | "available"
  | "in_progress"
  | "completed"
  | "mastered"
  | "review_due";

export const NODE_STATE_COPY: Record<NodeState, { label: string; hint: string }> = {
  unknown: {
    label: "Unexplored",
    hint: "Locked by a prerequisite. Inspect what it needs.",
  },
  available: {
    label: "Available",
    hint: "Open to begin right now.",
  },
  discovered: {
    label: "Discovered",
    hint: "You have studied the lesson. Pass the check to go deeper.",
  },
  in_progress: {
    label: "In progress",
    hint: "You understand the basics. Practice will make it stick.",
  },
  practiced: {
    label: "Practiced",
    hint: "You have done the work. A demanding assessment proves it.",
  },
  demonstrated: {
    label: "Demonstrated",
    hint: "Proven under assessment. Keep it warm with a review.",
  },
  mastered: {
    label: "Mastered",
    hint: "Retained over time. This node is complete.",
  },
  review_due: {
    label: "Review due",
    hint: "A gentle nudge: revisit this to keep the knowledge.",
  },
};

export const AREA_STATE_COPY: Record<AreaState, string> = {
  unexplored: "Unexplored",
  available: "Available",
  in_progress: "In progress",
  completed: "Completed",
  mastered: "Mastered",
  review_due: "Review due",
};

export interface PrerequisiteView {
  skillNodeId: string;
  title: string;
  requiredTier: MasteryTier;
  currentTier: MasteryTier;
  met: boolean;
}

export interface NodeView {
  id: string;
  slug: string;
  title: string;
  explanation: string | null;
  difficulty: string;
  order: number;
  xpReward: number;
  state: NodeState;
  tier: MasteryTier;
  reviewDueAt: Date | null;
  lastEvidenceAt: Date | null;
  evidenceCount: number;
  lessonCount: number;
  completedLessons: number;
  assessmentCount: number;
  bossCount: number;
  challengeCount: number;
  prerequisites: PrerequisiteView[];
  groupId: string | null;
}

export interface LocationView {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  theme: string;
  order: number;
  state: AreaState;
  progressPct: number;
  nodes: NodeView[];
}

export interface TerritoryView {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  role: string | null;
  difficulty: string;
  order: number;
  state: AreaState;
  progressPct: number;
  nodeCount: number;
  masteredCount: number;
  demonstratedCount: number;
  reviewDueCount: number;
  enrolled: boolean;
  completedAt: Date | null;
  bossCount: number;
  locations: LocationView[];
  nodes: NodeView[];
}

export interface RegionView {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  color: string;
  theme: string;
  icon: string;
  order: number;
  unlockLevel: number;
  unlocked: boolean;
  state: AreaState;
  progressPct: number;
  territories: TerritoryView[];
}

export interface WorldView {
  regions: RegionView[];
  totals: {
    regions: number;
    territories: number;
    nodes: number;
    mastered: number;
    demonstrated: number;
    reviewDue: number;
    unlockedRegions: number;
  };
}

function areaStateFromNodes(
  nodes: Array<Pick<NodeView, "state" | "tier">>,
  unlocked: boolean,
): AreaState {
  if (nodes.length === 0) return unlocked ? "available" : "unexplored";
  if (nodes.some((n) => n.state === "review_due")) return "review_due";
  if (nodes.every((n) => n.state === "mastered")) return "mastered";
  if (nodes.every((n) => MASTERY_TIER_ORDER[n.tier] >= MASTERY_TIER_ORDER.DEMONSTRATED)) {
    return "completed";
  }
  if (nodes.some((n) => MASTERY_TIER_ORDER[n.tier] > MASTERY_TIER_ORDER.DISCOVERED)) {
    return "in_progress";
  }
  if (nodes.some((n) => n.state === "available" || n.state === "discovered")) {
    return "available";
  }
  return unlocked ? "available" : "unexplored";
}

function progressPctForNodes(nodes: NodeView[]): number {
  if (nodes.length === 0) return 0;
  // Progress counts demonstrated mastery as the milestone, and gives partial
  // credit for the earlier tiers so the map moves from the first lesson.
  const points = nodes.reduce(
    (sum, n) => sum + Math.min(MASTERY_TIER_ORDER[n.tier], MASTERY_TIER_ORDER.DEMONSTRATED),
    0,
  );
  const max = nodes.length * MASTERY_TIER_ORDER.DEMONSTRATED;
  return Math.round((points / max) * 100);
}

/**
 * Build the whole world for one learner. Content is read once, then joined
 * with progress and evidence in memory.
 */
export async function getWorld(userId: string): Promise<WorldView> {
  const [profile, domains, nodes, prerequisites, progressRows, evidenceRows, completions, enrollments] =
    await Promise.all([
      prisma.userGameProfile.findUnique({
        where: { userId },
        select: { level: true },
      }),
      prisma.learningDomain.findMany({
        where: { isPublished: true },
        orderBy: { order: "asc" },
        include: {
          roadmaps: {
            where: { isPublished: true },
            orderBy: { order: "asc" },
            include: {
              topicGroups: { orderBy: { order: "asc" } },
              assessments: { where: { isPublished: true }, select: { id: true, isBoss: true, skillNodeId: true } },
            },
          },
        },
      }),
      prisma.skillNode.findMany({
        where: { isPublished: true },
        orderBy: { order: "asc" },
        select: {
          id: true,
          slug: true,
          title: true,
          explanation: true,
          difficulty: true,
          order: true,
          xpReward: true,
          roadmapId: true,
          groupId: true,
          _count: { select: { lessons: true, assessments: true } },
        },
      }),
      prisma.skillNodePrerequisite.findMany({
        select: {
          skillNodeId: true,
          prerequisiteId: true,
          requiredTier: true,
          prerequisite: { select: { title: true } },
        },
      }),
      prisma.userSkillProgress.findMany({
        where: { userId },
        select: {
          skillNodeId: true,
          tier: true,
          status: true,
          reviewDueAt: true,
          lastEvidenceAt: true,
        },
      }),
      prisma.userMasteryEvidence.groupBy({
        by: ["conceptId"],
        where: { userId },
        _count: { conceptId: true },
      }),
      prisma.lessonCompletion.findMany({
        where: { userId },
        select: { lessonId: true },
      }),
      prisma.roadmapEnrollment.findMany({
        where: { userId },
        select: { roadmapId: true, completedAt: true, progress: true },
      }),
    ]);

  const level = profile?.level ?? 1;
  const progressByNode = new Map(progressRows.map((p) => [p.skillNodeId, p]));
  const evidenceCountByNode = new Map(
    evidenceRows.map((e) => [e.conceptId, e._count.conceptId]),
  );
  const completedLessonIds = new Set(completions.map((c) => c.lessonId));
  const enrollmentByRoadmap = new Map(enrollments.map((e) => [e.roadmapId, e]));

  const lessonsByNode = await prisma.lesson.findMany({
    where: { isPublished: true },
    select: { id: true, skillNodeId: true },
  });
  const lessonsPerNode = new Map<string, { total: number; done: number }>();
  for (const lesson of lessonsByNode) {
    const entry = lessonsPerNode.get(lesson.skillNodeId) ?? { total: 0, done: 0 };
    entry.total += 1;
    if (completedLessonIds.has(lesson.id)) entry.done += 1;
    lessonsPerNode.set(lesson.skillNodeId, entry);
  }

  const prerequisitesByNode = new Map<string, typeof prerequisites>();
  for (const p of prerequisites) {
    const list = prerequisitesByNode.get(p.skillNodeId) ?? [];
    list.push(p);
    prerequisitesByNode.set(p.skillNodeId, list);
  }

  const bossByRoadmap = new Map<string, number>();
  const assessmentsByNode = new Map<string, { total: number; boss: number }>();
  for (const domain of domains) {
    for (const roadmap of domain.roadmaps) {
      bossByRoadmap.set(
        roadmap.id,
        roadmap.assessments.filter((a) => a.isBoss).length,
      );
    }
  }
  for (const node of nodes) {
    assessmentsByNode.set(node.id, {
      total: node._count.assessments,
      boss: 0,
    });
  }

  const nodesByRoadmap = new Map<string, typeof nodes>();
  for (const node of nodes) {
    const list = nodesByRoadmap.get(node.roadmapId) ?? [];
    list.push(node);
    nodesByRoadmap.set(node.roadmapId, list);
  }

  const tierOf = (nodeId: string): MasteryTier =>
    (progressByNode.get(nodeId)?.tier as MasteryTier | undefined) ?? "DISCOVERED";

  const nodeViews = new Map<string, NodeView>();

  for (const node of nodes) {
    const progress = progressByNode.get(node.id);
    const tier = tierOf(node.id);
    const prereqRows = prerequisitesByNode.get(node.id) ?? [];

    const prereqViews: PrerequisiteView[] = prereqRows.map((p) => {
      const currentTier = tierOf(p.prerequisiteId);
      return {
        skillNodeId: p.prerequisiteId,
        title: p.prerequisite.title,
        requiredTier: p.requiredTier as MasteryTier,
        currentTier,
        met:
          MASTERY_TIER_ORDER[currentTier] >= MASTERY_TIER_ORDER[p.requiredTier as MasteryTier],
      };
    });

    const prereqMet = prereqViews.every((p) => p.met);
    const reviewDueAt = progress?.reviewDueAt ?? null;
    const reviewDue = reviewDueAt ? reviewDueAt.getTime() <= Date.now() : false;
    const hasEvidence = (evidenceCountByNode.get(node.id) ?? 0) > 0;

    let state: NodeState;
    if (!prereqMet && !hasEvidence) state = "unknown";
    else if (reviewDue) state = "review_due";
    else if (tier === "MASTERED") state = "mastered";
    else if (tier === "DEMONSTRATED") state = "demonstrated";
    else if (tier === "PRACTICED") state = "practiced";
    else if (tier === "UNDERSTOOD") state = "in_progress";
    else if (hasEvidence) state = "discovered";
    else state = "available";

    const lessonStats = lessonsPerNode.get(node.id) ?? { total: 0, done: 0 };
    const assessmentStats = assessmentsByNode.get(node.id) ?? { total: 0, boss: 0 };

    nodeViews.set(node.id, {
      id: node.id,
      slug: node.slug,
      title: node.title,
      explanation: node.explanation,
      difficulty: node.difficulty,
      order: node.order,
      xpReward: node.xpReward,
      state,
      tier,
      reviewDueAt,
      lastEvidenceAt: progress?.lastEvidenceAt ?? null,
      evidenceCount: evidenceCountByNode.get(node.id) ?? 0,
      lessonCount: lessonStats.total,
      completedLessons: lessonStats.done,
      assessmentCount: assessmentStats.total,
      bossCount: assessmentStats.boss,
      challengeCount: 0,
      prerequisites: prereqViews,
      groupId: node.groupId,
    });
  }

  const regions: RegionView[] = domains.map((domain) => {
    const unlocked = level >= domain.unlockLevel;

    const territories: TerritoryView[] = domain.roadmaps.map((roadmap) => {
      const roadmapNodes = (nodesByRoadmap.get(roadmap.id) ?? [])
        .map((n) => nodeViews.get(n.id)!)
        .filter(Boolean);

      const locations: LocationView[] = roadmap.topicGroups.map((group) => {
        const groupNodes = roadmapNodes
          .filter((n) => n.groupId === group.id)
          .sort((a, b) => a.order - b.order);
        return {
          id: group.id,
          slug: group.slug,
          title: group.title,
          description: group.description,
          theme: group.theme,
          order: group.order,
          state: areaStateFromNodes(groupNodes, unlocked),
          progressPct: progressPctForNodes(groupNodes),
          nodes: groupNodes,
        };
      });

      const ungrouped = roadmapNodes.filter((n) => !n.groupId);
      if (ungrouped.length > 0) {
        locations.push({
          id: `${roadmap.id}-ungrouped`,
          slug: "field-notes",
          title: "Field Notes",
          description: "Topics not yet placed in a location.",
          theme: "signal",
          order: 999,
          state: areaStateFromNodes(ungrouped, unlocked),
          progressPct: progressPctForNodes(ungrouped),
          nodes: ungrouped,
        });
      }

      const enrollment = enrollmentByRoadmap.get(roadmap.id);

      return {
        id: roadmap.id,
        slug: roadmap.slug,
        title: roadmap.title,
        description: roadmap.description,
        role: roadmap.role,
        difficulty: roadmap.difficulty,
        order: roadmap.order,
        state: areaStateFromNodes(roadmapNodes, unlocked),
        progressPct: progressPctForNodes(roadmapNodes),
        nodeCount: roadmapNodes.length,
        masteredCount: roadmapNodes.filter((n) => n.tier === "MASTERED").length,
        demonstratedCount: roadmapNodes.filter(
          (n) => MASTERY_TIER_ORDER[n.tier] >= MASTERY_TIER_ORDER.DEMONSTRATED,
        ).length,
        reviewDueCount: roadmapNodes.filter((n) => n.state === "review_due").length,
        enrolled: !!enrollment,
        completedAt: enrollment?.completedAt ?? null,
        bossCount: bossByRoadmap.get(roadmap.id) ?? 0,
        locations,
        nodes: roadmapNodes,
      };
    });

    const allNodes = territories.flatMap((t) => t.nodes);

    return {
      id: domain.id,
      slug: domain.slug,
      title: domain.title,
      description: domain.description,
      color: domain.color,
      theme: domain.theme,
      icon: domain.icon,
      order: domain.order,
      unlockLevel: domain.unlockLevel,
      unlocked,
      state: unlocked ? areaStateFromNodes(allNodes, true) : "unexplored",
      progressPct: progressPctForNodes(allNodes),
      territories,
    };
  });

  const allNodeViews = [...nodeViews.values()];

  return {
    regions,
    totals: {
      regions: regions.length,
      territories: regions.reduce((sum, r) => sum + r.territories.length, 0),
      nodes: allNodeViews.length,
      mastered: allNodeViews.filter((n) => n.tier === "MASTERED").length,
      demonstrated: allNodeViews.filter(
        (n) => MASTERY_TIER_ORDER[n.tier] >= MASTERY_TIER_ORDER.DEMONSTRATED,
      ).length,
      reviewDue: allNodeViews.filter((n) => n.state === "review_due").length,
      unlockedRegions: regions.filter((r) => r.unlocked).length,
    },
  };
}

/** One territory, fully expanded: locations, nodes, and their next actions. */
export async function getTerritory(userId: string, roadmapId: string) {
  const world = await getWorld(userId);
  for (const region of world.regions) {
    for (const territory of region.territories) {
      if (territory.id === roadmapId) {
        return { region, territory };
      }
    }
  }
  return null;
}

/**
 * A single node as the learner sees it: mastery ladder with the evidence
 * behind it, prerequisites, and the activities that move it forward.
 */
export async function getNodeView(userId: string, skillNodeId: string) {
  const world = await getWorld(userId);
  for (const region of world.regions) {
    for (const territory of region.territories) {
      for (const node of territory.nodes) {
        if (node.id === skillNodeId) {
          const evidence = await prisma.userMasteryEvidence.findMany({
            where: { userId, conceptId: skillNodeId },
            orderBy: { recordedAt: "desc" },
            take: 20,
          });
          const ladder = MASTERY_LADDER.map((step) => ({
            ...step,
            reached:
              MASTERY_TIER_ORDER[node.tier] >= MASTERY_TIER_ORDER[step.tier],
          }));
          return { region, territory, node, evidence, ladder };
        }
      }
    }
  }
  return null;
}

/** Nodes with an open review window, across the whole world. */
export async function getReviewQueue(userId: string, limit = 12) {
  const { getReviewQueue: queue } = await import("./mastery");
  return queue(userId, limit);
}
