import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth";
import {
  activateRoadmapQuests,
  ensureRotatingQuests,
  listUserQuests,
  recommendPersonalizedQuest,
} from "@/server/services/quest";
import { prisma } from "@/lib/prisma";
import { PageHeader } from "@/components/shell/page-header";
import { QuestCard } from "@/components/game/quest-card";
import { QuestDismiss } from "@/components/game/quest-dismiss";

export const metadata = { title: "Quests — Pathforge" };

export default async function QuestsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/auth/login");

  await ensureRotatingQuests(user.id);
  const enrollments = await prisma.roadmapEnrollment.findMany({
    where: { userId: user.id },
    select: { roadmapId: true },
  });
  for (const enrollment of enrollments) {
    await activateRoadmapQuests(user.id, enrollment.roadmapId);
  }

  const [quests, recommendation] = await Promise.all([
    listUserQuests(user.id),
    recommendPersonalizedQuest(user.id).catch(() => null),
  ]);

  const groups = [
    { key: "DAILY", label: "Daily", items: quests.filter((q) => q.questType === "DAILY") },
    { key: "WEEKLY", label: "Weekly", items: quests.filter((q) => q.questType === "WEEKLY") },
    { key: "ROADMAP", label: "Territory", items: quests.filter((q) => q.questType === "ROADMAP") },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Missions"
        title="Quests"
        description="Quests turn learning goals into specific actions. Progress only advances from validated learning events — never from opening a page."
      />

      {recommendation && (
        <section className="panel panel-lit p-5">
          <div className="eyebrow">Recommended for you</div>
          <h2 className="mt-1 font-display text-[17px] font-semibold text-foreground">{recommendation.title}</h2>
          <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-muted-foreground">
            {recommendation.description}
          </p>
          <a
            href={recommendation.href}
            className="mt-3 inline-flex items-center rounded-xl bg-[hsl(196_90%_58%)] px-3.5 py-2 text-[12px] font-semibold text-[hsl(240_40%_8%)] transition hover:brightness-110"
          >
            {recommendation.reason} →
          </a>
        </section>
      )}

      {groups.map((group) => (
        <section key={group.key}>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-[15px] font-semibold text-foreground">{group.label}</h2>
            <span className="text-[10.5px] text-muted-foreground">
              {group.items.filter((q) => q.status === "COMPLETED").length}/{group.items.length} complete
            </span>
          </div>
          {group.items.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {group.items.map((quest) => (
                <div key={quest.id} className="space-y-1.5">
                  <QuestCard quest={quest} />
                  {quest.status === "ACTIVE" && quest.questType !== "ROADMAP" && (
                    <div className="px-1">
                      <QuestDismiss questId={quest.id} />
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="panel p-4 text-[12px] text-muted-foreground">
              Nothing here yet. {group.key === "ROADMAP" ? "Enter a territory to pick up its quests." : "These appear each day when you open Pathforge."}
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
