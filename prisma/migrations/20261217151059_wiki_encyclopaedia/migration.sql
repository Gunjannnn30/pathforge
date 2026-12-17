-- CreateTable
CREATE TABLE "WikiTrack" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "tagline" TEXT NOT NULL DEFAULT '',
    "description" TEXT NOT NULL,
    "role" TEXT,
    "theme" TEXT NOT NULL DEFAULT 'signal',
    "icon" TEXT NOT NULL DEFAULT 'orbit',
    "order" INTEGER NOT NULL DEFAULT 0,
    "difficulty" "Difficulty" NOT NULL DEFAULT 'FOUNDATIONAL',
    "sourceName" TEXT NOT NULL DEFAULT 'roadmap.sh',
    "sourceUrl" TEXT NOT NULL,
    "topicCount" INTEGER NOT NULL DEFAULT 0,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WikiTrack_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WikiTopic" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "trackId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "groupTitle" TEXT NOT NULL DEFAULT 'Foundations',
    "depth" TEXT NOT NULL DEFAULT 'standard',
    "summary" TEXT NOT NULL,
    "why" TEXT NOT NULL,
    "ideas" JSONB NOT NULL,
    "example" TEXT,
    "code" TEXT,
    "codeLanguage" TEXT,
    "mistakes" JSONB NOT NULL,
    "sources" JSONB NOT NULL,
    "diagram" JSONB,
    "seeAlso" JSONB,
    "covers" JSONB NOT NULL,
    "readMinutes" INTEGER NOT NULL DEFAULT 4,
    "position" INTEGER NOT NULL DEFAULT 0,
    "searchText" TEXT NOT NULL DEFAULT '',
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WikiTopic_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WikiQuiz" (
    "id" TEXT NOT NULL,
    "topicId" TEXT NOT NULL,
    "passingScore" INTEGER NOT NULL DEFAULT 70,
    "xpReward" INTEGER NOT NULL DEFAULT 15,
    "questionCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WikiQuiz_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WikiQuizQuestion" (
    "id" TEXT NOT NULL,
    "quizId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "options" JSONB NOT NULL,
    "correctAnswer" TEXT NOT NULL,
    "explanation" TEXT NOT NULL,
    "sectionKey" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "points" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "WikiQuizQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WikiQuizAttempt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "quizId" TEXT NOT NULL,
    "score" INTEGER NOT NULL,
    "passed" BOOLEAN NOT NULL,
    "answers" JSONB,
    "feedback" TEXT,
    "xpAwarded" INTEGER NOT NULL DEFAULT 0,
    "attemptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),

    CONSTRAINT "WikiQuizAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WikiNote" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "trackId" TEXT,
    "topicId" TEXT,
    "title" TEXT NOT NULL DEFAULT 'Untitled note',
    "body" TEXT NOT NULL,
    "searchText" TEXT NOT NULL DEFAULT '',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WikiNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ContentVersion" (
    "id" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "seededAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ContentVersion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "WikiTrack_slug_key" ON "WikiTrack"("slug");

-- CreateIndex
CREATE INDEX "WikiTrack_order_idx" ON "WikiTrack"("order");

-- CreateIndex
CREATE INDEX "WikiTrack_isPublished_idx" ON "WikiTrack"("isPublished");

-- CreateIndex
CREATE UNIQUE INDEX "WikiTopic_slug_key" ON "WikiTopic"("slug");

-- CreateIndex
CREATE INDEX "WikiTopic_trackId_position_idx" ON "WikiTopic"("trackId", "position");

-- CreateIndex
CREATE INDEX "WikiTopic_trackId_groupTitle_idx" ON "WikiTopic"("trackId", "groupTitle");

-- CreateIndex
CREATE INDEX "WikiTopic_depth_idx" ON "WikiTopic"("depth");

-- CreateIndex
CREATE INDEX "WikiTopic_isPublished_idx" ON "WikiTopic"("isPublished");

-- CreateIndex
CREATE UNIQUE INDEX "WikiQuiz_topicId_key" ON "WikiQuiz"("topicId");

-- CreateIndex
CREATE INDEX "WikiQuizQuestion_quizId_order_idx" ON "WikiQuizQuestion"("quizId", "order");

-- CreateIndex
CREATE INDEX "WikiQuizAttempt_userId_quizId_idx" ON "WikiQuizAttempt"("userId", "quizId");

-- CreateIndex
CREATE INDEX "WikiQuizAttempt_userId_attemptedAt_idx" ON "WikiQuizAttempt"("userId", "attemptedAt");

-- CreateIndex
CREATE INDEX "WikiNote_userId_updatedAt_idx" ON "WikiNote"("userId", "updatedAt");

-- CreateIndex
CREATE INDEX "WikiNote_userId_topicId_idx" ON "WikiNote"("userId", "topicId");

-- CreateIndex
CREATE INDEX "WikiNote_userId_trackId_idx" ON "WikiNote"("userId", "trackId");

-- AddForeignKey
ALTER TABLE "WikiTopic" ADD CONSTRAINT "WikiTopic_trackId_fkey" FOREIGN KEY ("trackId") REFERENCES "WikiTrack"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WikiQuiz" ADD CONSTRAINT "WikiQuiz_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "WikiTopic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WikiQuizQuestion" ADD CONSTRAINT "WikiQuizQuestion_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "WikiQuiz"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WikiQuizAttempt" ADD CONSTRAINT "WikiQuizAttempt_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WikiQuizAttempt" ADD CONSTRAINT "WikiQuizAttempt_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "WikiQuiz"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WikiNote" ADD CONSTRAINT "WikiNote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WikiNote" ADD CONSTRAINT "WikiNote_trackId_fkey" FOREIGN KEY ("trackId") REFERENCES "WikiTrack"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WikiNote" ADD CONSTRAINT "WikiNote_topicId_fkey" FOREIGN KEY ("topicId") REFERENCES "WikiTopic"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- XP ledger: quizzes award through the same idempotent ledger as assessments.
ALTER TABLE "XPTransaction" ADD COLUMN "wikiQuizId" TEXT;
CREATE INDEX "XPTransaction_wikiQuizId_idx" ON "XPTransaction"("wikiQuizId");

-- Full-text search across wiki entries and the learner's notes.
-- A GIN index on a generated tsvector keeps search fast as the wiki grows past
-- a few hundred entries without a second search service.
ALTER TABLE "WikiTopic" ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (to_tsvector('english', coalesce("title", '') || ' ' || coalesce("summary", '') || ' ' || coalesce("searchText", ''))) STORED;
CREATE INDEX "WikiTopic_searchVector_idx" ON "WikiTopic" USING GIN ("searchVector");

ALTER TABLE "WikiNote" ADD COLUMN "searchVector" tsvector
  GENERATED ALWAYS AS (to_tsvector('english', coalesce("title", '') || ' ' || coalesce("searchText", ''))) STORED;
CREATE INDEX "WikiNote_searchVector_idx" ON "WikiNote" USING GIN ("searchVector");
