/**
 * Types and helpers for the wiki content.
 *
 * Content lives in `prisma/wiki/<track>.ts` as plain data so it can be
 * reviewed in a diff, generated into the database by the seed, and checked
 * against the roadmap.sh node list it came from (scripts/verify-wiki.ts).
 *
 * The words are ours: roadmap.sh supplies the topic tree, not the prose.
 */

export type Diagram =
  | { kind: "flow"; title: string; steps: string[] }
  | { kind: "layers"; title: string; layers: string[] }
  | { kind: "compare"; title: string; left: Side; right: Side }
  | { kind: "branch"; title: string; root: string; nodes: string[] };

export interface Side {
  label: string;
  points: string[];
}

/** Diagram shorthands, so content files stay readable. */
export const d = {
  flow: (title: string, steps: string[]): Diagram => ({ kind: "flow", title, steps }),
  layers: (title: string, layers: string[]): Diagram => ({ kind: "layers", title, layers }),
  compare: (title: string, leftLabel: string, leftPoints: string[], rightLabel: string, rightPoints: string[]): Diagram => ({
    kind: "compare",
    title,
    left: { label: leftLabel, points: leftPoints },
    right: { label: rightLabel, points: rightPoints },
  }),
  branch: (title: string, root: string, nodes: string[]): Diagram => ({ kind: "branch", title, root, nodes }),
};

export type Depth = "core" | "standard" | "brief";

export interface TopicInput {
  /** URL segment. Unique across the whole wiki. */
  slug: string;
  title: string;
  /** Section of the track this entry sits in. */
  group: string;
  depth: Depth;
  /** roadmap.sh node labels this entry answers for. */
  covers: string[];
  /** One plain sentence: what it is and why you would learn it. */
  summary: string;
  /** Why it matters, in two or three short sentences. */
  why: string;
  /** Key ideas. One idea per line, no more than five. */
  ideas: string[];
  /** A worked example in words. */
  example?: string;
  /** A short snippet, only where code makes it clearer than words. */
  code?: string;
  language?: string;
  /** Common mistakes, written as things people actually do. */
  mistakes: string[];
  /** Two or three good sources. Label and URL. */
  sources: [string, string][];
  diagram?: Diagram;
  /** Where the same idea is covered in more depth: label and wiki path. */
  seeAlso?: [string, string][];
  /** Extra authored quiz questions on top of the generated set. */
  quiz?: QuizQuestionInput[];
}

export interface QuizQuestionInput {
  type: "applied" | "definition" | "mistake" | "identify";
  prompt: string;
  options: string[];
  answer: string;
  explanation: string;
  section?: string;
}

export interface TrackInput {
  slug: string;
  title: string;
  /** One plain line for the track card. */
  tagline: string;
  description: string;
  role: string;
  theme: string;
  icon: string;
  order: number;
  difficulty: "INTRODUCTORY" | "FOUNDATIONAL" | "INTERMEDIATE" | "ADVANCED" | "MASTERY";
  /** The roadmap.sh roadmap this tree comes from. */
  sourceUrl: string;
  /** roadmap.sh labels deliberately left out, with the reason. */
  skipped?: { label: string; reason: string }[];
  topics: TopicInput[];
}

export function defineTrack(track: TrackInput): TrackInput {
  return track;
}

/** Anchor ids used by "revisit this section" links after a wrong answer. */
export const SECTION_ANCHORS = {
  what: "what-it-is",
  why: "why-it-matters",
  ideas: "key-ideas",
  example: "worked-example",
  mistakes: "common-mistakes",
  sources: "sources",
} as const;
