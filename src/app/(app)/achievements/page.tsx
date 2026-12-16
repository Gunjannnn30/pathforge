import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth";
import { getAchievementGallery } from "@/server/services/achievements";
import { PageHeader } from "@/components/shell/page-header";
import { AchievementCard } from "@/components/game/achievement-card";

export const metadata = { title: "Achievements — Pathforge" };

const CATEGORY_COPY: Record<string, string> = {
  exploration: "Exploration",
  learning: "Learning",
  practice: "Practice",
  mastery: "Mastery",
  consistency: "Consistency",
  projects: "Projects",
};

export default async function AchievementsPage() {
  const user = await getSessionUser();
  if (!user) redirect("/auth/login");

  const achievements = await getAchievementGallery(user.id);
  const earned = achievements.filter((a) => a.earned);
  const categories = Array.from(new Set(achievements.map((a) => a.category)));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Gallery"
        title="Achievements"
        description="Each award has explicit criteria and is granted once. Unlocked awards show the evidence that earned them."
        actions={
          <span className="numeric rounded-full border border-[hsl(45_96%_66%/0.3)] bg-[hsl(45_96%_66%/0.1)] px-2.5 py-1 text-[11px] font-semibold text-[hsl(45_96%_76%)]">
            {earned.length}/{achievements.length} unlocked
          </span>
        }
      />

      {categories.map((category) => {
        const items = achievements.filter((a) => a.category === category);
        if (items.length === 0) return null;
        return (
          <section key={category}>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-display text-[15px] font-semibold text-foreground">
                {CATEGORY_COPY[category] ?? category}
              </h2>
              <span className="text-[10.5px] text-muted-foreground">
                {items.filter((a) => a.earned).length}/{items.length}
              </span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {items.map((achievement) => (
                <AchievementCard key={achievement.id} achievement={achievement} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
