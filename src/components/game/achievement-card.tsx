import { Award, Lock } from "lucide-react";

export interface AchievementCardData {
  slug: string;
  title: string;
  description: string;
  category: string;
  rewardXp?: number;
  earned?: boolean;
  progress?: { current: number; target: number; label: string };
}

const CATEGORY_TONE: Record<string, string> = {
  exploration: "text-[hsl(196_90%_72%)]",
  learning: "text-[hsl(205_82%_76%)]",
  practice: "text-[hsl(42_92%_70%)]",
  mastery: "text-[hsl(45_96%_72%)]",
  consistency: "text-[hsl(22_92%_70%)]",
  projects: "text-[hsl(152_68%_66%)]",
};

export function AchievementCard({ achievement }: { achievement: AchievementCardData }) {
  const earned = achievement.earned ?? false;
  const pct =
    achievement.progress && achievement.progress.target > 0
      ? Math.min(100, Math.round((achievement.progress.current / achievement.progress.target) * 100))
      : 0;

  return (
    <article
      className={`panel-tight relative p-4 ${earned ? "border-[hsl(45_96%_66%/0.28)] bg-[hsl(45_96%_66%/0.05)]" : ""}`}
    >
      <div className="flex items-start gap-3">
        <span
          className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl border ${
            earned
              ? "border-[hsl(45_96%_66%/0.4)] bg-[hsl(45_96%_66%/0.16)] text-[hsl(45_96%_74%)]"
              : "border-white/10 bg-white/[0.03] text-muted-foreground"
          }`}
        >
          {earned ? <Award className="h-4 w-4" /> : <Lock className="h-3.5 w-3.5" />}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-[13px] font-semibold text-foreground">{achievement.title}</h3>
            <span className={`text-[9px] uppercase tracking-[0.14em] ${CATEGORY_TONE[achievement.category] ?? "text-muted-foreground"}`}>
              {achievement.category}
            </span>
          </div>
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{achievement.description}</p>

          {!earned && achievement.progress && (
            <div className="mt-2.5">
              <div className="h-1 overflow-hidden rounded-full bg-white/[0.07]">
                <div className="h-full rounded-full bg-white/30" style={{ width: `${pct}%` }} />
              </div>
              <div className="mt-1 text-[10px] text-muted-foreground">{achievement.progress.label}</div>
            </div>
          )}
          {earned && (
            <div className="mt-1.5 text-[10px] text-[hsl(45_96%_72%)]">Unlocked · {achievement.rewardXp ?? 0} XP awarded</div>
          )}
        </div>
      </div>
    </article>
  );
}
