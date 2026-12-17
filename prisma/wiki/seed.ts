/**
 * Seeds the wiki from the authored content files.
 *
 * Idempotent: tracks and topics upsert on their slug, and a topic's quiz
 * questions are replaced wholesale so a re-run never leaves a stale question
 * behind. Safe to run on every deploy.
 */

import { Prisma } from "@prisma/client";
import { prisma } from "../../src/lib/prisma";
import { buildWiki, contentVersion } from "./index";

function json(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

export async function seedWiki(): Promise<{ tracks: number; topics: number; questions: number; version: string }> {
  const tracks = buildWiki();
  const version = contentVersion();
  let topicCount = 0;
  let questionCount = 0;

  for (const track of tracks) {
    const created = await prisma.wikiTrack.upsert({
      where: { slug: track.slug },
      update: {
        title: track.title,
        tagline: track.tagline,
        description: track.description,
        role: track.role,
        theme: track.theme,
        icon: track.icon,
        order: track.order,
        difficulty: track.difficulty,
        sourceUrl: track.sourceUrl,
        topicCount: track.topics.length,
        isPublished: true,
      },
      create: {
        slug: track.slug,
        title: track.title,
        tagline: track.tagline,
        description: track.description,
        role: track.role,
        theme: track.theme,
        icon: track.icon,
        order: track.order,
        difficulty: track.difficulty,
        sourceUrl: track.sourceUrl,
        topicCount: track.topics.length,
        isPublished: true,
      },
    });

    for (const topic of track.topics) {
      const saved = await prisma.wikiTopic.upsert({
        where: { slug: topic.slug },
        update: {
          trackId: created.id,
          title: topic.title,
          groupTitle: topic.groupTitle,
          depth: topic.depth,
          summary: topic.summary,
          why: topic.why,
          ideas: json(topic.ideas),
          example: topic.example,
          code: topic.code,
          codeLanguage: topic.codeLanguage,
          mistakes: json(topic.mistakes),
          sources: json(topic.sources),
          diagram: topic.diagram ? json(topic.diagram) : Prisma.JsonNull,
          seeAlso: json(topic.seeAlso),
          covers: json(topic.covers),
          readMinutes: topic.readMinutes,
          position: topic.position,
          searchText: topic.searchText,
          isPublished: true,
        },
        create: {
          slug: topic.slug,
          trackId: created.id,
          title: topic.title,
          groupTitle: topic.groupTitle,
          depth: topic.depth,
          summary: topic.summary,
          why: topic.why,
          ideas: json(topic.ideas),
          example: topic.example,
          code: topic.code,
          codeLanguage: topic.codeLanguage,
          mistakes: json(topic.mistakes),
          sources: json(topic.sources),
          diagram: topic.diagram ? json(topic.diagram) : Prisma.JsonNull,
          seeAlso: json(topic.seeAlso),
          covers: json(topic.covers),
          readMinutes: topic.readMinutes,
          position: topic.position,
          searchText: topic.searchText,
          isPublished: true,
        },
      });
      topicCount += 1;

      const quiz = await prisma.wikiQuiz.upsert({
        where: { topicId: saved.id },
        update: {
          passingScore: topic.quiz.passingScore,
          xpReward: topic.quiz.xpReward,
          questionCount: topic.quiz.questions.length,
        },
        create: {
          topicId: saved.id,
          passingScore: topic.quiz.passingScore,
          xpReward: topic.quiz.xpReward,
          questionCount: topic.quiz.questions.length,
        },
      });

      await prisma.wikiQuizQuestion.deleteMany({ where: { quizId: quiz.id } });
      if (topic.quiz.questions.length > 0) {
        await prisma.wikiQuizQuestion.createMany({
          data: topic.quiz.questions.map((question) => ({
            quizId: quiz.id,
            type: question.type,
            prompt: question.prompt,
            options: json(question.options),
            correctAnswer: question.correctAnswer,
            explanation: question.explanation,
            sectionKey: question.sectionKey,
            order: question.order,
            points: question.points,
          })),
        });
        questionCount += topic.quiz.questions.length;
      }
    }
  }

  // Retire topics that were removed from the content files.
  const keep = tracks.flatMap((track) => track.topics.map((topic) => topic.slug));
  await prisma.wikiTopic.updateMany({
    where: { slug: { notIn: keep } },
    data: { isPublished: false },
  });

  await prisma.contentVersion.upsert({
    where: { id: "wiki" },
    update: { version, seededAt: new Date() },
    create: { id: "wiki", version },
  });

  return { tracks: tracks.length, topics: topicCount, questions: questionCount, version };
}
