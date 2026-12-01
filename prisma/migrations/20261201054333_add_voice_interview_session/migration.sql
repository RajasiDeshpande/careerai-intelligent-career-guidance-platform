-- CreateTable
CREATE TABLE "VoiceInterviewSession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "experienceLevel" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL,
    "interviewType" TEXT NOT NULL,
    "durationMinutes" INTEGER,
    "questionLimit" INTEGER,
    "usedResume" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'INITIALIZING',
    "transcript" JSONB[],
    "coveredTopics" TEXT[],
    "internalEvaluations" JSONB[],
    "report" JSONB,
    "overallScore" DOUBLE PRECISION,
    "technicalScore" DOUBLE PRECISION,
    "communicationScore" DOUBLE PRECISION,
    "durationSeconds" INTEGER NOT NULL DEFAULT 0,
    "latencyMetrics" JSONB,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VoiceInterviewSession_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "VoiceInterviewSession_userId_createdAt_idx" ON "VoiceInterviewSession"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "VoiceInterviewSession_userId_status_idx" ON "VoiceInterviewSession"("userId", "status");

-- AddForeignKey
ALTER TABLE "VoiceInterviewSession" ADD CONSTRAINT "VoiceInterviewSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
