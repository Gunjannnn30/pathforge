import Link from "next/link";
import { Check, ScrollText } from "lucide-react";

export interface QuestCardQuest {
  id: string;
  title: string;
  description: string;
  questType: string;
  status: string;
  rewardXp: number;
  expiresAt?: Date | string | null;
  progress: Array<{ kind: string; current: number; count: number; completed: boolean }>;
}

const TYPE_LABEL: Record<string, string> = {
  DAILY: "Daily",
  WEEKLY: "Weekly",
  ROADMAP: "Territory",
  PERSONALIZED: "For you",
};

export function QuestCard({ quest }: { quest: QuestCardQuest }) {
  const done = quest.status === "COMPLETED";
  const objective = quest.progress[0];
  const pct =
    objective && objective.count > 0
      ? Math.round((objective.current / objective.count) * 100)
      : done
        ? 100
        : 0;

  return (
    <article
      className={`panel-tight group p-4 transition ${done ? "opacity-70" : "hover:border-white/15"}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`grid h-6 w-6 place-items-center rounded-lg border text-[10px] ${
              done
                ? "border-emerald-300/30 bg-emerald-400/15 text-emerald-200"
                : "border-white/10 bg-white/[0.04] text-muted-foreground"
            }`}
          >
            {done ? <Check className="h-3.5 w-3.5" /> : <ScrollText className="h-3.5 w-3.5" />}
          </span>
          <span className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            {TYPE_LABEL[quest.questType] ?? quest.questType}
          </span>
        </div>
        <span className="numeric rounded-full border border-[hsl(45_96%_66%/0.3)] bg-[hsl(45_96%_66%/0.1)] px-2 py-0.5 text-[10px] font-semibold text-[hsl(45_96%_75%)]">
          +{quest.rewardXp} XP
        </span>
      </div>

      <h3 className="mt-2.5 text-[13px] font-semibold leading-snug text-foreground">{quest.title}</h3>
      <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-muted-foreground">
        {quest.description}
      </p>

      <div className="mt-3 space-y-1.5">
        {quest.progress.map((objective, index) => (
          <div key={index} className="flex items-center gap-2">
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/[0.07]">
              <div
                className={`h-full rounded-full ${objective.completed ? "bg-emerald-400/70" : "bg-[hsl(196_90%_60%)]"}`}
                style={{ width: `${Math.min(100, Math.round((objective.current / Math.max(objective.count, 1)) * 100))}%` }}
              />
            </div>
            <span className="numeric w-9 shrink-0 text-right text-[10px] text-muted-foreground">
              {objective.current}/{objective.count}
            </span>
          </div>
        ))}
      </div>

      {!done && (
        <Link
          href={objective?.kind === "review" ? "/review" : "/world"}
          className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-[hsl(196_90%_72%)] opacity-80 transition group-hover:opacity-100"
        >
          Continue →
        </Link>
      )}
      <span className="sr-only">{pct}% complete</span>
    </article>
  );
}
