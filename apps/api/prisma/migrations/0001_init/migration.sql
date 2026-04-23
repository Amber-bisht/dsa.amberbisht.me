CREATE TYPE "Difficulty" AS ENUM ('EASY', 'MEDIUM', 'HARD');
CREATE TYPE "SubmissionStatus" AS ENUM ('PENDING', 'RUNNING', 'ACCEPTED', 'WRONG_ANSWER', 'TLE', 'ERROR', 'COMPILATION_ERROR');
CREATE TYPE "SubmissionKind" AS ENUM ('SUBMIT', 'RUN');

CREATE TABLE "Problem" (
  "id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "constraints" TEXT NOT NULL,
  "difficulty" "Difficulty" NOT NULL,
  "tags" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "examples" JSONB NOT NULL,
  "starterCode" TEXT NOT NULL,
  "timeLimitMs" INTEGER NOT NULL DEFAULT 2000,
  "memoryLimitMb" INTEGER NOT NULL DEFAULT 256,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Problem_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "TestCase" (
  "id" TEXT NOT NULL,
  "problemId" TEXT NOT NULL,
  "input" TEXT NOT NULL,
  "output" TEXT NOT NULL,
  "isHidden" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "TestCase_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Submission" (
  "id" TEXT NOT NULL,
  "userId" TEXT,
  "userEmail" TEXT,
  "problemId" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "language" TEXT NOT NULL,
  "kind" "SubmissionKind" NOT NULL DEFAULT 'SUBMIT',
  "customInput" TEXT,
  "status" "SubmissionStatus" NOT NULL DEFAULT 'PENDING',
  "runtime" INTEGER,
  "memory" INTEGER,
  "stdout" TEXT,
  "stderr" TEXT,
  "compilerOutput" TEXT,
  "verdictMessage" TEXT,
  "testResults" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Submission_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Problem_slug_key" ON "Problem"("slug");
CREATE INDEX "TestCase_problemId_idx" ON "TestCase"("problemId");
CREATE INDEX "Submission_problemId_idx" ON "Submission"("problemId");
CREATE INDEX "Submission_createdAt_idx" ON "Submission"("createdAt");

ALTER TABLE "TestCase"
  ADD CONSTRAINT "TestCase_problemId_fkey"
  FOREIGN KEY ("problemId") REFERENCES "Problem"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Submission"
  ADD CONSTRAINT "Submission_problemId_fkey"
  FOREIGN KEY ("problemId") REFERENCES "Problem"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

