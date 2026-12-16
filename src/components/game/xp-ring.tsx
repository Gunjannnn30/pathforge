import type { ReactNode } from "react";

/** Level ring: XP progress as an arc, with the level in the middle. */
export function XPRing({
  level,
  progressPct,
  size = 112,
  stroke = 6,
  children,
}: {
  level: number;
  progressPct: number;
  size?: number;
  stroke?: number;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const filled = (Math.min(100, Math.max(0, progressPct)) / 100) * c;

  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <defs>
          <linearGradient id="xp-ring-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="hsl(196 90% 62%)" />
            <stop offset="60%" stopColor="hsl(45 96% 66%)" />
            <stop offset="100%" stopColor="hsl(152 68% 56%)" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="hsl(0 0% 100% / 0.08)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#xp-ring-grad)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${filled} ${c}`}
          style={{ filter: "drop-shadow(0 0 6px hsl(196 90% 60% / 0.55))" }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        {children ?? (
          <>
            <div className="numeric font-display text-2xl font-bold leading-none text-foreground">{level}</div>
            <div className="mt-0.5 text-[9px] uppercase tracking-[0.18em] text-muted-foreground">level</div>
          </>
        )}
      </div>
    </div>
  );
}
