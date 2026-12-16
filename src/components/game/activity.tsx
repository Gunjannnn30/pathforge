"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Check, ChevronRight, Flame, Sparkles, Trophy, X } from "lucide-react";
import { Button } from "@/components/ui";

// ---------------------------------------------------------------------------
// Shared types (structural mirror of the server's RewardSummary)
// ---------------------------------------------------------------------------

export interface RewardSummaryClient {
  xp: {
    awarded: number;
    alreadyAwarded: boolean;
    leveledUp: boolean;
    previousLevel: number;
    newLevel: number;
    totalXP: number;
    level: number;
    rank: string;
    progressPct: number;
    xpForNext: number;
  };
  streak: { current: number; longest: number; increased: boolean };
  mastery: {
    skillNodeId: string;
    previousTier: string;
    tier: string;
    status: string;
    label: string;
    reviewDueAt: string | null;
    tierChanged: boolean;
  } | null;
  quests: {
    updated: Array<{ id: string; title: string; status: string }>;
    completed: Array<{ id: string; title: string; rewardXp: number }>;
  };
  achievements: Array<{
    slug: string;
    title: string;
    description: string;
    category: string;
    badgeIcon: string;
    rewardXp: number;
  }>;
  feedback: string | null;
  gaps: string[];
  passed?: boolean;
  questionReview?: Array<{ id: string; correct: boolean; explanation: string | null }>;
  next: { href: string; label: string; reason: string } | null;
}

export interface ClientQuestion {
  id: string;
  type: string;
  prompt: string;
  options: unknown;
  points: number;
}

export interface ClientAssessment {
  id: string;
  title: string;
  description: string | null;
  passingScore: number;
  isBoss: boolean;
  rubric: string | null;
  questions: ClientQuestion[];
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.error?.message ?? "Something went wrong. Try again.");
  }
  return data as T;
}

function newKey(prefix: string) {
  const random =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  return `${prefix}-${random}`;
}

function optionLabel(option: unknown): { value: string; label: string } {
  if (typeof option === "string") return { value: option, label: option };
  if (option && typeof option === "object") {
    const record = option as Record<string, unknown>;
    const value = String(record.value ?? record.label ?? "");
    return { value, label: String(record.label ?? record.value ?? value) };
  }
  return { value: String(option ?? ""), label: String(option ?? "") };
}

// ---------------------------------------------------------------------------
// Reward panel
// ---------------------------------------------------------------------------

