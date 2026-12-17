"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, RotateCcw, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui";

export interface QuizQuestionClient {
  id: string;
  type: string;
  prompt: string;
  options: string[];
  sectionKey: string | null;
}

export interface QuizResultClient {
  score: number;
  passed: boolean;
  feedback: string;
  xpAwarded: number;
  alreadyAwarded: boolean;
  totalXP: number;
  level: number;
  streak: { current: number; increased: boolean };
  review: {
    id: string;
    correct: boolean;
    explanation: string;
    sectionKey: string | null;
    prompt: string;
    answer: string;
  }[];
}

const SECTION_LABEL: Record<string, string> = {
  "what-it-is": "What it is",
  "why-it-matters": "Why it matters",
  "key-ideas": "Key ideas",
  "worked-example": "Worked example",
  "common-mistakes": "Common mistakes",
  sources: "Sources",
};

export function QuizRunner({
  quiz,
  previous,
}: {
  quiz: { id: string; passingScore: number; xpReward: number; questions: QuizQuestionClient[] };
  previous: { score: number; passed: boolean } | null;
}) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<QuizResultClient | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const answered = Object.keys(answers).length;
  const total = quiz.questions.length;

  const reviewById = useMemo(() => {
    const map = new Map<string, QuizResultClient["review"][number]>();
    for (const item of result?.review ?? []) map.set(item.id, item);
    return map;
  }, [result]);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/wiki/quizzes/submit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          quizId: quiz.id,
          answers,
          idempotencyKey: `quiz:${quiz.id}:${Date.now()}`,
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error?.message ?? "Could not check the quiz.");
      setResult(data as QuizResultClient);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not check the quiz.");
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setAnswers({});
    setResult(null);
    setError(null);
  }

  return (
    <section id="quiz" className="panel p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="eyebrow">Check yourself</div>
          <h2 className="mt-1 font-display text-xl font-semibold tracking-tight">
            {total} questions, pass at {quiz.passingScore}%
          </h2>
          <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground">
            {previous
              ? previous.passed
                ? `You passed this one with ${previous.score}%. Try again any time.`
                : `Last attempt: ${previous.score}%. Nothing is lost by trying again.`
              : `A pass is worth ${quiz.xpReward} XP. Wrong answers point you back to the paragraph that covers them.`}
          </p>
        </div>
        {result && (
          <button
            type="button"
            onClick={reset}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1 text-[11px] text-muted-foreground transition hover:text-foreground"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Try again
          </button>
        )}
      </div>

      <ol className="mt-4 space-y-4">
        {quiz.questions.map((question, index) => {
          const outcome = reviewById.get(question.id);
          return (
            <li key={question.id} className="rounded-xl border border-white/[0.07] bg-white/[0.015] p-4">
              <div className="flex items-start gap-2">
                <span className="numeric mt-0.5 text-[11px] text-muted-foreground">{index + 1}.</span>
                <p className="text-[13px] font-medium leading-relaxed text-foreground">{question.prompt}</p>
              </div>

              <div className="mt-2.5 grid gap-1.5">
                {question.options.map((option) => {
                  const selected = answers[question.id] === option;
                  const isAnswer = outcome && outcome.answer === option;
                  const isWrongPick = outcome && selected && !outcome.correct;
                  return (
                    <label
                      key={option}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 text-[12.5px] leading-relaxed transition ${
                        isAnswer
                          ? "border-[hsl(152_68%_56%/0.55)] bg-[hsl(152_68%_56%/0.12)] text-foreground"
                          : isWrongPick
                            ? "border-[hsl(352_74%_60%/0.55)] bg-[hsl(352_74%_60%/0.1)] text-foreground"
                            : selected
                              ? "border-[hsl(196_90%_60%/0.5)] bg-[hsl(196_90%_60%/0.1)] text-foreground"
                              : "border-white/[0.07] text-foreground/75 hover:border-white/20"
                      }`}
                    >
                      <input
                        type="radio"
                        name={question.id}
                        value={option}
                        checked={selected}
                        disabled={!!result}
                        onChange={() => setAnswers((prev) => ({ ...prev, [question.id]: option }))}
                        className="mt-1 accent-[hsl(196_90%_60%)]"
                      />
                      <span className="flex-1">{option}</span>
                      {isAnswer && <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[hsl(152_68%_66%)]" />}
                      {isWrongPick && <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[hsl(352_80%_72%)]" />}
                    </label>
                  );
                })}
              </div>

              {outcome && (
                <div
                  className={`mt-2 rounded-lg border px-3 py-2 text-[12px] leading-relaxed ${
                    outcome.correct
                      ? "border-[hsl(152_68%_56%/0.3)] bg-[hsl(152_68%_56%/0.07)] text-foreground/85"
                      : "border-[hsl(352_74%_60%/0.3)] bg-[hsl(352_74%_60%/0.07)] text-foreground/85"
                  }`}
                >
                  {outcome.explanation}
                  {!outcome.correct && outcome.sectionKey && (
                    <Link
                      href={`#${outcome.sectionKey}`}
                      className="ml-1 whitespace-nowrap text-[hsl(196_90%_74%)] underline decoration-dotted hover:text-[hsl(196_90%_84%)]"
                    >
                      Read {SECTION_LABEL[outcome.sectionKey] ?? "that section"} again
                    </Link>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>

      {error && (
        <p className="mt-3 rounded-lg border border-[hsl(352_74%_60%/0.35)] bg-[hsl(352_74%_60%/0.08)] px-3 py-2 text-[12px] text-foreground/85">
          {error}
        </p>
      )}

      {result ? (
        <div
          aria-live="polite"
          className={`mt-4 rounded-xl border p-4 ${
            result.passed
              ? "border-[hsl(45_96%_66%/0.35)] bg-[hsl(45_96%_66%/0.08)]"
              : "border-white/10 bg-white/[0.03]"
          }`}
        >
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="font-display text-2xl font-semibold">{result.score}%</span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[hsl(45_96%_66%/0.35)] bg-[hsl(45_96%_66%/0.12)] px-2.5 py-1 text-[11px] font-semibold text-[hsl(45_96%_76%)]">
              <Sparkles className="h-3.5 w-3.5" />
              {result.xpAwarded > 0 ? `+${result.xpAwarded} XP` : result.alreadyAwarded ? "Already earned" : "No XP yet"}
            </span>
            <span className="numeric ml-auto text-[11px] text-muted-foreground">
              Level {result.level} · {result.totalXP} XP
              {result.streak.current > 1 ? ` · ${result.streak.current}-day streak` : ""}
            </span>
          </div>
          <p className="mt-2 text-[12.5px] leading-relaxed text-foreground/85">{result.feedback}</p>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button variant="signal" onClick={submit} disabled={busy || answered === 0}>
            {busy ? "Checking…" : `Check answers (${answered}/${total})`}
          </Button>
          <span className="text-[11.5px] text-muted-foreground">
            {answered === 0 ? "Answer at least one to check." : `${total - answered} left. You can change an answer before checking.`}
          </span>
        </div>
      )}
    </section>
  );
}
