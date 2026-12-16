import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth";
import { prisma } from "@/lib/prisma";
import { getTerritory } from "@/server/services/world";
import { regionColors, STATE_STYLE, AREA_STYLE } from "@/lib/visuals";
import { PageHeader } from "@/components/shell/page-header";
import { CheckRunner, DungeonPanel, MilestoneButton, type ClientAssessment } from "@/components/game/activity";

export const metadata = { title: "Territory — Pathforge" };

const TIER_LABEL: Record<string, string> = {
  DISCOVERED: "Discovered",
  UNDERSTOOD: "Understood",
  PRACTICED: "Practiced",
  DEMONSTRATED: "Demonstrated",
  MASTERED: "Mastered",
};

export default async function TerritoryPage({
  params,
}: {
  params: Promise<{ roadmapId: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/auth/login");

  const { roadmapId } = await params;
  const result = await getTerritory(user.id, roadmapId);
  if (!result) notFound();

  const { region, territory } = result;
  const colors = regionColors(region.slug);

  const [boss, challenges, projects, enrollment] = await Promise.all([
    prisma.assessment.findFirst({
      where: { roadmapId, isBoss: true, isPublished: true },
      include: {
        questions: {
          orderBy: { order: "asc" },
          select: { id: true, type: true, prompt: true, options: true, points: true },
        },
      },
    }),
    prisma.challenge.findMany({
      where: { roadmapId, isPublished: true },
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
      },
    }),
    prisma.project.findMany({
      where: { roadmapId, isPublished: true },
      include: {
        milestones: { orderBy: { order: "asc" } },
      },
    }),
    prisma.roadmapEnrollment.findUnique({
      where: { userId_roadmapId: { userId: user.id, roadmapId } },
    }),
  ]);

  const milestoneCompletions = await prisma.projectMilestoneCompletion.findMany({
    where: {
      userId: user.id,
      milestoneId: { in: projects.flatMap((p) => p.milestones.map((m) => m.id)) },
    },
    select: { milestoneId: true },
  });
  const completedMilestones = new Set(milestoneCompletions.map((m) => m.milestoneId));

  const area = AREA_STYLE[territory.state];
  const bossPayload: ClientAssessment | null = boss
    ? {
        id: boss.id,
        title: boss.title,
        description: boss.description,
        passingScore: boss.passingScore,
        isBoss: true,
        rubric: boss.rubric,
        questions: boss.questions,
      }
    : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
        <Link href="/world" className="hover:text-foreground">World</Link>
        <span>/</span>
        <span style={{ color: colors.text }}>{region.title}</span>
      </div>

      <PageHeader
        eyebrow={`${region.title} · territory`}
        title={territory.title}
        description={territory.description}
        actions={
          <div className="flex items-center gap-2">
            <span className={`rounded-full border px-2.5 py-1 text-[10.5px] ${area.chip}`}>{area.label}</span>
            {!enrollment ? (
              <Link
                href={`/enroll/${territory.id}`}
                className="inline-flex items-center rounded-xl bg-[hsl(196_90%_58%)] px-3.5 py-2 text-[12px] font-semibold text-[hsl(240_40%_8%)] transition hover:brightness-110"
              >
                Enter territory
              </Link>
            ) : (
              <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[10.5px] text-muted-foreground">
                {enrollment.progress}% · enrolled
              </span>
            )}
          </div>
        }
      />

      <div className="panel p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4 text-[11.5px] text-muted-foreground">
            <span className="numeric">{territory.nodeCount} nodes</span>
            <span className="numeric">{territory.demonstratedCount} demonstrated</span>
            <span className="numeric">{territory.masteredCount} mastered</span>
            <span className="numeric">{territory.bossCount} boss</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-40 overflow-hidden rounded-full bg-white/[0.07]">
              <div
                className="h-full rounded-full"
                style={{ width: `${territory.progressPct}%`, background: `linear-gradient(90deg, ${colors.soft}, ${colors.core})` }}
              />
            </div>
            <span className="numeric text-[11px] text-muted-foreground">{territory.progressPct}%</span>
          </div>
        </div>
      </div>

      {/* Locations + skill tree */}
      <div className="space-y-4">
        {territory.locations.map((location) => {
          const locationArea = AREA_STYLE[location.state];
          return (
            <section key={location.id} className="panel p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-[15px] font-semibold text-foreground">{location.title}</h2>
                    <span className={`rounded-full border px-2 py-0.5 text-[9.5px] ${locationArea.chip}`}>
                      {locationArea.label}
                    </span>
                  </div>
                  {location.description && (
                    <p className="mt-0.5 text-[11.5px] text-muted-foreground">{location.description}</p>
                  )}
                </div>
                <span className="numeric text-[11px] text-muted-foreground">{location.progressPct}%</span>
              </div>

              <div className="mt-4 space-y-2">
                {location.nodes.map((node, index) => {
                  const style = STATE_STYLE[node.state];
                  const locked = node.state === "unknown";
                  return (
                    <div key={node.id} className="relative flex gap-3">
                      <div className="flex flex-col items-center pt-1">
                        <span
                          className="grid h-6 w-6 place-items-center rounded-full border text-[9px]"
                          style={{
                            borderColor: style.color,
                            background: node.state === "mastered" ? style.glow : "transparent",
                            color: style.color,
                          }}
                        >
                          {node.state === "mastered" ? "★" : index + 1}
                        </span>
                        {index < location.nodes.length - 1 && <span className="mt-1 h-full w-px bg-white/[0.08]" />}
                      </div>

                      <Link
                        href={`/topics/${node.id}`}
                        className="group mb-1 flex-1 rounded-xl border border-white/[0.06] bg-white/[0.015] p-3 transition hover:border-white/15 hover:bg-white/[0.03]"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-[13px] font-medium text-foreground">{node.title}</span>
                              <span className={`rounded-full border px-1.5 py-0.5 text-[9px] ${style.chip}`}>
                                {style.label}
                              </span>
                            </div>
                            <p className="mt-0.5 line-clamp-1 text-[11px] text-muted-foreground">
                              {node.explanation ?? "No description yet."}
                            </p>
                          </div>
                          <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
                            <span className="numeric">{TIER_LABEL[node.tier] ?? node.tier}</span>
                            <span className="numeric">+{node.xpReward} XP</span>
                          </div>
                        </div>

                        {locked && node.prerequisites.length > 0 && (
                          <div className="mt-2 rounded-lg border border-white/[0.06] bg-black/20 px-2 py-1.5 text-[10.5px] text-muted-foreground">
                            Needs:{" "}
                            {node.prerequisites
                              .map((p) => `${p.title} (${TIER_LABEL[p.requiredTier] ?? p.requiredTier})`)
                              .join(" · ")}
                          </div>
                        )}
                      </Link>
                    </div>
                  );
                })}
                {location.nodes.length === 0 && (
                  <p className="text-[11.5px] text-muted-foreground">No topics placed here yet.</p>
                )}
              </div>
            </section>
          );
        })}
      </div>

      {bossPayload && (
        <section>
          <h2 className="mb-2 font-display text-[15px] font-semibold text-foreground">Boss encounter</h2>
          <CheckRunner assessment={bossPayload} nodeTitle={territory.title} />
        </section>
      )}

      {challenges.length > 0 && (
        <section>
          <h2 className="mb-2 font-display text-[15px] font-semibold text-foreground">Dungeons</h2>
          <div className="grid gap-3 lg:grid-cols-2">
            {challenges.map((challenge) => (
              <DungeonPanel key={challenge.id} challenge={challenge} />
            ))}
          </div>
        </section>
      )}

      {projects.length > 0 && (
        <section>
          <h2 className="mb-2 font-display text-[15px] font-semibold text-foreground">Expeditions</h2>
          <div className="grid gap-3 lg:grid-cols-2">
            {projects.map((project) => (
              <div key={project.id} className="panel p-4">
                <div className="eyebrow">Project</div>
                <h3 className="mt-1 font-display text-[15px] font-semibold text-foreground">{project.title}</h3>
                <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">{project.description}</p>
                <div className="mt-3 space-y-2">
                  {project.milestones.map((milestone) => (
                    <MilestoneButton
                      key={milestone.id}
                      milestoneId={milestone.id}
                      title={milestone.title}
                      completed={completedMilestones.has(milestone.id)}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
