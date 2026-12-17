/**
 * Wiki queries and mutations: tracks, topics, quizzes, notes and search.
 *
 * Content reads are cached (they are the same for every learner), user state
 * is read live, and every quiz score is computed here on the server. The
 * client never sees a correct answer before it submits.
 */

import { Prisma } from "@prisma/client";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { notFound } from "@/lib/errors";
import { awardXP } from "./reward";
import { recordStreak } from "./streak";

// ---------------------------------------------------------------------------
// Cached content reads (no user data in these payloads)
// ---------------------------------------------------------------------------

export interface TrackCard {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  role: string | null;
  theme: string;
  icon: string;
  difficulty: string;
  sourceUrl: string;
  topicCount: number;
  coreCount: number;
  order: number;
}

export const listTracksCached = unstable_cache(
  async (): Promise<TrackCard[]> => {
    const tracks = await prisma.wikiTrack.findMany({
      where: { isPublished: true },
      orderBy: { order: "asc" },
      include: {
        _count: { select: { topics: { where: { isPublished: true } } } },
        topics: { where: { isPublished: true, depth: "core" }, select: { id: true } },
      },
    });
    return tracks.map((track) => ({
      id: track.id,
      slug: track.slug,
      title: track.title,
      tagline: track.tagline,
      description: track.description,
      role: track.role,
      theme: track.theme,
      icon: track.icon,
      difficulty: track.difficulty,
      sourceUrl: track.sourceUrl,
      topicCount: track._count.topics,
      coreCount: track.topics.length,
      order: track.order,
    }));
  },
  ["wiki:tracks"],
  { revalidate: 3600, tags: ["wiki"] },
);

export interface TrackTopicRow {
  id: string;
  slug: string;
  title: string;
  summary: string;
  depth: string;
  groupTitle: string;
  readMinutes: number;
  position: number;
  covers: string[];
  quizId: string | null;
  questionCount: number;
}

export interface TrackDetail {
  track: TrackCard;
  groups: { title: string; topics: TrackTopicRow[] }[];
}

export const getTrackCached = unstable_cache(
  async (slug: string): Promise<TrackDetail | null> => {
    const track = await prisma.wikiTrack.findUnique({
      where: { slug },
      include: {
        topics: {
          where: { isPublished: true },
          orderBy: { position: "asc" },
          include: { quiz: { select: { id: true, questionCount: true } } },
        },
      },
    });
    if (!track || !track.isPublished) return null;

    const rows: TrackTopicRow[] = track.topics.map((topic) => ({
      id: topic.id,
      slug: topic.slug,
      title: topic.title,
      summary: topic.summary,
      depth: topic.depth,
      groupTitle: topic.groupTitle,
      readMinutes: topic.readMinutes,
      position: topic.position,
      covers: Array.isArray(topic.covers) ? (topic.covers as unknown[]).map(String) : [],
      quizId: topic.quiz?.id ?? null,
      questionCount: topic.quiz?.questionCount ?? 0,
    }));

    const groups: { title: string; topics: TrackTopicRow[] }[] = [];
    for (const row of rows) {
      const last = groups[groups.length - 1];
      if (last && last.title === row.groupTitle) last.topics.push(row);
      else groups.push({ title: row.groupTitle, topics: [row] });
    }

    return {
      track: {
        id: track.id,
        slug: track.slug,
        title: track.title,
        tagline: track.tagline,
        description: track.description,
        role: track.role,
        theme: track.theme,
        icon: track.icon,
        difficulty: track.difficulty,
        sourceUrl: track.sourceUrl,
        topicCount: rows.length,
        coreCount: rows.filter((row) => row.depth === "core").length,
        order: track.order,
      },
      groups,
    };
  },
  ["wiki:track"],
  { revalidate: 3600, tags: ["wiki"] },
);

