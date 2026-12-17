/**
 * Assembles the wiki content: seven tracks, their topics, and the quiz
 * generated for each topic.
 *
 * Everything here is derived from the authored files in this folder, so the
 * database is reproducible: run the seed again and you get the same rows.
 * `CONTENT_VERSION` changes whenever any authored word changes, which lets a
 * deploy decide whether it needs to seed again.
 */

import { createHash } from "node:crypto";
import type { Depth, Diagram, QuizQuestionInput, TopicInput, TrackInput } from "./types";
import { frontend } from "./frontend";
import { backend } from "./backend";
import { python } from "./python";
import { aiEngineer } from "./ai-engineer";
import { dataAnalyst } from "./data-analyst";
import { devops } from "./devops";
import { productManager } from "./product-manager";

export type { Diagram, TopicInput, TrackInput };

export const WIKI_TRACKS: TrackInput[] = [
  frontend,
  backend,
  python,
  aiEngineer,
  dataAnalyst,
  devops,
  productManager,
];

export interface BuiltQuestion {
  type: string;
  prompt: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  sectionKey: string;
  order: number;
  points: number;
}

export interface BuiltTopic {
  slug: string;
  title: string;
  groupTitle: string;
  depth: Depth;
  summary: string;
  why: string;
  ideas: string[];
  example: string | null;
  code: string | null;
  codeLanguage: string | null;
  mistakes: string[];
  sources: [string, string][];
  covers: string[];
  diagram: Diagram | null;
  seeAlso: [string, string][];
  readMinutes: number;
  position: number;
  searchText: string;
  quiz: { passingScore: number; xpReward: number; questions: BuiltQuestion[] };
}

export interface BuiltTrack extends Omit<TrackInput, "topics"> {
  topics: BuiltTopic[];
}

/** A small deterministic hash, so distractor choice is stable between runs. */
function hash(input: string): number {
  let value = 0;
  for (let i = 0; i < input.length; i += 1) {
    value = (value * 31 + input.charCodeAt(i)) % 1000003;
  }
  return value;
}

function uniquePush(list: string[], value: string, exclude: Set<string>) {
  const clean = value.trim();
  if (!clean || exclude.has(clean) || list.includes(clean)) return;
  list.push(clean);
}

function pickDistractors<T>(pool: T[], seed: string, count: number, keyOf: (item: T) => string): T[] {
  const start = hash(seed) % Math.max(pool.length, 1);
  const picked: T[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < pool.length && picked.length < count; i += 1) {
    const item = pool[(start + i) % pool.length]!;
    const key = keyOf(item);
    if (seen.has(key)) continue;
    seen.add(key);
    picked.push(item);
  }
  return picked;
}

/**
 * Builds the quiz for one topic from its own content plus its neighbours.
 *
 * Four question types, all answerable from the entry itself:
 *  - definition: which line describes this topic
 *  - identify: which topic does this line describe
 *  - mistake: which of these is a mistake people make with it
 *  - idea: which of these is one of its key ideas
 *
 * Neighbours from the same track supply the wrong answers, which keeps the
 * distractors plausible without inventing anything.
 */