export function RewardPanel({
  summary,
  onDismiss,
}: {
  summary: RewardSummaryClient;
  onDismiss?: () => void;
}) {
  const [closed, setClosed] = useState(false);
  if (closed) return null;

  const leveled = summary.xp.leveledUp;

  return (
    <section
      aria-live="polite"
      className={`panel relative animate-fade-up p-4 ${leveled ? "panel-lit" : ""}`}
    >
      <button
        type="button"
        aria-label="Dismiss reward summary"
        onClick={() => {
          setClosed(true);
          onDismiss?.();
        }}
        className="absolute right-3 top-3 rounded-md p-1 text-muted-foreground transition hover:bg-white/10 hover:text-foreground"
      >
        <X className="h-3.5 w-3.5" />
      </button>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pr-6">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[hsl(45_96%_66%/0.35)] bg-[hsl(45_96%_66%/0.12)] px-2.5 py-1 text-[11px] font-semibold text-[hsl(45_96%_76%)]">
          <Sparkles className="h-3.5 w-3.5" />
          {summary.xp.awarded > 0 ? `+${summary.xp.awarded} XP` : "Recorded, no XP"}
          {summary.xp.alreadyAwarded && <span className="font-normal opacity-80">· already awarded</span>}
        </span>

        {summary.mastery?.tierChanged && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[hsl(152_68%_56%/0.35)] bg-[hsl(152_68%_56%/0.12)] px-2.5 py-1 text-[11px] font-semibold text-[hsl(152_68%_72%)]">
            <Trophy className="h-3.5 w-3.5" />
            {summary.mastery.label}
          </span>
        )}

        {summary.streak.increased && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-muted-foreground">
            <Flame className="h-3.5 w-3.5 text-[hsl(22_92%_64%)]" />
            {summary.streak.current}-day streak
          </span>
        )}

        <span className="numeric ml-auto text-[11px] text-muted-foreground">
          Level {summary.xp.level} · {summary.xp.totalXP} XP
        </span>
      </div>

      {leveled && (
        <div className="mt-3 rounded-xl border border-[hsl(45_96%_66%/0.3)] bg-[hsl(45_96%_66%/0.07)] px-3 py-2">
          <div className="text-[11px] uppercase tracking-[0.16em] text-[hsl(45_96%_72%)]">Level up</div>
          <div className="font-display text-lg font-semibold text-foreground">
            {summary.xp.previousLevel} → {summary.xp.newLevel} · {summary.xp.rank}
          </div>
        </div>
      )}

      {summary.feedback && (
        <p className="mt-3 text-[12.5px] leading-relaxed text-foreground/85">{summary.feedback}</p>
      )}

      {summary.achievements.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {summary.achievements.map((a) => (
            <li key={a.slug} className="flex items-start gap-2 text-[12px] text-foreground/85">
              <Trophy className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[hsl(45_96%_70%)]" />
              <span>
                <strong className="font-semibold text-foreground">{a.title}</strong> unlocked
                {a.rewardXp > 0 ? ` · +${a.rewardXp} XP` : ""}
                <span className="block text-[11px] text-muted-foreground">{a.description}</span>
              </span>
            </li>
          ))}
        </ul>
      )}

      {summary.quests.completed.length > 0 && (
        <p className="mt-2.5 text-[11.5px] text-muted-foreground">
          Quest complete: {summary.quests.completed.map((q) => q.title).join(", ")}
        </p>
      )}

      {summary.gaps.length > 0 && (
        <div className="mt-3 rounded-xl border border-orange-300/25 bg-orange-400/[0.07] px-3 py-2">
          <div className="text-[10px] uppercase tracking-[0.16em] text-orange-200">Worth revisiting first</div>
          <div className="mt-1 text-[12px] text-foreground/85">{summary.gaps.join(" · ")}</div>
        </div>
      )}

      {summary.next && (
        <Link
          href={summary.next.href}
          className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-medium text-[hsl(196_90%_74%)] hover:text-[hsl(196_90%_84%)]"
        >
          {summary.next.label}
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </section>
  );
}

// ---------------------------------------------------------------------------
// Lesson
// ---------------------------------------------------------------------------

