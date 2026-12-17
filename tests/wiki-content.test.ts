import { describe, expect, it } from "vitest";
import { buildWiki, contentVersion } from "../prisma/wiki";
import { verifyWiki } from "../scripts/verify-wiki";

/**
 * Content tests. These need no database: they check the wiki that will be
 * seeded, and they are the guard against a half-finished entry shipping.
 */
describe("wiki content", () => {
  const tracks = buildWiki();

  it("has the seven subjects", () => {
    expect(tracks.map((track) => track.slug).sort()).toEqual([
      "ai-engineer",
      "backend",
      "data-analyst",
      "devops",
      "frontend",
      "product-manager",
      "python",
    ]);
  });

  it("covers every roadmap.sh node label, or skips it with a reason", () => {
    const reports = verifyWiki();
    for (const report of reports) {
      expect(report.missing, `${report.track} is missing labels`).toEqual([]);
      expect(report.unknownLabels, `${report.track} covers labels that are not on the roadmap`).toEqual([]);
    }
  });

  it("gives every topic a full entry and a quiz", () => {
    for (const track of tracks) {
      for (const topic of track.topics) {
        expect(topic.summary.length, `${topic.slug} summary`).toBeGreaterThan(20);
        expect(topic.why.length, `${topic.slug} why`).toBeGreaterThan(20);
        expect(topic.ideas.length, `${topic.slug} ideas`).toBeGreaterThanOrEqual(2);
        expect(topic.mistakes.length, `${topic.slug} mistakes`).toBeGreaterThanOrEqual(1);
        expect(topic.sources.length, `${topic.slug} sources`).toBeGreaterThanOrEqual(1);
        for (const [label, url] of topic.sources) {
          expect(label.length).toBeGreaterThan(2);
          expect(url.startsWith("https://")).toBe(true);
        }
        expect(topic.quiz.questions.length, `${topic.slug} questions`).toBeGreaterThanOrEqual(4);
      }
    }
  });

  it("keeps every quiz answer inside its options", () => {
    for (const track of tracks) {
      for (const topic of track.topics) {
        for (const question of topic.quiz.questions) {
          expect(question.options.length).toBeGreaterThanOrEqual(2);
          expect(new Set(question.options).size, `${topic.slug}: duplicate options`).toBe(question.options.length);
          expect(question.options, `${topic.slug}: answer missing from options`).toContain(question.correctAnswer);
          expect(question.explanation.length).toBeGreaterThan(10);
        }
      }
    }
  });

  it("has a stable content version", () => {
    expect(contentVersion()).toBe(contentVersion());
    expect(contentVersion()).toMatch(/^[0-9a-f]{16}$/);
  });
});
