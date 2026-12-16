import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Flame, Sparkles } from "lucide-react";
import { getSessionUser } from "@/server/auth";
import { getHub } from "@/server/services/learning";
import { getWorld } from "@/server/services/world";
import { PageHeader } from "@/components/shell/page-header";
import { WorldMap, StateLegend } from "@/components/world/world-map";
import { QuestCard } from "@/components/game/quest-card";
import { AchievementCard } from "@/components/game/achievement-card";
import { StatTile } from "@/components/game/stat-tile";
import { XPRing } from "@/components/game/xp-ring";

export const metadata = { title: "Adventurer's hub" };

const TIER_LABEL: Record<string, string> = {
  DISCOVERED: "Discovered",
  UNDERSTOOD: "Understood",
  PRACTICED: "Practiced",
  DEMONSTRATED: "Demonstrated",
  MASTERED: "Mastered",
};

export default async function HubPage() {
  const user = await getSessionUser();
  if (!user) redirect("/auth/login");

  const [hub, world] = await Promise.all([getHub(user.id), getWorld(user.id)]);
  const firstName = user.name.split(" ")[0] ?? user.name;

  const activeQuests = hub.quests.filter((q) => q.status === "ACTIVE").slice(0, 4);
  const tierCounts = new Map<string, number>(
    hub.distribution.map((d) => [String(d.tier), d.count] as [string, number]),
  );
  const maxTier = Math.max(1, ...hub.distribution.map((d) => d.count));

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Adventurer's hub"
        title={`Welcome back, ${firstName}`}
        description="Your level, your world, and the single next thing worth doing. Every reward below came from demonstrated learning."
        actions={
          <Link
            href={hub.next?.href ?? "/world"}
            className="inline-flex items-center gap-2 rounded-xl bg-[hsl(196_90%_58%)] px-4 py-2 text-[12.5px] font-semibold text-[hsl(240_40%_8%)] transition hover:brightness-110"
          >
            Continue your journey
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      {/* Hero */}
      <section className="panel panel-lit relative overflow-hidden p-5 sm:p-7">
        <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[hsl(196_90%_60%/0.14)] blur-[70px]" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-5">
            <XPRing level={hub.profile.level} progressPct={hub.profile.progress.progressPct} />
            <div className="min-w-0">
              <div className="eyebrow">Progression rank</div>
              <div className="font-display text-2xl font-semibold text-foreground sm:text-3xl">
                {hub.profile.rank}
              </div>
              <div className="mt-1 text-[12px] text-muted-foreground">
                Level {hub.profile.level} · {hub.profile.totalXP} XP total ·{" "}
                {Math.max(0, hub.profile.progress.needed - hub.profile.progress.progress)} XP to level{" "}
                {hub.profile.level + 1}
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {!hub.profile.hideStreakDisplay && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-muted-foreground">
                    <Flame className="h-3.5 w-3.5 text-[hsl(22_92%_64%)]" />
                    {hub.profile.currentStreak}-day streak · best {hub.profile.longestStreak}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-muted-foreground">
                  <Sparkles className="h-3.5 w-3.5 text-[hsl(45_96%_70%)]" />
                  {hub.reviewQueue.length} review{hub.reviewQueue.length === 1 ? "" : "s"} due
                </span>
              </div>
            </div>
          </div>

          <div className="min-w-0 flex-1 lg:max-w-md">
            <div className="rounded-xl border border-white/[0.08] bg-black/20 p-4">
              <div className="eyebrow">Recommended next</div>
              <div className="mt-1.5 font-display text-[15px] font-semibold text-foreground">
                {hub.next?.label ?? "Open the world map"}
              </div>
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                {hub.next?.reason ?? "Choose the next region to explore."}
              </p>
              {hub.activeRoadmap && (
                <div className="mt-3 border-t border-white/[0.06] pt-3">
                  <div className="eyebrow">Active territory</div>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <span className="truncate text-[12.5px] font-medium text-foreground">
                      {hub.activeRoadmap.roadmap.title}
                    </span>
                    <span className="numeric text-[11px] text-muted-foreground">
                      {hub.activeRoadmap.progress}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/[0.07]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[hsl(196_90%_60%)] to-[hsl(45_96%_66%)]"
                      style={{ width: `${hub.activeRoadmap.progress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          label="Demonstrated"
          value={world.totals.demonstrated}
          hint={`of ${world.totals.nodes} nodes in your world`}
          accent="emerald"
        />
        <StatTile
          label="Mastered"
          value={world.totals.mastered}
          hint="Retained through spaced review"
          accent="xp"
        />
        <StatTile
          label="Review due"
          value={world.totals.reviewDue}
          hint="A nudge, never a penalty"
          accent="orange"
        />
        <StatTile
          label="Regions open"
          value={`${world.totals.unlockedRegions}/${world.totals.regions}`}
          hint="New regions unlock as you level"
          accent="signal"
        />
      </section>

      <WorldMap world={world} />
      <StateLegend compact />

      {/* Quests + review */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-[15px] font-semibold text-foreground">Quests</h2>
            <Link href="/quests" className="text-[11.5px] text-muted-foreground hover:text-foreground">
              All quests →
            </Link>
          </div>
          {activeQuests.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {activeQuests.map((quest) => (
                <QuestCard key={quest.id} quest={quest} />
              ))}
            </div>
          ) : (
            <div className="panel p-4 text-[12px] text-muted-foreground">
              No active quests yet. Daily quests appear when you open a topic.
            </div>
          )}
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-[15px] font-semibold text-foreground">Review queue</h2>
            <Link href="/review" className="text-[11.5px] text-muted-foreground hover:text-foreground">
              All →
            </Link>
          </div>
          <div className="panel divide-y divide-white/[0.06] p-0">
            {hub.reviewQueue.length > 0 ? (
              hub.reviewQueue.map((item) => (
                <Link
                  key={item.skillNodeId}
                  href={`/topics/${item.skillNodeId}?review=1`}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 transition hover:bg-white/[0.03]"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[12.5px] text-foreground">{item.title}</span>
                    <span className="block truncate text-[10.5px] text-muted-foreground">
                      {item.roadmapTitle} · {TIER_LABEL[item.tier] ?? item.tier}
                    </span>
                  </span>
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[hsl(22_92%_64%)]" />
                </Link>
              ))
            ) : (
              <div className="px-4 py-4 text-[12px] text-muted-foreground">
                Nothing due. Demonstrated topics return here after a few weeks.
              </div>
            )}
          </div>

          <h2 className="mb-2 mt-4 font-display text-[15px] font-semibold text-foreground">Mastery spread</h2>
          <div className="panel space-y-2 p-4">
            {["DISCOVERED", "UNDERSTOOD", "PRACTICED", "DEMONSTRATED", "MASTERED"].map((tier) => {
              const count = tierCounts.get(tier) ?? 0;
              return (
                <div key={tier} className="flex items-center gap-2">
                  <span className="w-24 shrink-0 text-[10.5px] text-muted-foreground">{TIER_LABEL[tier]}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[hsl(196_90%_60%)] to-[hsl(45_96%_66%)]"
                      style={{ width: `${Math.round((count / maxTier) * 100)}%` }}
                    />
                  </div>
                  <span className="numeric w-6 text-right text-[10.5px] text-muted-foreground">{count}</span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Achievements + ledger */}
      <section className="grid gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-display text-[15px] font-semibold text-foreground">Recent achievements</h2>
            <Link href="/achievements" className="text-[11.5px] text-muted-foreground hover:text-foreground">
              Gallery →
            </Link>
          </div>
          <div className="space-y-2">
            {hub.achievements.length > 0 ? (
              hub.achievements.map((a) => (
                <AchievementCard
                  key={a.slug}
                  achievement={{
                    slug: a.slug,
                    title: a.title,
                    description: a.category,
                    category: a.category,
                    earned: true,
                  }}
                />
              ))
            ) : (
              <div className="panel p-4 text-[12px] text-muted-foreground">
                No achievements yet. The first one arrives with your first lesson.
              </div>
            )}
          </div>
        </div>

        <div>
          <h2 className="mb-2 font-display text-[15px] font-semibold text-foreground">XP ledger</h2>
          <div className="panel divide-y divide-white/[0.06] p-0">
            {hub.recentXp.length > 0 ? (
              hub.recentXp.map((tx) => (
                <div key={tx.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="min-w-0">
                    <span className="block truncate text-[12px] text-foreground">{tx.reason}</span>
                    <span className="block text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                      {tx.eventType.replace(/_/g, " ")}
                    </span>
                  </span>
                  <span
                    className={`numeric shrink-0 text-[12px] font-semibold ${
                      tx.amount > 0 ? "text-[hsl(45_96%_72%)]" : "text-muted-foreground"
                    }`}
                  >
                    {tx.amount > 0 ? `+${tx.amount}` : "0"} XP
                  </span>
                </div>
              ))
            ) : (
              <div className="px-4 py-4 text-[12px] text-muted-foreground">
                Every award will be listed here with the event that earned it.
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
