import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth";
import { prisma } from "@/lib/prisma";
import { rankForLevel, xpProgress } from "@/server/services/reward";
import { getMasteryDistribution } from "@/server/services/mastery";
import { getWorld } from "@/server/services/world";
import { PageHeader } from "@/components/shell/page-header";
import { XPRing } from "@/components/game/xp-ring";
import { StatTile } from "@/components/game/stat-tile";

export const metadata = { title: "Profile — Pathforge" };

const TIER_LABEL: Record<string, string> = {
  DISCOVERED: "Discovered",
  UNDERSTOOD: "Understood",
  PRACTICED: "Practiced",
  DEMONSTRATED: "Demonstrated",
  MASTERED: "Mastered",
};

export default async function ProfilePage() {
  const user = await getSessionUser();
  if (!user) redirect("/auth/login");

  const [profile, distribution, world, artifacts, xpCount] = await Promise.all([
    prisma.userGameProfile.upsert({
      where: { userId: user.id },
      create: { userId: user.id, level: 1, totalXP: 0 },
      update: {},
    }),
    getMasteryDistribution(user.id),
    getWorld(user.id),
    prisma.projectMilestoneCompletion.findMany({
      where: { userId: user.id, approved: true },
      include: { milestone: { include: { project: true } } },
      orderBy: { submittedAt: "desc" },
      take: 6,
    }),
    prisma.xPTransaction.count({ where: { userId: user.id } }),
  ]);

  const progress = xpProgress(profile.totalXP);
  const rank = rankForLevel(profile.level);
  const earned = profile.totalXP;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Learner profile"
        title={user.name}
        description={`@${user.username} · ${user.email}`}
        actions={
          <span className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[10.5px] text-muted-foreground">
            Ranks are Pathforge progression labels, not professional certification.
          </span>
        }
      />

      <section className="panel panel-lit p-5 sm:p-6">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <XPRing level={profile.level} progressPct={progress.progressPct} size={128} />
          <div className="min-w-0 flex-1">
            <div className="eyebrow">Rank</div>
            <div className="font-display text-2xl font-semibold text-foreground">{rank}</div>
            <div className="mt-1 text-[12px] text-muted-foreground">
              {earned} XP earned across {xpCount} recorded events · {Math.max(0, progress.needed - progress.progress)} XP to level{" "}
              {profile.level + 1}
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[hsl(196_90%_60%)] to-[hsl(45_96%_66%)]"
                style={{ width: `${progress.progressPct}%` }}
              />
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-[10.5px] text-muted-foreground">
              <span className="rounded-full border border-white/10 px-2 py-0.5">
                {profile.currentStreak}-day streak · best {profile.longestStreak}
              </span>
              <span className="rounded-full border border-white/10 px-2 py-0.5">
                {world.totals.demonstrated} demonstrated
              </span>
              <span className="rounded-full border border-white/10 px-2 py-0.5">
                {world.totals.mastered} mastered
              </span>
              <span className="rounded-full border border-white/10 px-2 py-0.5">
                {world.totals.unlockedRegions}/{world.totals.regions} regions
              </span>
            </div>
          </div>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile label="Nodes progressed" value={distribution.total} hint="Topics with recorded evidence" />
        <StatTile label="Demonstrated" value={distribution.demonstrated} accent="emerald" hint="Assessment-backed" />
        <StatTile label="Mastered" value={distribution.mastered} accent="xp" hint="Retained through review" />
        <StatTile label="Review due" value={world.totals.reviewDue} accent="orange" hint="Ready to revisit" />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="panel p-5">
          <div className="eyebrow">Mastery distribution</div>
          <div className="mt-3 space-y-2">
            {["DISCOVERED", "UNDERSTOOD", "PRACTICED", "DEMONSTRATED", "MASTERED"].map((tier) => {
              const count = distribution.distribution[tier] ?? 0;
              const pct = distribution.total > 0 ? Math.round((count / distribution.total) * 100) : 0;
              return (
                <div key={tier} className="flex items-center gap-2">
                  <span className="w-24 shrink-0 text-[10.5px] text-muted-foreground">{TIER_LABEL[tier]}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[hsl(196_90%_60%)] to-[hsl(45_96%_66%)]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="numeric w-8 text-right text-[10.5px] text-muted-foreground">{count}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="panel p-5">
          <div className="eyebrow">Artifacts</div>
          {artifacts.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {artifacts.map((artifact) => (
                <li key={artifact.id} className="flex items-start justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block truncate text-[12.5px] text-foreground">{artifact.milestone.title}</span>
                    <span className="block truncate text-[10.5px] text-muted-foreground">
                      {artifact.milestone.project.title} · {new Date(artifact.submittedAt).toLocaleDateString()}
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full border border-emerald-300/25 bg-emerald-400/10 px-1.5 py-0.5 text-[9.5px] text-emerald-200">
                    approved
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-[12px] leading-relaxed text-muted-foreground">
              Project milestones become portfolio evidence here. Start one from a territory&apos;s expedition section.
            </p>
          )}
        </div>
      </section>

      <section className="panel p-5">
        <div className="eyebrow">Continue</div>
        <div className="mt-2 flex flex-wrap gap-2">
          <Link
            href="/world"
            className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[12px] text-foreground transition hover:border-white/20"
          >
            Open the world map
          </Link>
          <Link
            href="/review"
            className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[12px] text-foreground transition hover:border-white/20"
          >
            Review queue
          </Link>
          <Link
            href="/achievements"
            className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-[12px] text-foreground transition hover:border-white/20"
          >
            Achievement gallery
          </Link>
        </div>
      </section>
    </div>
  );
}
