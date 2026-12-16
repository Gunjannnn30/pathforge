import Link from "next/link";
import { starField, regionColors, STATE_STYLE } from "@/lib/visuals";
import type { RegionView, WorldView } from "@/server/services/world";

const STARS = starField(150, 11);

/** Background sky, shared by the atlas and the hub hero. */
export function Starfield({ className = "" }: { className?: string }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}>
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
      >
        {STARS.map((s, i) => (
          <circle
            key={i}
            cx={s.x}
            cy={s.y}
            r={s.r / 8}
            fill="hsl(45 40% 96%)"
            opacity={s.o}
            className="star-dot"
            style={{ ["--star-o" as string]: s.o, animationDelay: `${s.delay}s` }}
          />
        ))}
      </svg>
      <div className="absolute -left-24 top-0 h-[420px] w-[420px] rounded-full bg-[hsl(196_90%_55%/0.10)] blur-[90px]" />
      <div className="absolute -right-20 top-24 h-[380px] w-[380px] rounded-full bg-[hsl(268_90%_60%/0.10)] blur-[100px]" />
      <div className="absolute bottom-0 left-1/3 h-[300px] w-[300px] rounded-full bg-[hsl(45_90%_60%/0.07)] blur-[90px]" />
    </div>
  );
}

const VIEW_W = 1000;
const VIEW_H = 560;
const CENTER = { x: 500, y: 268 };
const ORBIT = { rx: 392, ry: 196 };

function regionPosition(index: number, total: number) {
  const angle = (index / Math.max(total, 1)) * Math.PI * 2 - Math.PI / 2;
  return {
    x: CENTER.x + Math.cos(angle) * ORBIT.rx,
    y: CENTER.y + Math.sin(angle) * ORBIT.ry,
  };
}

function territoryOffsets(count: number) {
  if (count <= 1) return [0];
  if (count === 2) return [-38, 38];
  if (count === 3) return [-58, 0, 58];
  return [-72, -24, 24, 72];
}

function Constellation({
  region,
  position,
}: {
  region: RegionView;
  position: { x: number; y: number };
}) {
  const colors = regionColors(region.slug);
  const offsets = territoryOffsets(region.territories.length);
  const dim = !region.unlocked;

  return (
    <g opacity={dim ? 0.42 : 1}>
      {/* Region halo */}
      <circle
        cx={position.x}
        cy={position.y}
        r={region.territories.length > 1 ? 84 : 62}
        fill={colors.faint}
        stroke={colors.soft}
        strokeDasharray={dim ? "3 6" : undefined}
      />
      <circle cx={position.x} cy={position.y} r={2.5} fill={colors.core} opacity={0.9} />

      {region.territories.map((territory, tIndex) => {
        const tx = position.x + offsets[tIndex]!;
        const ty = position.y + (region.territories.length > 1 ? 14 : 0);
        const ringR = 12 + Math.min(territory.nodeCount, 6) * 1.2;
        const circumference = 2 * Math.PI * ringR;
        const filled = (territory.progressPct / 100) * circumference;
        const nodeDots = territory.nodes.slice(0, 8);
        const style =
          territory.state === "mastered"
            ? STATE_STYLE.mastered
            : territory.state === "review_due"
              ? STATE_STYLE.review_due
              : territory.state === "completed"
                ? STATE_STYLE.demonstrated
                : territory.state === "in_progress"
                  ? STATE_STYLE.in_progress
                  : STATE_STYLE.available;

        return (
          <a key={territory.id} href={`/world/roadmaps/${territory.id}`}>
            <g className="cursor-pointer transition-opacity hover:opacity-100" opacity={0.95}>
              <title>{`${territory.title} — ${style.label} · ${territory.progressPct}%`}</title>
              <line
                x1={position.x}
                y1={position.y}
                x2={tx}
                y2={ty}
                stroke={colors.soft}
                strokeWidth={0.8}
              />
              <circle
                cx={tx}
                cy={ty}
                r={ringR}
                fill="hsl(240 30% 8% / 0.85)"
                stroke="hsl(45 30% 92% / 0.14)"
                strokeWidth={1}
              />
              <circle
                cx={tx}
                cy={ty}
                r={ringR}
                fill="none"
                stroke={style.color}
                strokeWidth={2}
                strokeLinecap="round"
                strokeDasharray={`${filled} ${circumference}`}
                transform={`rotate(-90 ${tx} ${ty})`}
                opacity={0.95}
              />
              {territory.state === "mastered" && (
                <circle cx={tx} cy={ty} r={ringR + 3} fill="none" stroke={style.color} strokeWidth={0.7} opacity={0.55} />
              )}
              {nodeDots.map((node, nIndex) => {
                const angle = (nIndex / Math.max(nodeDots.length, 1)) * Math.PI * 2 - Math.PI / 2;
                const nr = ringR + 7;
                const nodeStyle = STATE_STYLE[node.state];
                return (
                  <circle
                    key={node.id}
                    cx={tx + Math.cos(angle) * nr}
                    cy={ty + Math.sin(angle) * nr}
                    r={node.state === "mastered" ? 2.1 : 1.6}
                    fill={nodeStyle.color}
                    opacity={node.state === "unknown" ? 0.35 : 0.95}
                  />
                );
              })}
            </g>
          </a>
        );
      })}

      <text
        x={position.x}
        y={position.y + 52}
        textAnchor="middle"
        className="select-none"
        fill={colors.text}
        style={{ fontSize: 10, letterSpacing: "0.16em", textTransform: "uppercase" }}
      >
        {region.title.replace(/^The\s+/, "").toUpperCase()}
      </text>
      <text
        x={position.x}
        y={position.y + 66}
        textAnchor="middle"
        fill="hsl(240 6% 62%)"
        style={{ fontSize: 8.5, letterSpacing: "0.08em" }}
      >
        {dim
          ? `Opens at level ${region.unlockLevel}`
          : `${region.territories.length} ${region.territories.length === 1 ? "territory" : "territories"} · ${region.progressPct}%`}
      </text>
    </g>
  );
}

