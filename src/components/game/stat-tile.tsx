import type { ReactNode } from "react";

export function StatTile({
  label,
  value,
  hint,
  accent = "signal",
  children,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  accent?: "signal" | "xp" | "emerald" | "orange";
  children?: ReactNode;
}) {
  const dot = {
    signal: "bg-[hsl(196_90%_62%)]",
    xp: "bg-[hsl(45_96%_66%)]",
    emerald: "bg-[hsl(152_68%_56%)]",
    orange: "bg-[hsl(22_92%_64%)]",
  }[accent];

  return (
    <div className="panel p-4">
      <div className="flex items-center gap-1.5">
        <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
        <span className="eyebrow">{label}</span>
      </div>
      <div className="mt-2 font-display text-2xl font-semibold text-foreground numeric">{value}</div>
      {hint && <div className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{hint}</div>}
      {children}
    </div>
  );
}