export interface TopicDetail {
  id: string;
  slug: string;
  title: string;
  groupTitle: string;
  depth: string;
  summary: string;
  why: string;
  ideas: string[];
  example: string | null;
  code: string | null;
  codeLanguage: string | null;
  mistakes: string[];
  sources: [string, string][];
  diagram: unknown;
  seeAlso: [string, string][];
  covers: string[];
  readMinutes: number;
  position: number;
  track: { id: string; slug: string; title: string; theme: string; sourceUrl: string };
  quiz: {
    id: string;
    passingScore: number;
    xpReward: number;
    questions: { id: string; type: string; prompt: string; options: string[]; sectionKey: string | null }[];
  } | null;
  neighbours: { slug: string; title: string }[];
  related: { slug: string; title: string; summary: string }[];
}

export const getTopicCached = unstable_cache(
  async (trackSlug: string, topicSlug: string): Promise<TopicDetail | null> => {
    const topic = await prisma.wikiTopic.findFirst({
      where: { slug: topicSlug, isPublished: true, track: { slug: trackSlug } },
      include: {
        track: { select: { id: true, slug: true, title: true, theme: true, sourceUrl: true } },
        quiz: {
          include: { questions: { orderBy: { order: "asc" } } },
        },
      },
    });
    if (!topic) return null;

    const siblings = await prisma.wikiTopic.findMany({
      where: { trackId: topic.trackId, isPublished: true },
      orderBy: { position: "asc" },
      select: { slug: true, title: true, summary: true, position: true, groupTitle: true },
    });

    const index = siblings.findIndex((row) => row.slug === topic.slug);
    const previous = index > 0 ? siblings[index - 1]! : null;
    const next = index >= 0 && index < siblings.length - 1 ? siblings[index + 1]! : null;

    const related = siblings
      .filter((row) => row.groupTitle === topic.groupTitle && row.slug !== topic.slug)
      .slice(0, 6)
      .map((row) => ({ slug: row.slug, title: row.title, summary: row.summary }));

    return {
      id: topic.id,
      slug: topic.slug,
      title: topic.title,
      groupTitle: topic.groupTitle,
      depth: topic.depth,
      summary: topic.summary,
      why: topic.why,
      ideas: Array.isArray(topic.ideas) ? (topic.ideas as unknown[]).map(String) : [],
      example: topic.example,
      code: topic.code,
      codeLanguage: topic.codeLanguage,
      mistakes: Array.isArray(topic.mistakes) ? (topic.mistakes as unknown[]).map(String) : [],
      sources: Array.isArray(topic.sources)
        ? (topic.sources as unknown[]).map((pair) => {
            const [label, url] = pair as [string, string];
            return [label, url] as [string, string];
          })
        : [],
      diagram: topic.diagram ?? null,
      seeAlso: Array.isArray(topic.seeAlso) ? (topic.seeAlso as unknown as [string, string][]) : [],
      covers: Array.isArray(topic.covers) ? (topic.covers as unknown[]).map(String) : [],
      readMinutes: topic.readMinutes,
      position: topic.position,
      track: topic.track,
      quiz: topic.quiz
        ? {
            id: topic.quiz.id,
            passingScore: topic.quiz.passingScore,
            xpReward: topic.quiz.xpReward,
            questions: topic.quiz.questions.map((question) => ({
              id: question.id,
              type: question.type,
              prompt: question.prompt,
              options: Array.isArray(question.options) ? (question.options as unknown[]).map(String) : [],
              sectionKey: question.sectionKey,
            })),
          }
        : null,
      neighbours: [previous, next].filter(Boolean).map((row) => ({ slug: row!.slug, title: row!.title })),
      related,
    };
  },
  ["wiki:topic"],
  { revalidate: 3600, tags: ["wiki"] },
);

// ---------------------------------------------------------------------------
// User state
// ---------------------------------------------------------------------------