/**
 * The atlas: one sky holding every region, with territories as stars and each
 * territory's nodes as satellites. Every mark is a link into real content.
 */
export function WorldMap({ world }: { world: WorldView }) {
  const regions = world.regions;

  return (
    <div className="panel panel-lit sky-map relative">
      <Starfield />
      <div className="relative p-4 sm:p-6">
        <div className="mb-2 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="eyebrow">Your learning universe</div>
            <h2 className="font-display text-xl font-semibold text-foreground sm:text-2xl">
              The Atlas of Pathforge
            </h2>
          </div>
          <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
            <span className="numeric">
              {world.totals.unlockedRegions}/{world.totals.regions} regions open
            </span>
            <span className="h-3 w-px bg-white/10" />
            <span className="numeric">{world.totals.demonstrated} demonstrated</span>
            <span className="h-3 w-px bg-white/10" />
            <span className="numeric">{world.totals.mastered} mastered</span>
          </div>
        </div>

        <svg
          viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
          className="w-full"
          role="img"
          aria-label="Map of your learning regions and territories"
        >
          <defs>
            <radialGradient id="atlas-core" cx="50%" cy="45%" r="60%">
              <stop offset="0%" stopColor="hsl(45 90% 80%)" stopOpacity="0.10" />
              <stop offset="100%" stopColor="hsl(45 90% 80%)" stopOpacity="0" />
            </radialGradient>
          </defs>

          <ellipse cx={CENTER.x} cy={CENTER.y} rx={ORBIT.rx + 40} ry={ORBIT.ry + 40} fill="url(#atlas-core)" />
          {[1.08, 0.78, 0.5].map((scale) => (
            <ellipse
              key={scale}
              cx={CENTER.x}
              cy={CENTER.y}
              rx={ORBIT.rx * scale}
              ry={ORBIT.ry * scale}
              fill="none"
              stroke="hsl(45 40% 92% / 0.07)"
              strokeDasharray="2 8"
            />
          ))}

          {/* Trade routes between neighbouring regions */}
          {regions.map((region, index) => {
            const a = regionPosition(index, regions.length);
            const b = regionPosition((index + 1) % regions.length, regions.length);
            return (
              <line
                key={region.id}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke="hsl(45 40% 92% / 0.05)"
                strokeDasharray="1 7"
              />
            );
          })}

          {regions.map((region, index) => (
            <Constellation
              key={region.id}
              region={region}
              position={regionPosition(index, regions.length)}
            />
          ))}
        </svg>
      </div>
    </div>
  );
}

/** Legend for the eight node states, used under the atlas. */
export function StateLegend({ compact = false }: { compact?: boolean }) {
  const entries = (
    [
      "available",
      "discovered",
      "in_progress",
      "practiced",
      "demonstrated",
      "mastered",
      "review_due",
      "unknown",
    ] as const
  ).map((state) => ({ state, style: STATE_STYLE[state] }));

  return (
    <div className={`flex flex-wrap items-center gap-x-4 gap-y-2 ${compact ? "text-[10px]" : "text-[11px]"}`}>
      {entries.map(({ state, style }) => (
        <span key={state} className="inline-flex items-center gap-1.5 text-muted-foreground">
          <span
            className="inline-block h-1.5 w-1.5 rounded-full"
            style={{ background: style.color, boxShadow: `0 0 8px ${style.glow}` }}
          />
          {style.label}
        </span>
      ))}
    </div>
  );
}

/** Region strip: the same world, as a scannable list for people who prefer it. */
export function RegionStrip({ world }: { world: WorldView }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {world.regions.map((region) => {
        const colors = regionColors(region.slug);
        return (
          <Link
            key={region.id}
            href={`/world#${region.slug}`}
            className="panel group p-4 transition hover:border-white/20"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div
                  className="truncate font-display text-sm font-semibold"
                  style={{ color: colors.text }}
                >
                  {region.title}
                </div>
                <div className="mt-0.5 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  {region.unlocked ? `${region.territories.length} territories` : `Level ${region.unlockLevel}`}
                </div>
              </div>
              <div
                className="numeric shrink-0 text-xs font-semibold"
                style={{ color: colors.core }}
              >
                {region.progressPct}%
              </div>
            </div>
            <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/[0.06]">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${region.progressPct}%`,
                  background: `linear-gradient(90deg, ${colors.soft}, ${colors.core})`,
                }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[10px] text-muted-foreground">
              <span>{region.state.replace("_", " ")}</span>
              <span className="opacity-0 transition group-hover:opacity-100">Open →</span>
            </div>
          </Link>
        );
      })}
    </div>
  );
}