export function LessonReader({
  lessonId,
  title,
  completed,
  children,
}: {
  lessonId: string;
  title: string;
  completed: boolean;
  children: ReactNode;
}) {
  const [summary, setSummary] = useState<RewardSummaryClient | null>(null);
  const [done, setDone] = useState(completed);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function study() {
    setBusy(true);
    setError(null);
    try {
      const result = await postJson<RewardSummaryClient>("/api/game/lessons/complete", {
        lessonId,
        idempotencyKey: newKey("lesson"),
      });
      setSummary(result);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not record this lesson.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="panel p-5 sm:p-6">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold text-foreground">{title}</h2>
        {done && (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/25 bg-emerald-400/10 px-2 py-0.5 text-[10px] text-emerald-200">
            <Check className="h-3 w-3" /> studied
          </span>
        )}
      </div>

      <div className="max-w-none">{children}</div>

      <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-white/[0.06] pt-4">
        <Button variant={done ? "secondary" : "signal"} onClick={study} disabled={busy}>
          {busy ? "Recording…" : done ? "Study again (no extra XP)" : "Mark as studied · +10 XP"}
        </Button>
        <span className="text-[11px] text-muted-foreground">
          Studying opens the topic. The check turns it into understanding.
        </span>
      </div>

      {error && <p className="mt-2 text-[12px] text-[hsl(2_78%_70%)]">{error}</p>}
      {summary && <div className="mt-4"><RewardPanel summary={summary} /></div>}
    </article>
  );
}

// ---------------------------------------------------------------------------
// Assessment / boss encounter
// ---------------------------------------------------------------------------

export function CheckRunner({
  assessment,
  nodeTitle,
}: {
  assessment: ClientAssessment;
  nodeTitle: string;
}) {
  const [started, setStarted] = useState(!assessment.isBoss);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState<RewardSummaryClient | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const answered = Object.keys(answers).length;
  const total = assessment.questions.length;
  const integrity = total > 0 ? Math.round(((total - answered) / total) * 100) : 0;

  const reviewById = useMemo(() => {
    const map = new Map<string, { correct: boolean; explanation: string | null }>();
    for (const item of summary?.questionReview ?? []) map.set(item.id, item);
    return map;
  }, [summary]);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const result = await postJson<RewardSummaryClient>("/api/game/assessments/submit", {
        assessmentId: assessment.id,
        answers,
        idempotencyKey: newKey("assessment"),
      });
      setSummary(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit this attempt.");
    } finally {
      setBusy(false);
    }
  }

  if (!started) {
    return (
      <article className="panel panel-lit relative overflow-hidden p-5 sm:p-6">
        <div className="eyebrow text-[hsl(352_80%_72%)]">Boss encounter</div>
        <h2 className="mt-1 font-display text-xl font-semibold text-foreground">{assessment.title}</h2>
        <p className="mt-1.5 max-w-2xl text-[12.5px] leading-relaxed text-muted-foreground">
          {assessment.description ??
            `A comprehensive assessment across ${nodeTitle} and the topics that lead into it.`}
        </p>

        {assessment.rubric && (
          <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-3">
            <div className="text-[10px] uppercase tracking-[0.16em] text-muted-foreground">How this is judged</div>
            <p className="mt-1 whitespace-pre-line text-[12px] leading-relaxed text-foreground/85">{assessment.rubric}</p>
          </div>
        )}

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="panel-tight p-3">
            <div className="eyebrow">Questions</div>
            <div className="numeric mt-1 text-lg font-semibold">{total}</div>
          </div>
          <div className="panel-tight p-3">
            <div className="eyebrow">To pass</div>
            <div className="numeric mt-1 text-lg font-semibold">{assessment.passingScore}%</div>
          </div>
          <div className="panel-tight p-3">
            <div className="eyebrow">Reward</div>
            <div className="numeric mt-1 text-lg font-semibold text-[hsl(45_96%_72%)]">+50 XP</div>
          </div>
        </div>

        <p className="mt-3 text-[11.5px] text-muted-foreground">
          Failing costs nothing. You keep your progress and can practise and return.
        </p>

        <Button variant="signal" className="mt-4" onClick={() => setStarted(true)}>
          Begin the encounter
        </Button>
      </article>
    );
  }

  return (
    <article className="panel p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="eyebrow">{assessment.isBoss ? "Boss encounter" : "Comprehension check"}</div>
          <h2 className="mt-1 font-display text-lg font-semibold text-foreground">{assessment.title}</h2>
        </div>
        <span className="numeric text-[11px] text-muted-foreground">
          {answered}/{total} answered · pass at {assessment.passingScore}%
        </span>
      </div>

      {assessment.isBoss && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            <span>Encounter progress</span>
            <span className="numeric">{100 - integrity}%</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[hsl(352_74%_60%)] to-[hsl(22_92%_64%)] transition-all"
              style={{ width: `${100 - integrity}%` }}
            />
          </div>
        </div>
      )}

      <ol className="mt-4 space-y-4">
        {assessment.questions.map((question, index) => {
          const options = Array.isArray(question.options)
            ? question.options.map(optionLabel)
            : [];
          const outcome = reviewById.get(question.id);

          return (
            <li key={question.id} className="rounded-xl border border-white/[0.07] bg-white/[0.015] p-4">
              <div className="flex items-start gap-2">
                <span className="numeric mt-0.5 text-[11px] text-muted-foreground">{index + 1}.</span>
                <p className="text-[13px] font-medium leading-relaxed text-foreground">{question.prompt}</p>
              </div>

              {options.length > 0 ? (
                <div className="mt-2.5 grid gap-1.5">
                  {options.map((option) => {
                    const selected = answers[question.id] === option.value;
                    return (
                      <label
                        key={option.value}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-[12.5px] transition ${
                          selected
                            ? "border-[hsl(196_90%_60%/0.5)] bg-[hsl(196_90%_60%/0.1)] text-foreground"
                            : "border-white/[0.07] text-foreground/75 hover:border-white/20"
                        }`}
                      >
                        <input
                          type="radio"
                          name={question.id}
                          value={option.value}
                          checked={selected}
                          onChange={() =>
                            setAnswers((prev) => ({ ...prev, [question.id]: option.value }))
                          }
                          className="h-3.5 w-3.5 accent-[hsl(196_90%_60%)]"
                        />
                        {option.label}
                      </label>
                    );
                  })}
                </div>
              ) : (
                <input
                  value={answers[question.id] ?? ""}
                  onChange={(event) =>
                    setAnswers((prev) => ({ ...prev, [question.id]: event.target.value }))
                  }
                  placeholder="Your answer"
                  className="mt-2.5 h-9 w-full rounded-lg border border-white/10 bg-black/25 px-3 text-[12.5px] text-foreground outline-none focus:border-[hsl(196_90%_60%/0.6)]"
                />
              )}

              {outcome && (
                <div
                  className={`mt-2 rounded-lg border px-3 py-2 text-[11.5px] ${
                    outcome.correct
                      ? "border-emerald-300/25 bg-emerald-400/[0.08] text-emerald-200"
                      : "border-orange-300/25 bg-orange-400/[0.08] text-orange-200"
                  }`}
                >
                  {outcome.correct ? "Correct." : "Not this one."}
                  {outcome.explanation ? ` ${outcome.explanation}` : ""}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button variant="signal" onClick={submit} disabled={busy || answered === 0}>
          {busy ? "Submitting…" : summary ? "Submit another attempt" : "Submit attempt"}
        </Button>
        <span className="text-[11px] text-muted-foreground">
          Wrong answers cost nothing. Feedback is the point.
        </span>
      </div>

      {error && <p className="mt-2 text-[12px] text-[hsl(2_78%_70%)]">{error}</p>}
      {summary && <div className="mt-4"><RewardPanel summary={summary} /></div>}
    </article>
  );
}

// ---------------------------------------------------------------------------
// Review
// ---------------------------------------------------------------------------

export function ReviewRunner({
  skillNodeId,
  title,
  tier,
  dueLabel,
  assessment,
}: {
  skillNodeId: string;
  title: string;
  tier: string;
  dueLabel: string;
  assessment: ClientAssessment | null;
}) {
  const [summary, setSummary] = useState<RewardSummaryClient | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function record() {
    setBusy(true);
    setError(null);
    try {
      const result = await postJson<RewardSummaryClient>("/api/game/review", {
        skillNodeId,
        idempotencyKey: newKey("review"),
      });
      setSummary(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not record this review.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="panel p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="eyebrow">Review due · {tier.toLowerCase()}</div>
          <h3 className="mt-1 truncate text-[14px] font-semibold text-foreground">{title}</h3>
          <p className="mt-1 text-[11.5px] text-muted-foreground">{dueLabel}</p>
        </div>
      </div>

      {assessment ? (
        <details className="mt-3">
          <summary className="cursor-pointer text-[12px] font-medium text-[hsl(196_90%_74%)]">
            Open the recall check
          </summary>
          <div className="mt-3">
            <CheckRunner assessment={assessment} nodeTitle={title} />
          </div>
        </details>
      ) : null}

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="sm" onClick={record} disabled={busy}>
          {busy ? "Recording…" : "I recalled this · +10 XP"}
        </Button>
        <Link
          href={`/topics/${skillNodeId}`}
          className="text-[11.5px] text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
        >
          Re-read the lesson instead
        </Link>
      </div>

      {error && <p className="mt-2 text-[12px] text-[hsl(2_78%_70%)]">{error}</p>}
      {summary && <div className="mt-3"><RewardPanel summary={summary} /></div>}
    </article>
  );
}

// ---------------------------------------------------------------------------
// Dungeon (challenge) and project milestone
// ---------------------------------------------------------------------------

export function DungeonPanel({
  challenge,
}: {
  challenge: {
    id: string;
    title: string;
    description: string;
    story: string | null;
    difficulty: string;
    xpReward: number;
    tasks: unknown;
    hints: unknown;
  };
}) {
  const [work, setWork] = useState("");
  const [summary, setSummary] = useState<RewardSummaryClient | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const tasks = Array.isArray(challenge.tasks) ? (challenge.tasks as Array<{ title?: string; detail?: string }>) : [];
  const hints = Array.isArray(challenge.hints) ? (challenge.hints as string[]) : [];

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const result = await postJson<RewardSummaryClient>("/api/game/challenges/submit", {
        challengeId: challenge.id,
        submittedWorkReference: work || null,
        idempotencyKey: newKey("challenge"),
      });
      setSummary(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit this dungeon.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="panel p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="eyebrow">Dungeon · {challenge.difficulty.toLowerCase()}</div>
          <h3 className="mt-1 font-display text-[16px] font-semibold text-foreground">{challenge.title}</h3>
        </div>
        <span className="numeric rounded-full border border-[hsl(45_96%_66%/0.3)] bg-[hsl(45_96%_66%/0.1)] px-2 py-0.5 text-[10px] font-semibold text-[hsl(45_96%_75%)]">
          +{challenge.xpReward} XP
        </span>
      </div>

      {challenge.story && (
        <p className="mt-2 text-[12px] italic leading-relaxed text-muted-foreground">{challenge.story}</p>
      )}
      <p className="mt-2 text-[12.5px] leading-relaxed text-foreground/85">{challenge.description}</p>

      {tasks.length > 0 && (
        <ol className="mt-3 space-y-1.5">
          {tasks.map((task, index) => (
            <li key={index} className="flex items-start gap-2 text-[12px] text-foreground/80">
              <span className="numeric mt-0.5 text-[10px] text-muted-foreground">{index + 1}</span>
              <span>
                <strong className="font-medium text-foreground">{task.title ?? "Task"}</strong>
                {task.detail ? ` — ${task.detail}` : ""}
              </span>
            </li>
          ))}
        </ol>
      )}

      {hints.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer text-[11.5px] text-muted-foreground">Hints</summary>
          <ul className="mt-1.5 ml-4 list-disc space-y-1 text-[11.5px] text-muted-foreground">
            {hints.map((hint, index) => (
              <li key={index}>{hint}</li>
            ))}
          </ul>
        </details>
      )}

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          value={work}
          onChange={(event) => setWork(event.target.value)}
          placeholder="Link to your work (optional)"
          className="h-9 flex-1 rounded-lg border border-white/10 bg-black/25 px-3 text-[12px] text-foreground outline-none focus:border-[hsl(196_90%_60%/0.6)]"
        />
        <Button variant="signal" size="sm" onClick={submit} disabled={busy}>
          {busy ? "Submitting…" : "Clear the dungeon"}
        </Button>
      </div>

      {error && <p className="mt-2 text-[12px] text-[hsl(2_78%_70%)]">{error}</p>}
      {summary && <div className="mt-3"><RewardPanel summary={summary} /></div>}
    </article>
  );
}

export function MilestoneButton({
  milestoneId,
  title,
  completed,
}: {
  milestoneId: string;
  title: string;
  completed: boolean;
}) {
  const [summary, setSummary] = useState<RewardSummaryClient | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function complete() {
    setBusy(true);
    setError(null);
    try {
      const result = await postJson<RewardSummaryClient>("/api/game/milestones/complete", {
        milestoneId,
        evidenceUrl: null,
        idempotencyKey: newKey("milestone"),
      });
      setSummary(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not record this milestone.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-[12px] text-foreground/85">{title}</span>
        <Button variant={completed ? "secondary" : "outline"} size="sm" onClick={complete} disabled={busy}>
          {completed ? "Recorded" : busy ? "Saving…" : "Mark complete"}
        </Button>
      </div>
      {error && <p className="mt-1 text-[11px] text-[hsl(2_78%_70%)]">{error}</p>}
      {summary && <div className="mt-2"><RewardPanel summary={summary} /></div>}
    </div>
  );
}