export interface UserTrackProgress {
  passedQuizIds: Set<string>;
  noteCountByTopic: Map<string, number>;
  passedCount: number;
  noteCount: number;
}

export async function getUserTrackProgress(userId: string, trackId: string) {
  const [attempts, notes] = await Promise.all([
    prisma.wikiQuizAttempt.findMany({
      where: { userId, passed: true, quiz: { topic: { trackId } } },
      select: { quizId: true },
    }),
    prisma.wikiNote.findMany({
      where: { userId, topic: { trackId } },
      select: { topicId: true },
    }),
  ]);

  const noteCountByTopic = new Map<string, number>();
  for (const note of notes) {
    if (!note.topicId) continue;
    noteCountByTopic.set(note.topicId, (noteCountByTopic.get(note.topicId) ?? 0) + 1);
  }

  return {
    passedQuizIds: new Set(attempts.map((attempt) => attempt.quizId)),
    noteCountByTopic,
    passedCount: new Set(attempts.map((attempt) => attempt.quizId)).size,
    noteCount: notes.length,
  };
}

export async function getUserTopicState(userId: string, topicId: string, quizId: string | null) {
  const [attempt, notes] = await Promise.all([
    quizId
      ? prisma.wikiQuizAttempt.findFirst({
          where: { userId, quizId },
          orderBy: { attemptedAt: "desc" },
          select: { score: true, passed: true, attemptedAt: true },
        })
      : Promise.resolve(null),
    prisma.wikiNote.findMany({
      where: { userId, topicId },
      orderBy: { updatedAt: "desc" },
      select: { id: true, title: true, body: true, updatedAt: true },
    }),
  ]);

  return { attempt, notes };
}

export async function getTrackProgressTotals(userId: string) {
  const [attempts, notes] = await Promise.all([
    prisma.wikiQuizAttempt.findMany({
      where: { userId, passed: true },
      select: { quizId: true, quiz: { select: { topic: { select: { trackId: true } } } } },
    }),
    prisma.wikiNote.count({ where: { userId } }),
  ]);

  const byTrack = new Map<string, number>();
  const seen = new Set<string>();
  for (const attempt of attempts) {
    if (seen.has(attempt.quizId)) continue;
    seen.add(attempt.quizId);
    const trackId = attempt.quiz.topic.trackId;
    byTrack.set(trackId, (byTrack.get(trackId) ?? 0) + 1);
  }

  return { passedByTrack: byTrack, totalPassed: seen.size, noteCount: notes };
}

// ---------------------------------------------------------------------------
// Quiz submission
// ---------------------------------------------------------------------------

