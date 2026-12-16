import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth";
import { prisma } from "@/lib/prisma";
import { getReviewQueue } from "@/server/services/mastery";
import { PageHeader } from "@/components/shell/page-header";
import { ReviewRunner, type ClientAssessment } from "@/components/game/activity";

export const metadata = { title: "Review — Pathforge" };

export default async function ReviewPage() {
  const user = await getSessionUser();
  if (!user) redirect("/auth/login");

  const queue = await getReviewQueue(user.id, 12);

  const assessments = await prisma.assessment.findMany({
    where: { skillNodeId: { in: queue.map((q) => q.skillNodeId) }, isPublished: true },
    include: {
      questions: {
        orderBy: { order: "asc" },
        select: { id: true, type: true, prompt: true, options: true, points: true },
      },
    },
  });
  const assessmentByNode = new Map<string, ClientAssessment>();
  for (const assessment of assessments) {
    if (!assessment.skillNodeId) continue;
    assessmentByNode.set(assessment.skillNodeId, {
      id: assessment.id,
      title: assessment.title,
      description: assessment.description,
      passingScore: assessment.passingScore,
      isBoss: false,
      rubric: assessment.rubric,
      questions: assessment.questions,
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Retention"
        title="Review queue"
        description="Demonstrated knowledge fades. These topics are ready for a short recall — completing one is what turns a demonstrated node into a mastered one."
      />

      {queue.length === 0 ? (
        <div className="panel p-6 text-[12.5px] leading-relaxed text-muted-foreground">
          Nothing is due. Topics you demonstrate return here after a few weeks, and mastery needs one successful
          review after that window opens.
        </div>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {queue.map((item) => (
            <ReviewRunner
              key={item.skillNodeId}
              skillNodeId={item.skillNodeId}
              title={item.title}
              tier={item.tier}
              dueLabel={`${item.roadmapTitle} · window opened ${new Date(item.reviewDueAt!).toLocaleDateString()}`}
              assessment={assessmentByNode.get(item.skillNodeId) ?? null}
            />
          ))}
        </div>
      )}
    </div>
  );
}
