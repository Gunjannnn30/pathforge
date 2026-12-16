import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth";
import { prisma } from "@/lib/prisma";
import { getNodeView } from "@/server/services/world";
import { regionColors, STATE_STYLE } from "@/lib/visuals";
import { Markdown } from "@/components/game/markdown";
import {
  CheckRunner,
  DungeonPanel,
  LessonReader,
  ReviewRunner,
  type ClientAssessment,
} from "@/components/game/activity";

export const metadata = { title: "Topic — Pathforge" };

const EVIDENCE_LABEL: Record<string, string> = {
  LESSON_COMPLETION: "Lesson studied",
  COMPREHENSION_CHECK: "Comprehension check passed",
  TOPIC_ASSESSMENT: "Topic assessment passed",
  PRACTICE_EXERCISE: "Practice exercise completed",
  REVIEW_SESSION: "Review recalled",
  PROJECT_MILESTONE: "Project milestone",
  BOSS_ASSESSMENT: "Boss encounter cleared",
  CHALLENGE_COMPLETION: "Dungeon cleared",
};

export default async function TopicPage({
  params,
  searchParams,
}: {
  params: Promise<{ topicId: string }>;
  searchParams: Promise<{ review?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/auth/login");

  const { topicId } = await params;
  const { review } = await searchParams;

  const view = await getNodeView(user.id, topicId);
  if (!view) notFound();

  const { node, territory, region, evidence, ladder } = view;
  const colors = regionColors(region.slug);
  const style = STATE_STYLE[node.state];

  const [lessons, assessments, challenges] = await Promise.all([
    prisma.lesson.findMany({
      where: { skillNodeId: topicId, isPublished: true },
      orderBy: { order: "asc" },
    }),
    prisma.assessment.findMany({
      where: { skillNodeId: topicId, isPublished: true },
      orderBy: { order: "asc" },
      include: {
        questions: {
          orderBy: { order: "asc" },
          select: { id: true, type: true, prompt: true, options: true, points: true },
        },
      },
    }),
    prisma.challenge.findMany({
      where: { roadmapId: territory.id, isPublished: true },
      orderBy: { order: "asc" },
      select: {
        id: true,
        title: true,
        description: true,
        story: true,
        difficulty: true,
        xpReward: true,
        tasks: true,
        hints: true,
        relatedConcepts: true,
      },
    }),
  ]);

  const completions = await prisma.lessonCompletion.findMany({
    where: { userId: user.id, lessonId: { in: lessons.map((l) => l.id) } },
    select: { lessonId: true },
  });

  const completedLessons = new Set(completions.map((c) => c.lessonId));
  const relatedChallenges = challenges.filter((challenge) => {
    const concepts = Array.isArray(challenge.relatedConcepts)
      ? (challenge.relatedConcepts as unknown[]).map(String)
      : [];
    return concepts.includes(node.slug) || concepts.includes(node.id);
  });

  const assessment = assessments[0];
  const assessmentPayload: ClientAssessment | null = assessment
    ? {
        id: assessment.id,
        title: assessment.title,
        description: assessment.description,
        passingScore: assessment.passingScore,
        isBoss: false,
        rubric: assessment.rubric,
        questions: assessment.questions,
      }
    : null;

  const reviewDue = node.state === "review_due" || review === "1";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
        <Link href="/world" className="hover:text-foreground">World</Link>
        <span>/</span>
        <span style={{ color: colors.text }}>{region.title}</span>
        <span>/</span>
        <Link href={`/world/roadmaps/${territory.id}`} className="hover:text-foreground">
          {territory.title}
        </Link>
      </div>

      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">
              {node.title}
            </h1>
            <span className={`rounded-full border px-2 py-0.5 text-[10px] ${style.chip}`}>{style.label}</span>
            <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] text-muted-foreground">
              {node.difficulty.toLowerCase()}
            </span>
          </div>
          <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-muted-foreground">
            {node.explanation ?? "No description yet."}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3 text-[11px] text-muted-foreground">
          <span className="numeric">+{node.xpReward} XP node</span>
          <span className="h-3 w-px bg-white/10" />
          <span className="numeric">{node.evidenceCount} evidence records</span>
        </div>
      </header>

      {reviewDue && (
        <section className="space-y-2">
          <div className="panel border-orange-300/25 bg-orange-400/[0.06] p-4">
            <div className="eyebrow text-orange-200">Spaced review</div>
            <p className="mt-1 text-[12.5px] leading-relaxed text-foreground/85">
              You demonstrated this topic earlier. Recall it once more and it becomes mastered — a review is a
              nudge, not a test you can fail.
            </p>
          </div>
          <ReviewRunner
            skillNodeId={node.id}
            title={node.title}
            tier={node.tier}
            dueLabel={
              node.reviewDueAt
                ? `Window opened ${new Date(node.reviewDueAt).toLocaleDateString()}`
                : "Ready to recall"
            }
            assessment={assessmentPayload}
          />
        </section>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-4">
          {lessons.map((lesson) => (
            <LessonReader
              key={lesson.id}
              lessonId={lesson.id}
              title={lesson.title}
              completed={completedLessons.has(lesson.id)}
            >
              <Markdown source={lesson.body} />
            </LessonReader>
          ))}

          {assessmentPayload ? (
            <CheckRunner assessment={assessmentPayload} nodeTitle={node.title} />
          ) : (
            <div className="panel p-5 text-[12.5px] text-muted-foreground">
              This node has no comprehension check yet. Practice and project evidence still move it forward.
            </div>
          )}

          {relatedChallenges.map((challenge) => (
            <DungeonPanel key={challenge.id} challenge={challenge} />
          ))}
        </div>

        <aside className="space-y-3">
          <section className="panel p-4">
            <div className="eyebrow">Mastery ladder</div>
            <ol className="mt-3 space-y-2.5">
              {ladder.map((step) => (
                <li key={step.tier} className="flex gap-2.5">
                  <span
                    className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border text-[8px] ${
                      step.reached
                        ? "border-[hsl(45_96%_66%/0.6)] bg-[hsl(45_96%_66%/0.2)] text-[hsl(45_96%_78%)]"
                        : "border-white/15 text-transparent"
                    }`}
                  >
                    ✓
                  </span>
                  <div className="min-w-0">
                    <div className={`text-[12px] font-medium ${step.reached ? "text-foreground" : "text-muted-foreground"}`}>
                      {step.label}
                    </div>
                    <div className="text-[10.5px] leading-relaxed text-muted-foreground">{step.requires}</div>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="panel p-4">
            <div className="eyebrow">Evidence</div>
            {evidence.length > 0 ? (
              <ul className="mt-2.5 space-y-2">
                {evidence.slice(0, 6).map((item) => (
                  <li key={item.id} className="text-[11px] leading-relaxed text-muted-foreground">
                    <span className="text-foreground/85">{EVIDENCE_LABEL[item.evidenceType] ?? item.evidenceType}</span>
                    {" · "}
                    {item.tier.toLowerCase()} · {new Date(item.recordedAt).toLocaleDateString()}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[11.5px] leading-relaxed text-muted-foreground">
                No evidence yet. Studying the lesson records the first piece.
              </p>
            )}
          </section>

          <section className="panel p-4">
            <div className="eyebrow">Prerequisites</div>
            {node.prerequisites.length > 0 ? (
              <ul className="mt-2.5 space-y-2">
                {node.prerequisites.map((prereq) => (
                  <li key={prereq.skillNodeId} className="flex items-center justify-between gap-2 text-[11.5px]">
                    <Link href={`/topics/${prereq.skillNodeId}`} className="truncate text-foreground/85 hover:text-foreground">
                      {prereq.title}
                    </Link>
                    <span className={`shrink-0 text-[10px] ${prereq.met ? "text-emerald-300" : "text-orange-300"}`}>
                      {prereq.met ? "met" : `needs ${prereq.requiredTier.toLowerCase()}`}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[11.5px] text-muted-foreground">Open from the start.</p>
            )}
          </section>

          <section className="panel p-4">
            <div className="eyebrow">What this unlocks</div>
            <p className="mt-2 text-[11.5px] leading-relaxed text-muted-foreground">
              Demonstrated nodes open the topics that depend on them. Mastered nodes count toward the territory's
              completion treatment on the map.
            </p>
            <Link
              href={`/world/roadmaps/${territory.id}`}
              className="mt-2 inline-flex text-[11.5px] text-[hsl(196_90%_74%)] hover:text-[hsl(196_90%_84%)]"
            >
              Back to {territory.title} →
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