export interface QuizResult {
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

export async function submitWikiQuiz(input: {
  userId: string;
  quizId: string;
  answers: Record<string, string>;
  idempotencyKey?: string;
}): Promise<QuizResult> {
  const quiz = await prisma.wikiQuiz.findUnique({
    where: { id: input.quizId },
    include: {
      questions: { orderBy: { order: "asc" } },
      topic: { select: { id: true, title: true, slug: true, track: { select: { slug: true } } } },
    },
  });
  if (!quiz) throw notFound("Quiz not found.");
  if (quiz.questions.length === 0) throw notFound("This quiz has no questions yet.");

  let correctPoints = 0;
  let totalPoints = 0;
  const review: QuizResult["review"] = [];

  for (const question of quiz.questions) {
    totalPoints += question.points;
    const given = String(input.answers[question.id] ?? "").trim();
    const isCorrect = given !== "" && given === String(question.correctAnswer).trim();
    if (isCorrect) correctPoints += question.points;
    review.push({
      id: question.id,
      correct: isCorrect,
      explanation: question.explanation,
      sectionKey: question.sectionKey,
      prompt: question.prompt,
      answer: String(question.correctAnswer),
    });
  }

  const score = totalPoints > 0 ? Math.round((correctPoints / totalPoints) * 100) : 0;
  const passed = score >= quiz.passingScore;

  const feedback = passed
    ? score === 100
      ? "Every answer right. That is the entry learned."
      : `Passed with ${score}%. Read the ones you missed below, then move on.`
    : `You scored ${score}%. Pass is ${quiz.passingScore}%. Each wrong answer links back to the section that covers it.`;

  const attempt = await prisma.wikiQuizAttempt.create({
    data: {
      userId: input.userId,
      quizId: quiz.id,
      score,
      passed,
      answers: input.answers as unknown as Prisma.InputJsonValue,
      feedback,
      completedAt: new Date(),
    },
  });

  let xpAwarded = 0;
  let alreadyAwarded = false;
  let totalXP = 0;
  let level = 1;

  if (passed) {
    const award = await awardXP({
      userId: input.userId,
      eventType: "wiki_quiz_pass",
      eventId: `wiki-quiz:${quiz.id}:${input.userId}`,
      reason: `Wiki quiz passed: ${quiz.topic.title}`,
      wikiQuizId: quiz.id,
    });
    xpAwarded = award.xpAwarded;
    alreadyAwarded = award.alreadyAwarded;
    totalXP = award.profile?.totalXP ?? 0;
    level = award.profile?.level ?? 1;
    await prisma.wikiQuizAttempt.update({
      where: { id: attempt.id },
      data: { xpAwarded },
    });
  } else {
    const profile = await prisma.userGameProfile.findUnique({
      where: { userId: input.userId },
      select: { totalXP: true, level: true },
    });
    totalXP = profile?.totalXP ?? 0;
    level = profile?.level ?? 1;
  }

  const streak = await recordStreak(input.userId, { activityType: "ASSESSMENT" });

  return {
    score,
    passed,
    feedback,
    xpAwarded,
    alreadyAwarded,
    totalXP,
    level,
    streak: { current: streak.currentStreak, increased: streak.streakIncreased },
    review,
  };
}

// ---------------------------------------------------------------------------
// Notes
// ---------------------------------------------------------------------------

export interface NoteRow {
  id: string;
  title: string;
  body: string;
  updatedAt: Date;
  topicId: string | null;
  topicTitle: string | null;
  topicSlug: string | null;
  trackSlug: string | null;
  trackTitle: string | null;
}

export async function listNotes(
  userId: string,
  filter: { topicId?: string; trackId?: string; query?: string; limit?: number } = {},
): Promise<NoteRow[]> {
  const where: Prisma.WikiNoteWhereInput = { userId };
  if (filter.topicId) where.topicId = filter.topicId;
  if (filter.trackId) where.trackId = filter.trackId;
  if (filter.query) {
    where.OR = [
      { title: { contains: filter.query, mode: "insensitive" } },
      { body: { contains: filter.query, mode: "insensitive" } },
    ];
  }

  const notes = await prisma.wikiNote.findMany({
    where,
    orderBy: { updatedAt: "desc" },
    take: filter.limit ?? 100,
    include: {
      topic: { select: { id: true, title: true, slug: true, track: { select: { slug: true, title: true } } } },
      track: { select: { slug: true, title: true } },
    },
  });

  return notes.map((note) => ({
    id: note.id,
    title: note.title,
    body: note.body,
    updatedAt: note.updatedAt,
    topicId: note.topicId,
    topicTitle: note.topic?.title ?? null,
    topicSlug: note.topic?.slug ?? null,
    trackSlug: note.topic?.track.slug ?? note.track?.slug ?? null,
    trackTitle: note.topic?.track.title ?? note.track?.title ?? null,
  }));
}

function noteSearchText(title: string, body: string) {
  return `${title}\n${body}`.slice(0, 20000);
}

export async function createNote(input: {
  userId: string;
  topicId?: string | null;
  trackId?: string | null;
  title: string;
  body: string;
}) {
  const title = input.title.trim() || "Untitled note";
  const body = input.body;
  return prisma.wikiNote.create({
    data: {
      userId: input.userId,
      topicId: input.topicId ?? null,
      trackId: input.trackId ?? null,
      title,
      body,
      searchText: noteSearchText(title, body),
    },
  });
}

export async function updateNote(input: {
  userId: string;
  noteId: string;
  title?: string;
  body?: string;
}) {
  const existing = await prisma.wikiNote.findFirst({
    where: { id: input.noteId, userId: input.userId },
  });
  if (!existing) throw notFound("Note not found.");

  const title = (input.title ?? existing.title).trim() || "Untitled note";
  const body = input.body ?? existing.body;

  return prisma.wikiNote.update({
    where: { id: existing.id },
    data: { title, body, searchText: noteSearchText(title, body) },
  });
}

export async function deleteNote(userId: string, noteId: string) {
  const existing = await prisma.wikiNote.findFirst({ where: { id: noteId, userId } });
  if (!existing) throw notFound("Note not found.");
  await prisma.wikiNote.delete({ where: { id: existing.id } });
  return { deleted: true };
}

// ---------------------------------------------------------------------------
// Search
// ---------------------------------------------------------------------------

export interface TopicHit {
  slug: string;
  title: string;
  summary: string;
  groupTitle: string;
  depth: string;
  trackSlug: string;
  trackTitle: string;
  rank: number;
  snippet: string;
}

export interface NoteHit {
  id: string;
  title: string;
  snippet: string;
  updatedAt: Date;
  topicTitle: string | null;
  topicSlug: string | null;
  trackSlug: string | null;
}

export interface SearchResults {
  query: string;
  topics: TopicHit[];
  notes: NoteHit[];
  totalTopics: number;
  totalNotes: number;
}

/**
 * Full-text search over topics and the learner's own notes.
 *
 * Uses the GIN indexes from the migration. Falls back to a substring match
 * when the query has no searchable words (for example a single symbol), so
 * search never silently returns nothing.
 */
export async function searchWiki(
  userId: string,
  query: string,
  options: { limit?: number; offset?: number } = {},
): Promise<SearchResults> {
  const limit = Math.min(options.limit ?? 20, 50);
  const offset = options.offset ?? 0;
  const clean = query.trim();
  if (clean.length === 0) {
    return { query: clean, topics: [], notes: [], totalTopics: 0, totalNotes: 0 };
  }

  const topicRows = await prisma.$queryRaw<
    Array<{
      slug: string;
      title: string;
      summary: string;
      group_title: string;
      depth: string;
      track_slug: string;
      track_title: string;
      rank: number;
      total: bigint;
    }>
  >`
    SELECT t."slug", t."title", t."summary", t."groupTitle" AS group_title, t."depth",
           tr."slug" AS track_slug, tr."title" AS track_title,
           ts_rank_cd(t."searchVector", websearch_to_tsquery('english', ${clean})) AS rank,
           count(*) OVER () AS total
    FROM "WikiTopic" t
    JOIN "WikiTrack" tr ON tr."id" = t."trackId"
    WHERE t."isPublished" = true
      AND t."searchVector" @@ websearch_to_tsquery('english', ${clean})
    ORDER BY rank DESC, t."position" ASC
    LIMIT ${limit} OFFSET ${offset}
  `;

  const noteRows = await prisma.$queryRaw<
    Array<{
      id: string;
      title: string;
      body: string;
      updated_at: Date;
      topic_title: string | null;
      topic_slug: string | null;
      track_slug: string | null;
      total: bigint;
    }>
  >`
    SELECT n."id", n."title", n."body", n."updatedAt" AS updated_at,
           t."title" AS topic_title, t."slug" AS topic_slug, tr."slug" AS track_slug,
           count(*) OVER () AS total
    FROM "WikiNote" n
    LEFT JOIN "WikiTopic" t ON t."id" = n."topicId"
    LEFT JOIN "WikiTrack" tr ON tr."id" = COALESCE(n."trackId", t."trackId")
    WHERE n."userId" = ${userId}
      AND n."searchVector" @@ websearch_to_tsquery('english', ${clean})
    ORDER BY n."updatedAt" DESC
    LIMIT ${limit}
  `;

  let topics: TopicHit[] = topicRows.map((row) => ({
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    groupTitle: row.group_title,
    depth: row.depth,
    trackSlug: row.track_slug,
    trackTitle: row.track_title,
    rank: Number(row.rank),
    snippet: row.summary,
  }));

  let notes: NoteHit[] = noteRows.map((row) => ({
    id: row.id,
    title: row.title,
    snippet: excerpt(row.body, clean),
    updatedAt: row.updated_at,
    topicTitle: row.topic_title,
    topicSlug: row.topic_slug,
    trackSlug: row.track_slug,
  }));

  // Substring fallback for queries the text search cannot parse (symbols, code).
  if (topics.length === 0 && notes.length === 0) {
    const like = `%${clean}%`;
    const fallbackTopics = await prisma.$queryRaw<
      Array<{
        slug: string;
        title: string;
        summary: string;
        group_title: string;
        depth: string;
        track_slug: string;
        track_title: string;
      }>
    >`
      SELECT t."slug", t."title", t."summary", t."groupTitle" AS group_title, t."depth",
             tr."slug" AS track_slug, tr."title" AS track_title
      FROM "WikiTopic" t
      JOIN "WikiTrack" tr ON tr."id" = t."trackId"
      WHERE t."isPublished" = true AND (t."title" ILIKE ${like} OR t."searchText" ILIKE ${like})
      ORDER BY t."position" ASC
      LIMIT ${limit}
    `;
    topics = fallbackTopics.map((row) => ({
      slug: row.slug,
      title: row.title,
      summary: row.summary,
      groupTitle: row.group_title,
      depth: row.depth,
      trackSlug: row.track_slug,
      trackTitle: row.track_title,
      rank: 0,
      snippet: row.summary,
    }));

    const fallbackNotes = await prisma.wikiNote.findMany({
      where: { userId, OR: [{ title: { contains: clean, mode: "insensitive" } }, { body: { contains: clean, mode: "insensitive" } }] },
      orderBy: { updatedAt: "desc" },
      take: limit,
      include: { topic: { select: { title: true, slug: true, track: { select: { slug: true } } } } },
    });
    notes = fallbackNotes.map((note) => ({
      id: note.id,
      title: note.title,
      snippet: excerpt(note.body, clean),
      updatedAt: note.updatedAt,
      topicTitle: note.topic?.title ?? null,
      topicSlug: note.topic?.slug ?? null,
      trackSlug: note.topic?.track.slug ?? null,
    }));
  }

  return {
    query: clean,
    topics,
    notes,
    totalTopics: topicRows[0] ? Number(topicRows[0].total) : topics.length,
    totalNotes: noteRows[0] ? Number(noteRows[0].total) : notes.length,
  };
}

/** A short window of text around the first match, so a hit shows its context. */
function excerpt(body: string, query: string, size = 160): string {
  const flat = body.replace(/\s+/g, " ").trim();
  const index = flat.toLowerCase().indexOf(query.toLowerCase());
  if (index < 0) return flat.slice(0, size);
  const start = Math.max(0, index - Math.floor(size / 3));
  const text = flat.slice(start, start + size);
  return `${start > 0 ? "…" : ""}${text}${start + size < flat.length ? "…" : ""}`;
}

export async function getWikiStats() {
  const [topics, questions, notes, attempts] = await Promise.all([
    prisma.wikiTopic.count({ where: { isPublished: true } }),
    prisma.wikiQuizQuestion.count(),
    prisma.wikiNote.count(),
    prisma.wikiQuizAttempt.count(),
  ]);
  return { topics, questions, notes, attempts };
}
