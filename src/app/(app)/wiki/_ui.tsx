import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Small shared pieces for the wiki pages: the accent per track, the search
 * box, and the chips that carry state.
 */

const ACCENTS: Record<string, { text: string; border: string; bg: string; dot: string }> = {
  signal: { text: "text-[hsl(196_90%_76%)]", border: "border-[hsl(196_90%_60%/0.35)]", bg: "bg-[hsl(196_90%_60%/0.1)]", dot: "bg-[hsl(196_90%_64%)]" },
  primary: { text: "text-[hsl(268_84%_80%)]", border: "border-[hsl(268_84%_68%/0.35)]", bg: "bg-[hsl(268_84%_68%/0.1)]", dot: "bg-[hsl(268_84%_70%)]" },
  accent: { text: "text-[hsl(152_68%_74%)]", border: "border-[hsl(152_68%_56%/0.35)]", bg: "bg-[hsl(152_68%_56%/0.1)]", dot: "bg-[hsl(152_68%_60%)]" },
  secondary: { text: "text-[hsl(22_92%_74%)]", border: "border-[hsl(22_92%_64%/0.35)]", bg: "bg-[hsl(22_92%_64%/0.1)]", dot: "bg-[hsl(22_92%_68%)]" },
  xp: { text: "text-[hsl(45_96%_76%)]", border: "border-[hsl(45_96%_66%/0.35)]", bg: "bg-[hsl(45_96%_66%/0.1)]", dot: "bg-[hsl(45_96%_70%)]" },
  danger: { text: "text-[hsl(352_80%_78%)]", border: "border-[hsl(352_74%_60%/0.35)]", bg: "bg-[hsl(352_74%_60%/0.1)]", dot: "bg-[hsl(352_74%_64%)]" },
  muted: { text: "text-foreground/75", border: "border-white/15", bg: "bg-white/[0.05]", dot: "bg-white/40" },
};

export function accent(theme: string) {
  return ACCENTS[theme] ?? ACCENTS.signal!;
}

export function SearchBox({ initial = "", compact = false }: { initial?: string; compact?: boolean }) {
  return (
    <form action="/wiki/search" method="get" role="search" className="w-full">
      <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 focus-within:border-[hsl(196_90%_60%/0.5)]">
        <span aria-hidden className="text-muted-foreground">⌕</span>
        <input
          type="search"
          name="q"
          defaultValue={initial}
          placeholder={compact ? "Search the wiki" : "Search topics, quizzes and your notes"}
          aria-label="Search the wiki"
          className="min-w-0 flex-1 bg-transparent text-[13px] text-foreground placeholder:text-muted-foreground focus:outline-none"
        />
        <button
          type="submit"
          className="shrink-0 rounded-lg border border-white/10 px-2.5 py-1 text-[11px] text-muted-foreground transition hover:text-foreground"
        >
          Search
        </button>
      </div>
    </form>
  );
}

export function Chip({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "core" | "passed" | "note" }) {
  const styles = {
    neutral: "border-white/10 text-muted-foreground",
    core: "border-[hsl(45_96%_66%/0.35)] bg-[hsl(45_96%_66%/0.1)] text-[hsl(45_96%_76%)]",
    passed: "border-[hsl(152_68%_56%/0.35)] bg-[hsl(152_68%_56%/0.1)] text-[hsl(152_68%_72%)]",
    note: "border-[hsl(268_84%_68%/0.35)] bg-[hsl(268_84%_68%/0.1)] text-[hsl(268_84%_80%)]",
  }[tone];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] ${styles}`}>
      {children}
    </span>
  );
}

export function Crumb({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
      {items.map((item, index) => (
        <span key={`${item.label}-${index}`} className="flex items-center gap-2">
          {index > 0 && <span aria-hidden>/</span>}
          {item.href ? (
            <Link href={item.href} className="hover:text-foreground">
              {item.label}
            </Link>
          ) : (
            <span className="text-foreground/80">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}

export function ProgressBar({ value, total, tone = "signal" }: { value: number; total: number; tone?: string }) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  const fill =
    tone === "xp"
      ? "from-[hsl(45_96%_60%)] to-[hsl(45_96%_72%)]"
      : "from-[hsl(196_90%_56%)] to-[hsl(268_84%_68%)]";
  return (
    <div>
      <div className="flex items-baseline justify-between text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
        <span>{value} of {total} quizzes passed</span>
        <span className="numeric">{pct}%</span>
      </div>
      <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
        <div className={`h-full rounded-full bg-gradient-to-r ${fill}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