function buildQuestions(topic: TopicInput, peers: TopicInput[], fallbackPool: TopicInput[] = []): BuiltQuestion[] {
  const questions: BuiltQuestion[] = [];
  const sameGroup = peers.filter((p) => p.group === topic.group);
  const otherGroup = peers.filter((p) => p.group !== topic.group);
  const wide = [...peers, ...fallbackPool];
  const poolForDefinition = sameGroup.length >= 3 ? sameGroup : peers.length >= 3 ? peers : wide;

  const push = (question: Omit<BuiltQuestion, "order" | "points">) => {
    questions.push({ ...question, order: questions.length + 1, points: 1 });
  };

  // Authored questions first: they are the sharpest.
  for (const authored of topic.quiz ?? []) {
    push({
      type: authored.type,
      prompt: authored.prompt,
      options: authored.options,
      correctAnswer: authored.answer,
      explanation: authored.explanation,
      sectionKey: authored.section ?? "key-ideas",
    });
  }

  // 1. Which line describes this topic?
  const definitionOptions: string[] = [topic.summary];
  const seenDefinitions = new Set([topic.summary]);
  for (const peer of pickDistractors([...poolForDefinition, ...wide], `${topic.slug}:def`, 24, (p) => p.slug)) {
    uniquePush(definitionOptions, peer.summary, seenDefinitions);
    if (definitionOptions.length === 4) break;
  }
  if (definitionOptions.length === 4) {
    push({
      type: "definition",
      prompt: `Which line best describes ${topic.title}?`,
      options: shuffle(definitionOptions, `${topic.slug}:def`),
      correctAnswer: topic.summary,
      explanation: topic.why,
      sectionKey: "what-it-is",
    });
  }

  // 2. Which topic does this line describe?
  const identifyOptions: string[] = [topic.title];
  const seenTitles = new Set([topic.title]);
  for (const peer of pickDistractors([...poolForDefinition, ...wide], `${topic.slug}:id`, 24, (p) => p.slug)) {
    uniquePush(identifyOptions, peer.title, seenTitles);
    if (identifyOptions.length === 4) break;
  }
  if (identifyOptions.length === 4) {
    push({
      type: "identify",
      prompt: `Which topic does this describe? "${topic.summary}"`,
      options: shuffle(identifyOptions, `${topic.slug}:id`),
      correctAnswer: topic.title,
      explanation: topic.why,
      sectionKey: "what-it-is",
    });
  }

  // 3. Which of these is a common mistake with this topic?
  if (topic.mistakes.length > 0) {
    const mistakeOptions: string[] = [topic.mistakes[0]!];
    const seenMistakes = new Set([topic.mistakes[0]!]);
    for (const peer of pickDistractors(wide, `${topic.slug}:mistake`, 40, (p) => p.slug)) {
      if (!peer.mistakes[0]) continue;
      uniquePush(mistakeOptions, peer.mistakes[0], seenMistakes);
      if (mistakeOptions.length === 4) break;
    }
    if (mistakeOptions.length === 4) {
      push({
        type: "mistake",
        prompt: `Which of these is a common mistake when using ${topic.title}?`,
        options: shuffle(mistakeOptions, `${topic.slug}:mistake`),
        correctAnswer: topic.mistakes[0]!,
        explanation: `${topic.mistakes[0]} The other options are mistakes people make with other topics.`,
        sectionKey: "common-mistakes",
      });
    }
  }

  // 4. Which of these is one of its key ideas?
  if (topic.ideas.length > 0) {
    const ideaOptions: string[] = [topic.ideas[0]!];
    const seenIdeas = new Set([topic.ideas[0]!]);
    const ideaPool = otherGroup.length >= 3 ? [...otherGroup, ...wide] : wide;
    for (const peer of pickDistractors(ideaPool, `${topic.slug}:idea`, 40, (p) => p.slug)) {
      const idea = peer.ideas[0];
      if (!idea) continue;
      uniquePush(ideaOptions, idea, seenIdeas);
      if (ideaOptions.length === 4) break;
    }
    if (ideaOptions.length === 4) {
      push({
        type: "idea",
        prompt: `Which of these is one of the key ideas in ${topic.title}?`,
        options: shuffle(ideaOptions, `${topic.slug}:idea`),
        correctAnswer: topic.ideas[0]!,
        explanation: `The other options are key ideas from other topics. Read the key ideas section again if this one was not obvious.`,
        sectionKey: "key-ideas",
      });
    }
  }

  return questions;
}

function shuffle(items: string[], seed: string): string[] {
  const out = [...items];
  let state = hash(seed) + 7;
  for (let i = out.length - 1; i > 0; i -= 1) {
    state = (state * 1103515245 + 12345) % 2147483648;
    const j = state % (i + 1);
    const a = out[i]!;
    out[i] = out[j]!;
    out[j] = a;
  }
  return out;
}

function words(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

function buildTopic(topic: TopicInput, peers: TopicInput[], position: number, fallbackPool: TopicInput[] = []): BuiltTopic {
  const searchText = [
    topic.title,
    topic.summary,
    topic.why,
    ...topic.ideas,
    topic.example ?? "",
    ...topic.mistakes,
    topic.covers.join(" "),
  ]
    .join(" \n ")
    .slice(0, 20000);

  const bodyWords =
    words(topic.summary) + words(topic.why) + topic.ideas.reduce((n, idea) => n + words(idea), 0) +
    topic.mistakes.reduce((n, mistake) => n + words(mistake), 0) + words(topic.example ?? "");

  const questions = buildQuestions(topic, peers, fallbackPool);

  return {
    slug: topic.slug,
    title: topic.title,
    groupTitle: topic.group,
    depth: topic.depth,
    summary: topic.summary,
    why: topic.why,
    ideas: topic.ideas,
    example: topic.example ?? null,
    code: topic.code ?? null,
    codeLanguage: topic.language ?? null,
    mistakes: topic.mistakes,
    sources: topic.sources,
    covers: topic.covers,
    diagram: topic.diagram ?? null,
    seeAlso: topic.seeAlso ?? [],
    readMinutes: Math.max(2, Math.round(bodyWords / 180) + 1),
    position,
    searchText,
    quiz: {
      passingScore: 70,
      xpReward: topic.depth === "core" ? 15 : topic.depth === "standard" ? 12 : 10,
      questions,
    },
  };
}

export function buildWiki(): BuiltTrack[] {
  const everyTopic = WIKI_TRACKS.flatMap((track) => track.topics);
  return WIKI_TRACKS.map((track) => ({
    ...track,
    topics: track.topics.map((topic, index) => buildTopic(topic, track.topics, index + 1, everyTopic)),
  }));
}

export function contentVersion(): string {
  const digest = createHash("sha256").update(JSON.stringify(buildWiki())).digest("hex");
  return digest.slice(0, 16);
}

export type { QuizQuestionInput };
