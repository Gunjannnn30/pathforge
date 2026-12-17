import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/auth";
import { getDatabaseStatus, prisma } from "@/lib/prisma";
import { rankForLevel, xpProgress } from "@/server/services/reward";
import { Avatar } from "@/components/ui";
import { MobileNav, SideNav } from "@/components/shell/nav";
import { Starfield } from "@/components/world/world-map";
import { DatabaseUnavailable } from "@/components/shell/database-unavailable";

export const metadata = { title: "Pathforge" };

export default async function AppShellLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Without a database there is no session and no progress to show, so say so
  // plainly instead of redirecting to a sign-in page that cannot work.
  const database = await getDatabaseStatus();
  if (!database.reachable) return <DatabaseUnavailable status={database} />;

  const user = await getSessionUser();
  if (!user) redirect("/auth/login");

  const [profile, reviewDue] = await Promise.all([
    prisma.userGameProfile.findUnique({
      where: { userId: user.id },
      select: { level: true, totalXP: true, currentStreak: true },
    }),
    prisma.userSkillProgress.count({
      where: {
        userId: user.id,
        reviewDueAt: { lte: new Date() },
        tier: { in: ["DEMONSTRATED", "MASTERED"] },
      },
    }),
  ]);

  const progress = xpProgress(profile?.totalXP ?? 0);
  const rank = rankForLevel(profile?.level ?? 1);

  return (
    <div className="cosmos min-h-dvh">
      <Starfield className="fixed" />

      <div className="relative z-10 mx-auto flex w-full max-w-[1560px]">
        {/* Desktop rail */}
        <aside className="sticky top-0 hidden h-dvh w-[232px] shrink-0 flex-col border-r border-white/[0.06] px-4 py-6 md:flex">
          <Link href="/hub" className="mb-7 flex items-center gap-2.5 px-2">
            <span className="relative grid h-8 w-8 place-items-center rounded-xl border border-white/10 bg-white/[0.04]">
              <span className="absolute inset-0 rounded-xl bg-[hsl(196_90%_60%/0.14)] blur-[10px]" />
              <span className="relative font-display text-[15px] font-bold text-foreground">P</span>
            </span>
            <span className="font-display text-[17px] font-semibold tracking-tight text-foreground">
              Pathforge
            </span>
          </Link>

          <SideNav reviewDue={reviewDue} />

          <div className="mt-auto space-y-3 px-2">
            <div className="rule" />
            <div>
              <div className="flex items-baseline justify-between text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                <span>Level {profile?.level ?? 1}</span>
                <span className="numeric">{progress.progressPct}%</span>
              </div>
              <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/[0.07]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[hsl(196_90%_60%)] to-[hsl(45_96%_66%)]"
                  style={{ width: `${progress.progressPct}%` }}
                />
              </div>
              <div className="mt-1.5 text-[10px] text-muted-foreground">
                {rank} · {progress.needed - progress.progress} XP to next
              </div>
            </div>
            <Link
              href="/profile"
              className="flex items-center gap-2.5 rounded-xl border border-white/[0.06] bg-white/[0.02] px-2.5 py-2 transition hover:border-white/15"
            >
              <Avatar name={user.name} id={user.id} src={user.avatarUrl} size="sm" />
              <div className="min-w-0">
                <div className="truncate text-[12px] font-medium text-foreground">{user.name}</div>
                <div className="truncate text-[10px] text-muted-foreground">{rank}</div>
              </div>
            </Link>
          </div>
        </aside>

        {/* Content */}
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[hsl(240_24%_5%/0.72)] px-4 py-3 backdrop-blur-xl sm:px-6 md:px-8">
            <div className="flex items-center justify-between gap-4">
              <Link href="/hub" className="flex items-center gap-2 md:hidden">
                <span className="grid h-7 w-7 place-items-center rounded-lg border border-white/10 bg-white/[0.04] font-display text-[13px] font-bold">
                  P
                </span>
                <span className="font-display text-[15px] font-semibold">Pathforge</span>
              </Link>

              <div className="hidden items-center gap-2 text-[11px] text-muted-foreground md:flex">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-[hsl(45_96%_66%)]" />
                  <span className="numeric font-medium text-foreground">{profile?.totalXP ?? 0} XP</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1">
                  <span className="h-1.5 w-1.5 rounded-full bg-[hsl(196_90%_60%)]" />
                  <span className="numeric font-medium text-foreground">{profile?.currentStreak ?? 0}d</span>
                  <span>streak</span>
                </span>
                <span className="hidden lg:inline">
                  Rewards follow demonstrated learning, never clicks.
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href="/review"
                  className="hidden items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-muted-foreground transition hover:text-foreground sm:inline-flex"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[hsl(22_92%_64%)]" />
                  {reviewDue} due
                </Link>
                <Link href="/profile" className="md:hidden">
                  <Avatar name={user.name} id={user.id} src={user.avatarUrl} size="sm" />
                </Link>
              </div>
            </div>
          </header>

          <main className="flex-1 px-4 pb-24 pt-6 sm:px-6 md:px-8 md:pb-10">
            <div className="mx-auto w-full max-w-[1240px]">{children}</div>
          </main>
        </div>
      </div>

      <MobileNav reviewDue={reviewDue} />
    </div>
  );
}
