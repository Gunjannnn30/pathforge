-- AlterTable
ALTER TABLE "Assessment" ADD COLUMN     "hints" JSONB,
ADD COLUMN     "rubric" TEXT;

-- AlterTable
ALTER TABLE "Challenge" ADD COLUMN     "hints" JSONB,
ADD COLUMN     "tasks" JSONB;

-- AlterTable
ALTER TABLE "LearningDomain" ADD COLUMN     "icon" TEXT NOT NULL DEFAULT 'orbit',
ADD COLUMN     "theme" TEXT NOT NULL DEFAULT 'verdant',
ADD COLUMN     "unlockLevel" INTEGER NOT NULL DEFAULT 1;

-- AlterTable
ALTER TABLE "SkillNode" ADD COLUMN     "groupId" TEXT;

-- AlterTable
ALTER TABLE "UserQuest" ADD COLUMN     "periodKey" TEXT;

-- AlterTable
ALTER TABLE "UserSkillProgress" ADD COLUMN     "lastEvidenceAt" TIMESTAMP(3),
ADD COLUMN     "reviewDueAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "TopicGroup" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "roadmapId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "theme" TEXT NOT NULL DEFAULT 'signal',
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TopicGroup_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "TopicGroup_slug_key" ON "TopicGroup"("slug");

-- CreateIndex
CREATE INDEX "TopicGroup_roadmapId_idx" ON "TopicGroup"("roadmapId");

-- CreateIndex
CREATE INDEX "TopicGroup_order_idx" ON "TopicGroup"("order");

-- CreateIndex
CREATE INDEX "SkillNode_groupId_idx" ON "SkillNode"("groupId");

-- CreateIndex
CREATE UNIQUE INDEX "UserQuest_userId_questId_periodKey_key" ON "UserQuest"("userId", "questId", "periodKey");

-- AddForeignKey
ALTER TABLE "SkillNode" ADD CONSTRAINT "SkillNode_groupId_fkey" FOREIGN KEY ("groupId") REFERENCES "TopicGroup"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TopicGroup" ADD CONSTRAINT "TopicGroup_roadmapId_fkey" FOREIGN KEY ("roadmapId") REFERENCES "Roadmap"("id") ON DELETE CASCADE ON UPDATE CASCADE;

