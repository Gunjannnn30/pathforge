/**
 * Makes the deployed database match the content in the repo.
 *
 * Runs during the build: applies pending migrations, then seeds only when the
 * content hash has changed. That keeps a deploy self-contained without paying
 * for a full seed on every build, and it is a no-op on a machine with no
 * database configured (local builds still work).
 */

import { execFileSync } from "node:child_process";
import { prisma } from "../src/lib/prisma";
import { contentVersion } from "../prisma/wiki";
import { seedWiki } from "../prisma/wiki/seed";

async function main() {
  if (!process.env.DATABASE_URL) {
    console.log("[content] no DATABASE_URL; skipping migrations and seeding.");
    return;
  }

  try {
    execFileSync("npx", ["prisma", "migrate", "deploy"], { stdio: "inherit" });
  } catch (error) {
    console.error("[content] migrations failed.", error);
    throw error;
  }

  const version = contentVersion();
  let current: string | null = null;
  try {
    const row = await prisma.contentVersion.findUnique({ where: { id: "wiki" } });
    current = row?.version ?? null;
  } catch {
    // The ContentVersion table is created by the migration above; if the table
    // is still missing, seeding is the right move anyway.
    current = null;
  }

  if (current === version) {
    console.log(`[content] up to date (${version}).`);
    return;
  }

  const result = await seedWiki();
  console.log(
    `[content] seeded ${result.topics} topics and ${result.questions} quiz questions (${result.version}).`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
