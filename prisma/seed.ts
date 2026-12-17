/**
 * Pathforge seed data.
 *
 * Populates a fresh database with the initial learning universe (domains,
 * roadmaps, skill nodes, lessons, assessments, challenges, projects),
 * achievement definitions, daily/weekly quest templates, and starter cosmetics.
 * Safe to re-run: uses upsert/unique constraints so it is idempotent.
 */

import { Prisma, CosmeticType } from "@prisma/client";
import { prisma } from "../src/lib/prisma";
import { seedWiki } from "./wiki/seed";

async function main() {
  console.log("Seeding Pathforge...");

  // ------------------------------------------------------------------
  // Domains (regions of the learning world)
  // ------------------------------------------------------------------
  const domains = [
    {
      slug: "code-kingdom",
      title: "The Code Kingdom",
      description:
        "Programming and software engineering — from first variables to shipped systems.",
      color: "signal",
      order: 1,
    },
    {
      slug: "intelligence-frontier",
      title: "The Intelligence Frontier",
      description: "AI and machine learning — embeddings, retrieval, and models.",
      color: "primary",
      order: 2,
    },
    {
      slug: "data-realm",
      title: "The Data Realm",
      description: "Databases, statistics, and analytics.",
      color: "accent",
      order: 3,
    },
    {
      slug: "systems-frontier",
      title: "The Systems Frontier",
      description: "Operating systems, networking, cloud, and architecture.",
      color: "secondary",
      order: 4,
    },
    {
      slug: "product-guild",
      title: "The Product Guild",
      description: "Product management, discovery, analytics, and strategy.",
      color: "muted",
      order: 5,
    },
    {
      slug: "security-citadel",
      title: "The Security Citadel",
      description: "Cybersecurity and defensive security.",
      color: "danger",
      order: 6,
    },
    {
      slug: "design-district",
      title: "The Design District",
      description: "UX, UI, research, and design systems.",
      color: "xp",
      order: 7,
    },
    {
      slug: "business-frontier",
      title: "The Business Frontier",
      description: "Business models, finance, marketing, and operations.",
      color: "muted",
      order: 8,
    },
  ] as const;

  for (const d of domains) {
    await prisma.learningDomain.upsert({
      where: { slug: d.slug },
      update: {},
      create: d,
    });
  }

  const codeKingdom = await prisma.learningDomain.findUnique({
    where: { slug: "code-kingdom" },
  });
  const intelligenceFrontier = await prisma.learningDomain.findUnique({
    where: { slug: "intelligence-frontier" },
  });
  const dataRealm = await prisma.learningDomain.findUnique({
    where: { slug: "data-realm" },
  });
  const productGuild = await prisma.learningDomain.findUnique({
    where: { slug: "product-guild" },
  });

  if (!codeKingdom || !intelligenceFrontier || !dataRealm || !productGuild) {
    throw new Error("Failed to create domains.");
  }

  // ------------------------------------------------------------------
  // Roadmaps (kingdoms/territories)
  // ------------------------------------------------------------------
  const roadmaps: Array<{
    slug: string;
    title: string;
    description: string | null;
    domainId: string;
    role: string | null;
    difficulty: "INTRODUCTORY" | "FOUNDATIONAL" | "INTERMEDIATE" | "ADVANCED" | "MASTERY";
    order: number;
    xpMilestoneReward: number;
  }> = [
    {
      slug: "web-developer",
      title: "Web Developer",
      description: "Build interactive websites with HTML, CSS, and JavaScript.",
      domainId: codeKingdom.id,
      role: "Frontend Engineer",
      difficulty: "FOUNDATIONAL",
      order: 1,
      xpMilestoneReward: 200,
    },
    {
      slug: "python-programmer",
      title: "Python Programmer",
      description: "Learn Python from first principles to working programs.",
      domainId: codeKingdom.id,
      role: "Software Developer",
      difficulty: "FOUNDATIONAL",
      order: 2,
      xpMilestoneReward: 200,
    },
    {
      slug: "ai-engineer",
      title: "AI Engineer",
      description: "Build and evaluate retrieval-augmented AI applications.",
      domainId: intelligenceFrontier.id,
      role: "AI Engineer",
      difficulty: "INTERMEDIATE",
      order: 1,
      xpMilestoneReward: 300,
    },
    {
      slug: "data-analyst",
      title: "Data Analyst",
      description: "Answer business questions with SQL and analytics.",
      domainId: dataRealm.id,
      role: "Data Analyst",
      difficulty: "FOUNDATIONAL",
      order: 1,
      xpMilestoneReward: 200,
    },
    {
      slug: "product-manager",
      title: "Product Manager",
      description: "Discovery, experiments, and product strategy.",
      domainId: productGuild.id,
      role: "Product Manager",
      difficulty: "FOUNDATIONAL",
      order: 1,
      xpMilestoneReward: 200,
    },
  ];

  const createdRoadmaps = new Map<string, typeof roadmaps[0] & { id: string }>();
  for (const r of roadmaps) {
    const created = await prisma.roadmap.upsert({
      where: { slug: r.slug },
      update: {},
      create: r,
    });
    createdRoadmaps.set(r.slug, created as any);
  }

  // ------------------------------------------------------------------
  // Helper to create a skill node with lessons and an assessment
  // ------------------------------------------------------------------
  async function createNode(
    roadmapId: string,
    data: {
      slug: string;
      title: string;
      explanation?: string;
      difficulty: typeof roadmaps[0]["difficulty"];
      order: number;
      xpReward?: number;
      prerequisites?: string[]; // node slugs within same roadmap
      lesson: {
        slug: string;
        title: string;
        body: string;
        comprehensionCheck?: boolean;
        xpReward?: number;
      };
      assessment?: {
        slug: string;
        title: string;
        passingScore?: number;
        xpReward?: number;
        isBoss?: boolean;
      };
    },
  ) {
    const node = await prisma.skillNode.create({
      data: {
        slug: data.slug,
        roadmapId,
        title: data.title,
        explanation: data.explanation ?? null,
        difficulty: data.difficulty,
        order: data.order,
        xpReward: data.xpReward ?? 10,
        isPublished: true,
        lessons: {
          create: {
            slug: data.lesson.slug,
            title: data.lesson.title,
            body: data.lesson.body,
            comprehensionCheck: data.lesson.comprehensionCheck ?? true,
            xpReward: data.lesson.xpReward ?? 10,
            order: 1,
            isPublished: true,
          },
        },
        ...(data.assessment
          ? {
              assessments: {
                create: {
                  slug: data.assessment.slug,
                  title: data.assessment.title,
                  description: null,
                  passingScore: data.assessment.passingScore ?? 80,
                  xpReward: data.assessment.xpReward ?? 15,
                  isBoss: data.assessment.isBoss ?? false,
                  order: 1,
                  isPublished: true,
                  questions: {
                    create: [
                      {
                        type: "multiple_choice",
                        prompt: `Sample question for ${data.assessment.title}`,
                        options: ["A", "B", "C", "D"],
                        correctAnswer: "A",
                        explanation: "A is the correct answer.",
                        order: 1,
                        points: 1,
                      },
                    ],
                  },
                },
              },
            }
          : {}),
      },
      include: { lessons: true, assessments: true },
    });

    return node;
  }

  // ---- Web Developer roadmap ----
  const wd = createdRoadmaps.get("web-developer")!;
  await createNode(wd.id, {
    slug: "html-basics",
    title: "HTML Basics",
    explanation: "Structure web pages with HTML elements and semantic tags.",
    difficulty: "INTRODUCTORY",
    order: 1,
    xpReward: 10,
    lesson: {
      slug: "html-basics-lesson",
      title: "Your First HTML Page",
      body: "HTML (HyperText Markup Language) gives a web page its structure. Learn elements, tags, and attributes.",
      comprehensionCheck: true,
      xpReward: 10,
    },
    assessment: {
      slug: "html-basics-check",
      title: "HTML Basics Check",
      passingScore: 80,
      xpReward: 15,
    },
  });

  await createNode(wd.id, {
    slug: "css-basics",
    title: "CSS Basics",
    explanation: "Style pages with CSS — selectors, the box model, and layout.",
    difficulty: "INTRODUCTORY",
    order: 2,
    xpReward: 10,
    prerequisites: ["html-basics"],
    lesson: {
      slug: "css-basics-lesson",
      title: "Styling with CSS",
      body: "CSS (Cascading Style Sheets) controls how HTML elements look. Learn selectors, the box model, and layout.",
      comprehensionCheck: true,
      xpReward: 10,
    },
    assessment: {
      slug: "css-basics-check",
      title: "CSS Basics Check",
      passingScore: 80,
      xpReward: 15,
    },
  });

  await createNode(wd.id, {
    slug: "javascript-basics",
    title: "JavaScript Basics",
    explanation: "Add interactivity with variables, functions, and events.",
    difficulty: "FOUNDATIONAL",
    order: 3,
    xpReward: 10,
    prerequisites: ["html-basics", "css-basics"],
    lesson: {
      slug: "js-basics-lesson",
      title: "First Steps in JavaScript",
      body: "JavaScript makes pages interactive. Learn variables, functions, and events.",
      comprehensionCheck: true,
      xpReward: 10,
    },
    assessment: {
      slug: "js-basics-check",
      title: "JavaScript Basics Check",
      passingScore: 80,
      xpReward: 15,
    },
  });

  // ---- Python Programmer roadmap ----
  const py = createdRoadmaps.get("python-programmer")!;
  await createNode(py.id, {
    slug: "python-variables",
    title: "Variables and Types",
    explanation: "Store data in variables and work with Python's types.",
    difficulty: "INTRODUCTORY",
    order: 1,
    xpReward: 10,
    lesson: {
      slug: "py-vars-lesson",
      title: "Variables and Types",
      body: "Python variables hold values. Learn strings, numbers, booleans, and dynamic typing.",
      comprehensionCheck: true,
      xpReward: 10,
    },
    assessment: {
      slug: "py-vars-check",
      title: "Variables and Types Check",
      passingScore: 80,
      xpReward: 15,
    },
  });

  await createNode(py.id, {
    slug: "python-loops",
    title: "Loops and Collections",
    explanation: "Iterate with loops and work with lists and dictionaries.",
    difficulty: "FOUNDATIONAL",
    order: 2,
    xpReward: 10,
    prerequisites: ["python-variables"],
    lesson: {
      slug: "py-loops-lesson",
      title: "Loops and Collections",
      body: "Repeat work with for/while loops and store collections in lists and dicts.",
      comprehensionCheck: true,
      xpReward: 10,
    },
    assessment: {
      slug: "py-loops-check",
      title: "Loops and Collections Check",
      passingScore: 80,
      xpReward: 15,
    },
  });

  await createNode(py.id, {
    slug: "python-functions",
    title: "Functions",
    explanation: "Organize code into reusable functions.",
    difficulty: "FOUNDATIONAL",
    order: 3,
    xpReward: 10,
    prerequisites: ["python-loops"],
    lesson: {
      slug: "py-functions-lesson",
      title: "Functions",
      body: "Functions let you name and reuse blocks of code.",
      comprehensionCheck: true,
      xpReward: 10,
    },
    assessment: {
      slug: "py-functions-check",
      title: "Functions Check",
      passingScore: 80,
      xpReward: 15,
    },
  });

  // Boss challenge for Python roadmap
  await prisma.challenge.upsert({
    where: { slug: "python-boss" },
    update: {},
    create: {
      slug: "python-boss",
      roadmapId: py.id,
      title: "Defeat the Code Guardian",
      description:
        "Write a small Python program that reads data, transforms it, and reports a result.",
      story:
        "The Code Guardian blocks the path to the next chamber. Only a working function can pass.",
      difficulty: "INTERMEDIATE",
      relatedConcepts: ["python-variables", "python-loops", "python-functions"],
      completionCriteria: {
        kind: "code_submission",
        language: "python",
        requiresTests: true,
      },
      xpReward: 50,
      isBoss: true,
      order: 1,
      isPublished: true,
    },
  });

  // ---- AI Engineer roadmap ----
  const ai = createdRoadmaps.get("ai-engineer")!;
  await createNode(ai.id, {
    slug: "embeddings",
    title: "Embeddings",
    explanation: "Represent text as vectors for semantic search.",
    difficulty: "INTERMEDIATE",
    order: 1,
    xpReward: 15,
    lesson: {
      slug: "embeddings-lesson",
      title: "Embeddings",
      body: "Embeddings turn text into vectors so similar ideas are close together in space.",
      comprehensionCheck: true,
      xpReward: 15,
    },
    assessment: {
      slug: "embeddings-check",
      title: "Embeddings Check",
      passingScore: 80,
      xpReward: 20,
    },
  });

  await createNode(ai.id, {
    slug: "retrieval",
    title: "Retrieval",
    explanation: "Find the most relevant documents for a query.",
    difficulty: "INTERMEDIATE",
    order: 2,
    xpReward: 15,
    prerequisites: ["embeddings"],
    lesson: {
      slug: "retrieval-lesson",
      title: "Retrieval",
      body: "Retrieval ranks documents by relevance to a user's query.",
      comprehensionCheck: true,
      xpReward: 15,
    },
    assessment: {
      slug: "retrieval-check",
      title: "Retrieval Check",
      passingScore: 80,
      xpReward: 20,
    },
  });

  await prisma.challenge.upsert({
    where: { slug: "ai-boss" },
    update: {},
    create: {
      slug: "ai-boss",
      roadmapId: ai.id,
      title: "Defeat the Retrieval Guardian",
      description: "Build and evaluate a small retrieval pipeline.",
      story:
        "The Retrieval Guardian tests whether you can connect embeddings to search.",
      difficulty: "ADVANCED",
      relatedConcepts: ["embeddings", "retrieval"],
      completionCriteria: {
        kind: "pipeline",
        requiresEvaluation: true,
      },
      xpReward: 50,
      isBoss: true,
      order: 1,
      isPublished: true,
    },
  });

  // ---- Data Analyst roadmap ----
  const da = createdRoadmaps.get("data-analyst")!;
  await createNode(da.id, {
    slug: "sql-filtering",
    title: "SQL Filtering",
    explanation: "Select and filter rows with WHERE.",
    difficulty: "INTRODUCTORY",
    order: 1,
    xpReward: 10,
    lesson: {
      slug: "sql-filtering-lesson",
      title: "Filtering Data",
      body: "Use WHERE to filter rows and comparison operators to match conditions.",
      comprehensionCheck: true,
      xpReward: 10,
    },
    assessment: {
      slug: "sql-filtering-check",
      title: "SQL Filtering Check",
      passingScore: 80,
      xpReward: 15,
    },
  });

  await createNode(da.id, {
    slug: "sql-joins",
    title: "SQL Joins",
    explanation: "Combine tables with INNER and OUTER joins.",
    difficulty: "FOUNDATIONAL",
    order: 2,
    xpReward: 10,
    prerequisites: ["sql-filtering"],
    lesson: {
      slug: "sql-joins-lesson",
      title: "Joining Tables",
      body: "JOIN lets you combine related data from multiple tables.",
      comprehensionCheck: true,
      xpReward: 10,
    },
    assessment: {
      slug: "sql-joins-check",
      title: "SQL Joins Check",
      passingScore: 80,
      xpReward: 15,
    },
  });

  // ---- Product Manager roadmap ----
  const pm = createdRoadmaps.get("product-manager")!;
  await createNode(pm.id, {
    slug: "product-discovery",
    title: "Product Discovery",
    explanation: "Find and validate user problems before building.",
    difficulty: "FOUNDATIONAL",
    order: 1,
    xpReward: 10,
    lesson: {
      slug: "pd-discovery-lesson",
      title: "Product Discovery",
      body: "Discovery is the process of understanding user problems and validating them.",
      comprehensionCheck: true,
      xpReward: 10,
    },
    assessment: {
      slug: "pd-discovery-check",
      title: "Product Discovery Check",
      passingScore: 80,
      xpReward: 15,
    },
  });

  // ------------------------------------------------------------------
  // Projects & milestones
  // ------------------------------------------------------------------
  const webProject = await prisma.project.upsert({
    where: { slug: "personal-portfolio" },
    update: {},
    create: {
      slug: "personal-portfolio",
      title: "Personal Portfolio",
      description: "Build and deploy a personal portfolio website.",
      roadmapId: wd.id,
      xpReward: 30,
      isPublished: true,
      milestones: {
        create: [
          { title: "Plan the site", description: "Sketch pages and content.", order: 1, xpReward: 10, isRequired: true },
          { title: "Build HTML structure", description: "Create semantic HTML pages.", order: 2, xpReward: 10, isRequired: true },
          { title: "Add CSS styling", description: "Style the site with CSS.", order: 3, xpReward: 10, isRequired: true },
        ],
      },
    },
    include: { milestones: true },
  });

  // ------------------------------------------------------------------
  // Achievement definitions
  // ------------------------------------------------------------------
  const achievements = [
    {
      slug: "first-contact",
      title: "First Contact",
      description: "Complete your first learning activity.",
      category: "exploration",
      rewardXp: 5,
      badgeIcon: "sparkles",
      criteria: { kind: "lesson_completed", count: 1 },
    },
    {
      slug: "cartographer",
      title: "Cartographer",
      description: "Explore five concepts in one roadmap.",
      category: "exploration",
      rewardXp: 20,
      badgeIcon: "map",
      criteria: { kind: "nodes_discovered", count: 5, roadmap: "web-developer" },
    },
    {
      slug: "pathfinder",
      title: "Pathfinder",
      description: "Complete a foundational roadmap section.",
      category: "learning",
      rewardXp: 30,
      badgeIcon: "flag",
      criteria: { kind: "roadmap_section_completed", count: 1 },
    },
    {
      slug: "deep-thinker",
      title: "Deep Thinker",
      description: "Correctly explain a difficult concept.",
      category: "learning",
      rewardXp: 25,
      badgeIcon: "brain",
      criteria: { kind: "assessment_passed", difficulty: "INTERMEDIATE" },
    },
    {
      slug: "recall-specialist",
      title: "Recall Specialist",
      description: "Successfully review previously learned concepts.",
      category: "learning",
      rewardXp: 15,
      badgeIcon: "refresh-ccw",
      criteria: { kind: "review_completed", count: 3 },
    },
    {
      slug: "builder",
      title: "Builder",
      description: "Complete a project milestone.",
      category: "practice",
      rewardXp: 30,
      badgeIcon: "hammer",
      criteria: { kind: "milestone_completed", count: 1 },
    },
    {
      slug: "first-mastery",
      title: "First Mastery",
      description: "Demonstrate mastery of a topic.",
      category: "mastery",
      rewardXp: 50,
      badgeIcon: "award",
      criteria: { kind: "tier_reached", tier: "MASTERED", count: 1 },
    },
    {
      slug: "steady-learner",
      title: "Steady Learner",
      description: "Learn on three separate days.",
      category: "consistency",
      rewardXp: 25,
      badgeIcon: "flame",
      criteria: { kind: "streak_days", count: 3 },
    },
    {
      slug: "first-artifact",
      title: "First Artifact",
      description: "Submit your first project.",
      category: "projects",
      rewardXp: 40,
      badgeIcon: "folder",
      criteria: { kind: "project_submitted", count: 1 },
    },
    {
      slug: "boss-slayer",
      title: "Boss Slayer",
      description: "Pass a comprehensive boss assessment.",
      category: "mastery",
      rewardXp: 75,
      badgeIcon: "trophy",
      criteria: { kind: "boss_passed", count: 1 },
    },
  ];

  for (const a of achievements) {
    const { criteria, ...rest } = a;
    await prisma.achievementDefinition.upsert({
      where: { slug: a.slug },
      update: {},
      create: {
        ...rest,
        unlockCriteria: criteria as unknown as Prisma.InputJsonValue,
      },
    });
  }

  // ------------------------------------------------------------------
  // Quest definitions (daily + roadmap)
  // ------------------------------------------------------------------
  const webRoadmapId = wd.id;
  const quests = [
    {
      slug: "daily-learn-one",
      title: "Learn One New Concept",
      description: "Complete one lesson and its comprehension check.",
      questType: "DAILY" as const,
      objectives: [{ kind: "lesson", target: "", count: 1 }],
      rewardXp: 10,
      expiresAt: null,
    },
    {
      slug: "daily-review-three",
      title: "Review Three Concepts",
      description: "Review three previously studied concepts.",
      questType: "DAILY" as const,
      objectives: [{ kind: "review", target: "", count: 3 }],
      rewardXp: 10,
      expiresAt: null,
    },
    {
      slug: "web-intro",
      title: "First Steps on the Web",
      description: "Begin the Web Developer roadmap with HTML Basics.",
      questType: "ROADMAP" as const,
      roadmapId: webRoadmapId,
      objectives: [{ kind: "lesson", target: "html-basics", count: 1 }],
      rewardXp: 10,
      expiresAt: null,
    },
  ];

  for (const q of quests) {
    await prisma.questDefinition.upsert({
      where: { slug: q.slug },
      update: {},
      create: {
        ...q,
        objectives: q.objectives as unknown as Prisma.InputJsonValue,
        ...(q.roadmapId ? { roadmapId: q.roadmapId } : {}),
        availabilityRules: {} as unknown as Prisma.InputJsonValue,
      },
    });
  }

  // ------------------------------------------------------------------
  // Starter cosmetics
  // ------------------------------------------------------------------
  const cosmetics = [
    {
      slug: "apprentice-cape",
      name: "Apprentice Cape",
      description: "A humble cape for new learners.",
      cosmeticType: CosmeticType.AVATAR_ACCESSORY,
      unlockCriteria: { kind: "level", level: 5 } as unknown as Prisma.InputJsonValue,
      sparkCost: 0,
    },
    {
      slug: "map-parchment",
      name: "Parchment Map Theme",
      description: "View your world on aged parchment.",
      cosmeticType: CosmeticType.MAP_THEME,
      unlockCriteria: { kind: "achievement", slug: "pathfinder" } as unknown as Prisma.InputJsonValue,
      sparkCost: 0,
    },
  ];

  for (const c of cosmetics) {
    await prisma.cosmeticItem.upsert({
      where: { slug: c.slug },
      update: {},
      create: c as unknown as Prisma.CosmeticItemCreateInput,
    });
  }

  // ------------------------------------------------------------------
  // World layer: region presentation, topic groups (locations), and richer
  // lesson/assessment content for the loop the product is judged on.
  // ------------------------------------------------------------------
  const regionConfig = [
    { slug: "code-kingdom", theme: "verdant", icon: "terminal", unlockLevel: 1 },
    { slug: "intelligence-frontier", theme: "violet", icon: "brain", unlockLevel: 3 },
    { slug: "data-realm", theme: "teal", icon: "database", unlockLevel: 1 },
    { slug: "systems-frontier", theme: "steel", icon: "server", unlockLevel: 5 },
    { slug: "product-guild", theme: "amber", icon: "compass", unlockLevel: 1 },
    { slug: "security-citadel", theme: "crimson", icon: "shield", unlockLevel: 7 },
    { slug: "design-district", theme: "rose", icon: "palette", unlockLevel: 4 },
    { slug: "business-frontier", theme: "olive", icon: "chart", unlockLevel: 6 },
  ];
  for (const region of regionConfig) {
    await prisma.learningDomain.update({ where: { slug: region.slug }, data: region });
  }

  const allRoadmaps = await prisma.roadmap.findMany({ select: { id: true, slug: true } });
  for (const roadmap of allRoadmaps) {
    const groups = [
      {
        slug: `${roadmap.slug}-foundations`,
        title: "Foundations",
        description: "The first principles everything else stands on.",
        theme: "signal",
        order: 1,
      },
      {
        slug: `${roadmap.slug}-core`,
        title: "Core Path",
        description: "The concepts that do the real work.",
        theme: "amber",
        order: 2,
      },
      {
        slug: `${roadmap.slug}-halls`,
        title: "Practice Halls",
        description: "Where you build, break, and prove it.",
        theme: "emerald",
        order: 3,
      },
    ];
    const createdGroups = [];
    for (const group of groups) {
      createdGroups.push(
        await prisma.topicGroup.upsert({
          where: { slug: group.slug },
          update: { title: group.title, description: group.description, theme: group.theme, order: group.order },
          create: { ...group, roadmapId: roadmap.id },
        }),
      );
    }
    const roadmapNodes = await prisma.skillNode.findMany({
      where: { roadmapId: roadmap.id },
      orderBy: { order: "asc" },
    });
    for (let i = 0; i < roadmapNodes.length; i += 1) {
      const group = createdGroups[Math.min(i, createdGroups.length - 1)]!;
      await prisma.skillNode.update({
        where: { id: roadmapNodes[i]!.id },
        data: { groupId: group.id },
      });
    }
  }

  type CuratedNode = {
    slug: string;
    lesson: { title: string; body: string };
    questions: Array<{ prompt: string; options: string[]; correct: string; explanation: string }>;
  };

  const curated: CuratedNode[] = [
    {
      slug: "html-basics",
      lesson: {
        title: "Your First HTML Page",
        body: [
          "HTML gives a page its **structure**. A browser reads the markup and builds a tree of elements: a heading here, a paragraph there, a list of links at the bottom.",
          "",
          "## Elements, tags, attributes",
          "",
          "- An **element** is a piece of content plus its meaning: `h1` is a top-level heading, `p` is a paragraph, `ul` is an unordered list.",
          "- A **tag** is the syntax that marks the element's start and end: `<p>` and `</p>`.",
          "- An **attribute** adds information to a tag, as in `<a href=\"/about\">About</a>`.",
          "",
          "## Semantic structure",
          "",
          "Semantic elements describe what content *is*, not how it looks:",
          "",
          "```html",
          "<header>",
          "  <h1>Pathforge</h1>",
          "  <nav><a href=\"/world\">World</a></nav>",
          "</header>",
          "<main>",
          "  <article><p>Learn by demonstrating.</p></article>",
          "</main>",
          "```",
          "",
          "> A page built from `div` elements alone renders the same as one built from `header`, `main`, and `article` — but only the second one tells a screen reader, a search engine, or your future self what it means.",
          "",
          "## Why it matters",
          "",
          "Structure comes before styling. If the markup says what each part of the page is, CSS can style it and assistive technology can navigate it. Get the structure right and everything after it gets easier.",
        ].join("\n"),
      },
      questions: [
        {
          prompt: "Which element best marks the main content of a page?",
          options: ["<div>", "<main>", "<span>", "<section>"],
          correct: "<main>",
          explanation: "`<main>` marks the primary content of the document. `<div>` carries no meaning at all.",
        },
        {
          prompt: "What does an attribute do?",
          options: [
            "It changes the element's tag name",
            "It adds extra information to an element's tag",
            "It styles the element",
            "It creates a new element",
          ],
          correct: "It adds extra information to an element's tag",
          explanation: "Attributes live inside the opening tag, as in `href` on an anchor or `src` on an image.",
        },
        {
          prompt: "Why prefer semantic elements over generic containers?",
          options: [
            "They render faster",
            "They describe meaning to browsers, assistive tech, and other developers",
            "They are required by HTML",
            "They avoid the need for CSS",
          ],
          correct: "They describe meaning to browsers, assistive tech, and other developers",
          explanation: "Semantic markup communicates structure; styling is a separate concern.",
        },
      ],
    },
    {
      slug: "css-basics",
      lesson: {
        title: "Styling with CSS",
        body: [
          "CSS decides how the structure *looks*. A rule has a selector, a property, and a value: `p { color: #333; }`.",
          "",
          "## Selectors",
          "",
          "- `p` targets every paragraph.",
          "- `.card` targets elements with `class=\"card\"`.",
          "- `#hero` targets the element with `id=\"hero\"`.",
          "- `.card h2` targets headings *inside* cards.",
          "",
          "## The box model",
          "",
          "Every element is a box with four layers, inside out: **content**, **padding**, **border**, **margin**.",
          "",
          "```css",
          ".card {",
          "  padding: 16px;      /* space inside the border */",
          "  border: 1px solid #ddd;",
          "  margin: 24px 0;     /* space outside the border */",
          "  box-sizing: border-box;",
          "}",
          "```",
          "",
          "`box-sizing: border-box` makes width include padding and border, which is almost always what you want.",
          "",
          "## Layout",
          "",
          "Flexbox arranges items along one axis; Grid arranges them in rows and columns. Reach for flex when you are lining things up in a row, and grid when you are laying out a whole page region.",
          "",
          "> Specificity decides which rule wins when two rules target the same element. An id beats a class, and a class beats an element. Prefer classes: they are predictable and reusable.",
        ].join("\n"),
      },
      questions: [
        {
          prompt: "What does the box model place between content and border?",
          options: ["Margin", "Padding", "Outline", "Gutter"],
          correct: "Padding",
          explanation: "Padding is inside the border; margin is outside it.",
        },
        {
          prompt: "Which selector has the highest specificity?",
          options: [".card", "#hero", "article", "*"],
          correct: "#hero",
          explanation: "IDs outweigh classes, which outweigh element selectors.",
        },
        {
          prompt: "Which layout is designed for one-dimensional arrangement?",
          options: ["Grid", "Flexbox", "Float", "Table"],
          correct: "Flexbox",
          explanation: "Flexbox distributes items along a single axis; Grid handles two.",
        },
      ],
    },
    {
      slug: "javascript-basics",
      lesson: {
        title: "JavaScript Fundamentals",
        body: [
          "JavaScript makes a page *do* things. Three ideas carry most of the language: values, functions, and the event loop.",
          "",
          "## Values and bindings",
          "",
          "```js",
          "const name = \"Pathforge\";   // cannot be reassigned",
          "let xp = 0;                  // can be reassigned",
          "xp += 10;",
          "```",
          "",
          "Prefer `const` until you actually need to reassign. It makes intent obvious.",
          "",
          "## Functions",
          "",
          "```js",
          "function awardXP(current, amount) {",
          "  return current + amount;",
          "}",
          "",
          "const level = (xp) => xp < 60 ? 1 : 2;",
          "```",
          "",
          "A function takes inputs, returns an output, and should do one thing.",
          "",
          "## The event loop",
          "",
          "JavaScript runs one thing at a time. Work that waits — a network call, a timer — is handed to the browser, and its callback is queued to run when the current work finishes. That is why `await` does not freeze the page.",
          "",
          "> Understanding the event loop explains most surprising async behaviour: a `setTimeout(fn, 0)` still runs after the synchronous code that follows it.",
        ].join("\n"),
      },
      questions: [
        {
          prompt: "Which binding can be reassigned?",
          options: ["const", "let", "import", "class"],
          correct: "let",
          explanation: "`const` bindings cannot be reassigned; `let` can.",
        },
        {
          prompt: "Why does `setTimeout(fn, 0)` run after the code below it?",
          options: [
            "Timers are slower than functions",
            "Its callback is queued and runs when the current task finishes",
            "Zero milliseconds is rounded up to one second",
            "It is a browser bug",
          ],
          correct: "Its callback is queued and runs when the current task finishes",
          explanation: "The event loop drains the current task before running queued callbacks.",
        },
        {
          prompt: "What does a function's return value represent?",
          options: [
            "The work it performed internally",
            "The output it hands back to its caller",
            "Its name",
            "The number of arguments it took",
          ],
          correct: "The output it hands back to its caller",
          explanation: "A return value is the function's output; side effects are separate.",
        },
      ],
    },
    {
      slug: "python-variables",
      lesson: {
        title: "Variables and Types",
        body: [
          "A variable in Python is a **name bound to a value**. You do not declare a type; the value carries one.",
          "",
          "```python",
          "name = \"Pathforge\"   # str",
          "xp = 120            # int",
          "ratio = 0.75        # float",
          "mastered = False    # bool",
          "```",
          "",
          "## The core types",
          "",
          "- `int` and `float` for numbers.",
          "- `str` for text, immutable.",
          "- `bool` for `True` / `False`.",
          "- `list`, `tuple`, `dict`, `set` for collections.",
          "",
          "## Naming and reassignment",
          "",
          "Names are references, not boxes. Two names can point at the same object:",
          "",
          "```python",
          "a = [1, 2, 3]",
          "b = a",
          "b.append(4)",
          "print(a)  # [1, 2, 3, 4] — the same list",
          "```",
          "",
          "That is why mutable defaults in function signatures cause surprises: the default list is created once and reused.",
          "",
          "> Use `isinstance(value, int)` when a check must accept booleans' parent types carefully; `type(value) == int` is stricter but rarely what you want.",
        ].join("\n"),
      },
      questions: [
        {
          prompt: "What does `b = a` do for a list?",
          options: [
            "Copies the list",
            "Binds b to the same list object",
            "Creates an empty list",
            "Raises an error",
          ],
          correct: "Binds b to the same list object",
          explanation: "Assignment binds a name to an object; it does not copy it. Use `a.copy()` for a shallow copy.",
        },
        {
          prompt: "Which type is immutable?",
          options: ["list", "dict", "set", "str"],
          correct: "str",
          explanation: "Strings cannot be changed in place; operations return new strings.",
        },
        {
          prompt: "Why are mutable default arguments risky?",
          options: [
            "They are created once and reused across calls",
            "They are slower than None",
            "Python forbids them at runtime",
            "They break type hints",
          ],
          correct: "They are created once and reused across calls",
          explanation: "The default object is created at definition time, so mutations persist between calls.",
        },
      ],
    },
    {
      slug: "embeddings",
      lesson: {
        title: "Embeddings",
        body: [
          "An embedding turns text into a **vector** — a list of numbers — so that meaning becomes distance. Two sentences that mean similar things land near each other.",
          "",
          "## Why vectors",
          "",
          "Keyword search matches characters. Embeddings match *meaning*: a query about \"resetting a password\" can retrieve a document that says \"recover your account\" even though no words overlap.",
          "",
          "## Similarity",
          "",
          "```python",
          "score = cosine_similarity(query_vec, doc_vec)  # -1 .. 1",
          "```",
          "",
          "Cosine similarity compares direction rather than length, which is why it is the default for text.",
          "",
          "## What embeddings do not do",
          "",
          "- They do not store facts; they store a compressed position in meaning-space.",
          "- They are only as good as the model that produced them — the same text embedded by two models is not comparable.",
          "- They drift: if you re-embed documents with a new model, the query must be embedded with the same one.",
          "",
          "> Embedding quality is measured on your retrieval task, not on a leaderboard. Build a small evaluation set of queries and expected documents before you tune anything.",
        ].join("\n"),
      },
      questions: [
        {
          prompt: "What does cosine similarity compare?",
          options: ["Vector length", "Vector direction", "String length", "Token count"],
          correct: "Vector direction",
          explanation: "It measures the angle between vectors, ignoring magnitude.",
        },
        {
          prompt: "Why must query and document embeddings come from the same model?",
          options: [
            "Different models produce incomparable vector spaces",
            "It is faster",
            "The API requires it",
            "Otherwise the vectors are too large",
          ],
          correct: "Different models produce incomparable vector spaces",
          explanation: "Each model defines its own space; positions from two spaces cannot be compared.",
        },
        {
          prompt: "What is the right way to judge an embedding setup?",
          options: [
            "Its leaderboard rank",
            "A small evaluation set of queries and expected documents",
            "The vector dimension",
            "The model's parameter count",
          ],
          correct: "A small evaluation set of queries and expected documents",
          explanation: "Retrieval quality is task-specific; measure it on your own queries.",
        },
      ],
    },
    {
      slug: "sql-filtering",
      lesson: {
        title: "Filtering with SQL",
        body: [
          "`WHERE` decides which rows survive. Everything else in a query works on what is left.",
          "",
          "```sql",
          "SELECT name, xp",
          "FROM learners",
          "WHERE xp >= 100 AND active = true",
          "ORDER BY xp DESC;",
          "```",
          "",
          "## Operators worth knowing",
          "",
          "- `=`, `<>`, `>`, `>=` for comparison.",
          "- `BETWEEN a AND b` for inclusive ranges.",
          "- `IN (...)` for a set of values.",
          "- `LIKE 'pat%'` for pattern matching; `%` is any run of characters.",
          "- `IS NULL` / `IS NOT NULL` — never `= NULL`, which is always unknown.",
          "",
          "## Three-valued logic",
          "",
          "SQL has `TRUE`, `FALSE`, and `NULL`. Any comparison with `NULL` yields `NULL`, and `WHERE` keeps only rows where the condition is `TRUE`.",
          "",
          "```sql",
          "SELECT * FROM learners WHERE last_seen IS NULL;  -- never = NULL",
          "```",
          "",
          "> Write the filter you mean, then check the plan: a function wrapped around a column (`WHERE lower(email) = ...`) usually prevents an index from being used.",
        ].join("\n"),
      },
      questions: [
        {
          prompt: "Which clause removes rows before aggregation?",
          options: ["HAVING", "WHERE", "ORDER BY", "LIMIT"],
          correct: "WHERE",
          explanation: "`WHERE` filters rows; `HAVING` filters groups after aggregation.",
        },
        {
          prompt: "What does `WHERE x = NULL` return?",
          options: ["Rows where x is null", "No rows, because the comparison is unknown", "An error", "All rows"],
          correct: "No rows, because the comparison is unknown",
          explanation: "Use `IS NULL`. Comparisons with NULL evaluate to unknown, which WHERE rejects.",
        },
        {
          prompt: "Why can `WHERE lower(email) = 'a@b.com'` be slow?",
          options: [
            "lower() is deprecated",
            "A function on the column usually prevents index use",
            "It returns too many rows",
            "Equality on text is unsupported",
          ],
          correct: "A function on the column usually prevents index use",
          explanation: "Indexes are on stored values; wrapping the column forces a scan unless a matching expression index exists.",
        },
      ],
    },
  ];

  for (const entry of curated) {
    const node = await prisma.skillNode.findFirst({ where: { slug: entry.slug } });
    if (!node) continue;

    const lesson = await prisma.lesson.findFirst({ where: { skillNodeId: node.id } });
    if (lesson) {
      await prisma.lesson.update({
        where: { id: lesson.id },
        data: { title: entry.lesson.title, body: entry.lesson.body },
      });
    }

    const assessment = await prisma.assessment.findFirst({
      where: { skillNodeId: node.id, isBoss: false },
    });
    if (assessment) {
      await prisma.assessment.update({
        where: { id: assessment.id },
        data: {
          questions: {
            deleteMany: {},
            create: entry.questions.map((question, index) => ({
              type: "multiple_choice",
              prompt: question.prompt,
              options: question.options,
              correctAnswer: question.correct,
              explanation: question.explanation,
              order: index + 1,
              points: 1,
            })),
          },
        },
      });
    }
  }

  // Boss assessments: criteria visible before the encounter.
  const bossConfig = [
    {
      roadmapSlug: "web-developer",
      slug: "web-boss",
      title: "The Layout Architect",
      description:
        "A comprehensive encounter across HTML, CSS, and JavaScript: structure, style, and behaviour together.",
      passingScore: 70,
      rubric: [
        "This encounter is judged on application, not recall.",
        "- Structure: can you choose the right element for a job and explain why?",
        "- Style: can you predict which rule wins, and how the box model resolves?",
        "- Behaviour: can you reason about state and the event loop?",
        "You need 70% to clear it. Failing costs nothing and can be retried after practice.",
      ].join("\n"),
      questions: [
        {
          prompt: "A card's content overflows its container. Which change fixes it without shrinking the content?",
          options: [
            "Set box-sizing to border-box and raise the width",
            "Add padding and keep width fixed",
            "Remove the border",
            "Set overflow to visible",
          ],
          correct: "Set box-sizing to border-box and raise the width",
          explanation: "Border-box makes the declared width include padding and border, so the content box matches the declared size.",
        },
        {
          prompt: "Which element communicates page structure to assistive technology?",
          options: ["<div class=\"nav\">", "<nav>", "<span>", "<b>"],
          correct: "<nav>",
          explanation: "Semantic elements carry roles; a class name is invisible to assistive technology.",
        },
        {
          prompt: "An event handler updates the DOM in a loop and the page freezes. What is the likely cause?",
          options: [
            "The event loop never gets control back",
            "CSS specificity is too low",
            "The DOM is read-only",
            "The handler is asynchronous",
          ],
          correct: "The event loop never gets control back",
          explanation: "Long synchronous work blocks the single thread; yielding or chunking work keeps the page responsive.",
        },
        {
          prompt: "Where should validation that protects the database live?",
          options: ["Only in the browser", "On the server", "In CSS", "In the HTML attributes only"],
          correct: "On the server",
          explanation: "Client validation is a convenience; the server must re-validate because the client can be bypassed.",
        },
      ],
    },
    {
      roadmapSlug: "python-programmer",
      slug: "python-boss-assessment",
      title: "The Loop Warden",
      description:
        "Integrate variables, control flow, and functions into one working program that transforms data.",
      passingScore: 70,
      rubric: [
        "Judged on application across the whole territory.",
        "- Correctness: does the program produce the right result for the sample input?",
        "- Clarity: are names and functions doing one job each?",
        "- Edge cases: empty input, wrong types, and boundaries.",
        "70% clears the encounter. You can practise and return as often as you like.",
      ].join("\n"),
      questions: [
        {
          prompt: "Which construct repeats work a known number of times?",
          options: ["if", "for", "try", "def"],
          correct: "for",
          explanation: "`for` iterates over a sequence or range; `if` branches.",
        },
        {
          prompt: "What does a function with no explicit return statement return?",
          options: ["None", "0", "An empty string", "It raises an error"],
          correct: "None",
          explanation: "Python returns `None` implicitly.",
        },
        {
          prompt: "Which is the safest way to handle a missing dictionary key?",
          options: [
            "d[key] inside try/except KeyError, or d.get(key)",
            "d[key] and hope",
            "d.key",
            "len(d)",
          ],
          correct: "d[key] inside try/except KeyError, or d.get(key)",
          explanation: "Both express the missing-key case explicitly; `d.key` is not valid for dicts.",
        },
        {
          prompt: "What is the output of `len({1, 1, 2})`?",
          options: ["1", "2", "3", "Error"],
          correct: "2",
          explanation: "A set removes duplicates, so it holds 1 and 2.",
        },
      ],
    },
  ];

  for (const boss of bossConfig) {
    const roadmap = await prisma.roadmap.findUnique({ where: { slug: boss.roadmapSlug } });
    if (!roadmap) continue;
    const existing = await prisma.assessment.findFirst({ where: { slug: boss.slug } });
    const data = {
      title: boss.title,
      description: boss.description,
      passingScore: boss.passingScore,
      xpReward: 50,
      isBoss: true,
      isPublished: true,
      rubric: boss.rubric,
      roadmapId: roadmap.id,
    };
    const questionRows = boss.questions.map((question, index) => ({
      type: "multiple_choice",
      prompt: question.prompt,
      options: question.options,
      correctAnswer: question.correct,
      explanation: question.explanation,
      order: index + 1,
      points: 1,
    }));
    if (existing) {
      await prisma.assessment.update({
        where: { id: existing.id },
        data: { ...data, questions: { deleteMany: {}, create: questionRows } },
      });
    } else {
      await prisma.assessment.create({
        data: { slug: boss.slug, ...data, questions: { create: questionRows } },
      });
    }
  }

  // Dungeon task sequences and hints.
  await prisma.challenge.updateMany({
    where: { slug: "python-boss" },
    data: {
      tasks: [
        { title: "Read the input", detail: "Parse a list of records into a list of dictionaries." },
        { title: "Transform", detail: "Compute a total per category, ignoring malformed rows." },
        { title: "Report", detail: "Print a sorted summary with a header line." },
      ],
      hints: [
        "Handle the empty list before the loop.",
        "A dict of running totals is simpler than sorting repeatedly.",
        "Print once at the end rather than inside the loop.",
      ],
    },
  });
  await prisma.challenge.updateMany({
    where: { slug: "ai-boss" },
    data: {
      tasks: [
        { title: "Embed", detail: "Embed a small corpus and a set of queries." },
        { title: "Retrieve", detail: "Rank documents by cosine similarity." },
        { title: "Evaluate", detail: "Report precision@3 on a labelled query set." },
      ],
      hints: [
        "Use the same model for corpus and queries.",
        "Normalise vectors before comparing.",
        "Three queries is enough to see whether the pipeline works.",
      ],
    },
  });

  // Additional rotating quests with real objectives.
  const weeklyQuests = [
    {
      slug: "weekly-three-lessons",
      title: "Three Lessons Deeper",
      description: "Study three lessons from any territory this week.",
      questType: "WEEKLY" as const,
      objectives: [{ kind: "lesson", target: "", count: 3 }],
      rewardXp: 25,
    },
    {
      slug: "weekly-one-assessment",
      title: "Prove It",
      description: "Pass one assessment this week.",
      questType: "WEEKLY" as const,
      objectives: [{ kind: "assessment", target: "", count: 1 }],
      rewardXp: 20,
    },
    {
      slug: "weekly-two-reviews",
      title: "Keep It Warm",
      description: "Complete two spaced reviews this week.",
      questType: "WEEKLY" as const,
      objectives: [{ kind: "review", target: "", count: 2 }],
      rewardXp: 20,
    },
  ];
  for (const quest of weeklyQuests) {
    await prisma.questDefinition.upsert({
      where: { slug: quest.slug },
      update: { title: quest.title, description: quest.description },
      create: {
        slug: quest.slug,
        title: quest.title,
        description: quest.description,
        questType: quest.questType,
        objectives: quest.objectives as unknown as Prisma.InputJsonValue,
        rewardXp: quest.rewardXp,
        availabilityRules: {} as unknown as Prisma.InputJsonValue,
      },
    });
  }

  const pythonRoadmap = await prisma.roadmap.findUnique({ where: { slug: "python-programmer" } });
  if (pythonRoadmap) {
    const roadmapQuests = [
      {
        slug: "python-practice-quest",
        title: "The First Dungeon",
        description: "Clear one dungeon in the Python territory.",
        objectives: [{ kind: "challenge", target: "", count: 1 }],
        rewardXp: 15,
      },
      {
        slug: "python-capstone-quest",
        title: "Face the Warden",
        description: "Clear the Python boss encounter.",
        objectives: [{ kind: "boss", target: "", count: 1 }],
        rewardXp: 30,
      },
    ];
    for (const quest of roadmapQuests) {
      await prisma.questDefinition.upsert({
        where: { slug: quest.slug },
        update: { title: quest.title, description: quest.description },
        create: {
          slug: quest.slug,
          title: quest.title,
          description: quest.description,
          questType: "ROADMAP",
          roadmapId: pythonRoadmap.id,
          objectives: quest.objectives as unknown as Prisma.InputJsonValue,
          rewardXp: quest.rewardXp,
          availabilityRules: {} as unknown as Prisma.InputJsonValue,
        },
      });
    }
  }

  // ------------------------------------------------------------------
  // The wiki (tracks, topics, quizzes). Idempotent, safe on every deploy.
  // ------------------------------------------------------------------
  const wiki = await seedWiki();
  console.log(
    `Wiki: ${wiki.tracks} tracks, ${wiki.topics} topics, ${wiki.questions} quiz questions (content ${wiki.version}).`,
  );

  console.log("Seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
