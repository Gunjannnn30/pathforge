/**
 * Visual language for the Pathforge world.
 *
 * One source of truth for how a progression state and a region look, so the
 * map, the skill tree, the hub, and the badges never drift apart.
 */

export type NodeStateName =
  | "unknown"
  | "available"
  | "discovered"
  | "in_progress"
  | "practiced"
  | "demonstrated"
  | "mastered"
  | "review_due";

export type AreaStateName =
  | "unexplored"
  | "available"
  | "in_progress"
  | "completed"
  | "mastered"
  | "review_due";

export interface StateStyle {
  label: string;
  /** Solid colour for SVG fills and dots. */
  color: string;
  /** Translucent colour for halos and fills. */
  glow: string;
  /** Tailwind classes for chips and badges. */
  chip: string;
  /** One-line meaning, used in legends and tooltips. */
  hint: string;
}

export const STATE_STYLE: Record<NodeStateName, StateStyle> = {
  unknown: {
    label: "Unexplored",
    color: "hsl(240 6% 52%)",
    glow: "hsl(240 6% 52% / 0.18)",
    chip: "border-white/10 bg-white/[0.03] text-muted-foreground",
    hint: "Locked by a prerequisite. You can inspect what it needs.",
  },
  available: {
    label: "Available",
    color: "hsl(190 92% 60%)",
    glow: "hsl(190 92% 60% / 0.22)",
    chip: "border-cyan-300/30 bg-cyan-400/10 text-cyan-200",
    hint: "Open now. This is where you can begin.",
  },
  discovered: {
    label: "Discovered",
    color: "hsl(205 82% 70%)",
    glow: "hsl(205 82% 70% / 0.2)",
    chip: "border-sky-300/30 bg-sky-400/10 text-sky-200",
    hint: "Lesson studied. Pass the check to go deeper.",
  },
  in_progress: {
    label: "In progress",
    color: "hsl(172 72% 56%)",
    glow: "hsl(172 72% 56% / 0.22)",
    chip: "border-teal-300/30 bg-teal-400/10 text-teal-200",
    hint: "You understand the basics. Practice will make it stick.",
  },
  practiced: {
    label: "Practiced",
    color: "hsl(42 92% 62%)",
    glow: "hsl(42 92% 62% / 0.24)",
    chip: "border-amber-300/30 bg-amber-400/10 text-amber-200",
    hint: "The work is done. A demanding assessment proves it.",
  },
  demonstrated: {
    label: "Demonstrated",
    color: "hsl(152 68% 54%)",
    glow: "hsl(152 68% 54% / 0.24)",
    chip: "border-emerald-300/30 bg-emerald-400/10 text-emerald-200",
    hint: "Proven under assessment. Keep it warm with a review.",
  },
  mastered: {
    label: "Mastered",
    color: "hsl(45 96% 66%)",
    glow: "hsl(45 96% 66% / 0.3)",
    chip: "border-yellow-300/40 bg-yellow-300/15 text-yellow-100",
    hint: "Retained over time. This node is complete.",
  },
  review_due: {
    label: "Review due",
    color: "hsl(22 92% 64%)",
    glow: "hsl(22 92% 64% / 0.22)",
    chip: "border-orange-300/30 bg-orange-400/10 text-orange-200",
    hint: "A gentle nudge to revisit this and keep the knowledge.",
  },
};

export const AREA_STYLE: Record<AreaStateName, StateStyle> = {
  unexplored: STATE_STYLE.unknown,
  available: STATE_STYLE.available,
  in_progress: STATE_STYLE.in_progress,
  completed: STATE_STYLE.demonstrated,
  mastered: STATE_STYLE.mastered,
  review_due: STATE_STYLE.review_due,
};

export interface RegionPalette {
  hue: number;
  sat: number;
  name: string;
}

/**
 * Region palettes. Regions are configured in the content system; this map gives
 * each known region a distinct sky colour and falls back to the region's own
 * `theme` token for anything new.
 */
export const REGION_PALETTES: Record<string, RegionPalette> = {
  "code-kingdom": { hue: 168, sat: 72, name: "verdant" },
  "intelligence-frontier": { hue: 268, sat: 74, name: "violet" },
  "data-realm": { hue: 196, sat: 80, name: "teal" },
  "systems-frontier": { hue: 220, sat: 66, name: "steel" },
  "product-guild": { hue: 34, sat: 88, name: "amber" },
  "security-citadel": { hue: 352, sat: 74, name: "crimson" },
  "design-district": { hue: 322, sat: 72, name: "rose" },
  "business-frontier": { hue: 88, sat: 52, name: "olive" },
};

const FALLBACK_HUES = [168, 268, 196, 220, 34, 352, 322, 88];

export function regionHue(slug: string): number {
  const known = REGION_PALETTES[slug];
  if (known) return known.hue;
  let hash = 0;
  for (let i = 0; i < slug.length; i += 1) hash = (hash * 31 + slug.charCodeAt(i)) % 9973;
  return FALLBACK_HUES[hash % FALLBACK_HUES.length]!;
}

export function regionColors(slug: string) {
  const hue = regionHue(slug);
  return {
    core: `hsl(${hue} 82% 66%)`,
    soft: `hsl(${hue} 82% 66% / 0.22)`,
    deep: `hsl(${hue} 62% 22%)`,
    faint: `hsl(${hue} 82% 66% / 0.08)`,
    text: `hsl(${hue} 70% 78%)`,
  };
}

/** Deterministic pseudo-random stars so server and client render identically. */
export function starField(count: number, seed = 7) {
  let state = seed;
  const next = () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
  return Array.from({ length: count }, () => ({
    x: Math.round(next() * 1000) / 10,
    y: Math.round(next() * 1000) / 10,
    r: Math.round((0.4 + next() * 1.3) * 10) / 10,
    o: Math.round((0.15 + next() * 0.6) * 100) / 100,
    delay: Math.round(next() * 60) / 10,
  }));
}
