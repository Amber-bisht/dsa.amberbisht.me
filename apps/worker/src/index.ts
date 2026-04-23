import "dotenv/config";
import { Worker } from "bullmq";
import { Prisma, SubmissionKind, SubmissionStatus } from "@prisma/client";
import { env } from "./config";
import { prisma } from "./lib/prisma";
import { redis } from "./lib/redis";
import { SUBMISSION_QUEUE, type SubmissionJobData } from "./lib/queue";
import { cleanupSubmissionWorkspace, executeSubmissionInDocker } from "./lib/dockerRunner";
import { refreshSubmissionSlot, releaseSubmissionSlot } from "./lib/submissionGate";

const worker = new Worker<SubmissionJobData>(
  SUBMISSION_QUEUE,
  async (job) => {
    const submission = await prisma.submission.findUnique({
      where: { id: job.data.submissionId },
      include: {
        problem: {
          include: {
            testCases: {
              orderBy: { createdAt: "asc" }
            }
          }
        }
      }
    });

    if (!submission) {
      return;
    }

    const keepLeaseAlive = setInterval(() => {
      void refreshSubmissionSlot(submission.id);
    }, Math.max(10000, Math.floor(env.JOB_LEASE_TTL_MS / 2)));

    try {
      await refreshSubmissionSlot(submission.id);
      await prisma.submission.update({
        where: { id: submission.id },
        data: {
          status: SubmissionStatus.RUNNING,
          verdictMessage:
            submission.kind === SubmissionKind.RUN ? "Running custom input" : "Running against official tests"
        }
      });

      const headers = "#include <bits/stdc++.h>\nusing namespace std;\n";
      const result = await executeSubmissionInDocker({
        submissionId: submission.id,
        code: `${headers}\n${submission.code}\n\n${submission.problem.driverCode}`,
        language: submission.language,
        kind: submission.kind,
        customInput: submission.customInput,
        timeLimitMs: Math.min(submission.problem.timeLimitMs, env.RUNNER_TIME_LIMIT_MS),
        memoryLimitMb: Math.min(submission.problem.memoryLimitMb, env.RUNNER_MEMORY_LIMIT_MB),
        testCases:
          submission.kind === SubmissionKind.RUN
            ? []
            : submission.problem.testCases.map((testCase) => ({
                input: testCase.input,
                output: testCase.output,
                isHidden: testCase.isHidden
              }))
      });

      await prisma.submission.update({
        where: { id: submission.id },
        data: {
          status: result.status as SubmissionStatus,
          runtime: result.runtime,
          memory: result.memory,
          stdout: result.stdout,
          stderr: result.stderr,
          compilerOutput: result.compilerOutput,
          verdictMessage: result.verdictMessage,
          testResults: result.testResults as Prisma.InputJsonValue
        }
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown worker failure";

      await prisma.submission.update({
        where: { id: submission.id },
        data: {
          status: SubmissionStatus.ERROR,
          verdictMessage: message,
          stderr: message
        }
      });
    } finally {
      clearInterval(keepLeaseAlive);
      await releaseSubmissionSlot(submission.id);
      await cleanupSubmissionWorkspace(submission.id);
    }
  },
  {
    connection: redis,
    concurrency: env.MAX_CONCURRENT_JOBS
  }
);

worker.on("ready", () => {
  console.log("Worker is ready");
});

worker.on("completed", (job) => {
  console.log(`Processed submission ${job.id}`);
});

worker.on("failed", (job, error) => {
  console.error(`Submission ${job?.id ?? "unknown"} failed`, error);
});

process.on("SIGINT", async () => {
  await worker.close();
  await prisma.$disconnect();
  await redis.quit();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  await worker.close();
  await prisma.$disconnect();
  await redis.quit();
  process.exit(0);
});
