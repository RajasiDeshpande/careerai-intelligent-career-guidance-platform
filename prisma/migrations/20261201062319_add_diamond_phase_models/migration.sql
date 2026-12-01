-- AlterTable
ALTER TABLE "Assessment" ADD COLUMN     "difficulty" TEXT,
ADD COLUMN     "timeLimitSeconds" INTEGER,
ADD COLUMN     "timeSpentSeconds" INTEGER,
ADD COLUMN     "topic" TEXT,
ADD COLUMN     "topicBreakdown" JSONB;

-- CreateTable
CREATE TABLE "CodingSubmission" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "topic" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL,
    "language" TEXT NOT NULL,
    "problem" JSONB NOT NULL,
    "code" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "passedCount" INTEGER NOT NULL DEFAULT 0,
    "totalCount" INTEGER NOT NULL DEFAULT 0,
    "score" DOUBLE PRECISION,
    "executionResults" JSONB,
    "explanation" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CodingSubmission_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScheduledInterview" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "interviewType" TEXT NOT NULL,
    "experienceLevel" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL,
    "scheduledFor" TIMESTAMP(3) NOT NULL,
    "timeZone" TEXT NOT NULL,
    "durationMinutes" INTEGER NOT NULL DEFAULT 15,
    "questionLimit" INTEGER NOT NULL DEFAULT 5,
    "topics" TEXT[],
    "useResume" BOOLEAN NOT NULL DEFAULT false,
    "reminderMinutesBefore" INTEGER NOT NULL DEFAULT 15,
    "reminderSentAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'SCHEDULED',
    "voiceSessionId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ScheduledInterview_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CodingSubmission_userId_createdAt_idx" ON "CodingSubmission"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "ScheduledInterview_userId_scheduledFor_idx" ON "ScheduledInterview"("userId", "scheduledFor");

-- CreateIndex
CREATE INDEX "ScheduledInterview_status_scheduledFor_idx" ON "ScheduledInterview"("status", "scheduledFor");

-- CreateIndex
CREATE INDEX "Assessment_userId_category_idx" ON "Assessment"("userId", "category");

-- AddForeignKey
ALTER TABLE "CodingSubmission" ADD CONSTRAINT "CodingSubmission_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduledInterview" ADD CONSTRAINT "ScheduledInterview_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
