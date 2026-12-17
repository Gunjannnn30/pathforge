/**
 * Checks the wiki against the roadmap.sh topic tree it came from.
 *
 * The topic list is the one thing we take from roadmap.sh, so it has to be
 * complete: every topic and subtopic label on the source roadmap must either
 * be answered by a wiki entry (`covers`) or be listed in `skipped` with a
 * reason. Nothing is silently dropped.
 *
 * Run with: npx tsx scripts/verify-wiki.ts
 */

import { readFileSync } from "node:fs";
import path from "node:path";
import { WIKI_TRACKS } from "../prisma/wiki";

interface SourceNode {
  type: string;
  label: string;
}

interface SourceFile {
  slug: string;
  title: string;
  sourceUrl: string;
  fetchedAt: string;
  nodes: SourceNode[];
}

const root = path.resolve(__dirname, "..");

/** Roadmap labels are compared with whitespace collapsed: the source has double spaces. */
function norm(label: string): string {
  return label.replace(/\s+/g, " ").trim();
}

function loadSource(slug: string): SourceFile {
  const file = path.join(root, "prisma", "wiki", "sources", `${slug}.json`);
  return JSON.parse(readFileSync(file, "utf8")) as SourceFile;
}

export interface CoverageReport {
  track: string;
  sourceLabels: number;
  covered: number;
  skipped: number;
  missing: string[];
  unknownLabels: string[];
  duplicateSlugs: string[];
}

export function verifyWiki(): CoverageReport[] {
  const seenSlugs = new Set<string>();
  const duplicateSlugs: string[] = [];

  return WIKI_TRACKS.map((track) => {
    const source = loadSource(track.slug);
    const labels = new Set(
      source.nodes
        .filter((node) => node.type === "topic" || node.type === "subtopic")
        .map((node) => norm(node.label))
        .filter(Boolean),
    );

    const covered = new Set<string>();
    for (const topic of track.topics) {
      if (seenSlugs.has(topic.slug)) duplicateSlugs.push(topic.slug);
      seenSlugs.add(topic.slug);
      for (const label of topic.covers) covered.add(norm(label));
    }

    const skipped = new Set((track.skipped ?? []).map((entry) => norm(entry.label)));
    const missing = [...labels].filter((label) => !covered.has(label) && !skipped.has(label));
    const unknownLabels = [...covered].filter((label) => !labels.has(label));

    return {
      track: track.slug,
      sourceLabels: labels.size,
      covered: [...covered].filter((label) => labels.has(label)).length,
      skipped: [...skipped].filter((label) => labels.has(label)).length,
      missing,
      unknownLabels,
      duplicateSlugs,
    };
  });
}

if (require.main === module) {
  const reports = verifyWiki();
  let failed = false;
  for (const report of reports) {
    const ok = report.missing.length === 0 && report.unknownLabels.length === 0;
    console.log(
      `${ok ? "ok  " : "FAIL"} ${report.track.padEnd(16)} ${report.covered}/${report.sourceLabels} labels covered, ${report.skipped} skipped by reason`,
    );
    if (report.missing.length > 0) {
      failed = true;
      console.log(`     missing: ${report.missing.join(" | ")}`);
    }
    if (report.unknownLabels.length > 0) {
      failed = true;
      console.log(`     covers labels not on the roadmap: ${report.unknownLabels.join(" | ")}`);
    }
  }
  const duplicates = [...new Set(reports.flatMap((report) => report.duplicateSlugs))];
  if (duplicates.length > 0) {
    failed = true;
    console.log(`FAIL duplicate topic slugs: ${duplicates.join(", ")}`);
  }
  if (failed) process.exit(1);
  console.log("Wiki coverage complete.");
}
