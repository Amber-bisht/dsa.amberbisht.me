import { randomUUID } from "node:crypto";
import { Router } from "express";
import { SubmissionKind, SubmissionStatus } from "@prisma/client";
import { z } from "zod";
import { env } from "../config";
import { optionalAuth } from "../middleware/auth";
import { prisma } from "../lib/prisma";
import { submissionQueue } from "../lib/queue";
import { getActiveSubmissionCount, releaseSubmissionSlot, reserveSubmissionSlot } from "../lib/submissionGate";

const router = Router();

const createSubmissionSchema = z
  .object({
    problemId: z.string().uuid().optional(),
    problemSlug: z.string().min(1).optional(),
    code: z.string().min(1),
    language: z.enum(["cpp17"]),
    kind: z.nativeEnum(SubmissionKind).optional(),
    customInput: z.string().optional()
  })
  .refine((value) => value.problemId || value.problemSlug, {
    message: "problemId or problemSlug is required",
    path: ["problemId"]
  })
  .refine(
    (value) => (value.kind ?? SubmissionKind.SUBMIT) !== SubmissionKind.RUN || Boolean(value.customInput?.trim()),
    {
      message: "customInput is required for RUN",
      path: ["customInput"]
    }
  );

router.post("/", optionalAuth, async (request, response, next) => {
  try {
    const payload = createSubmissionSchema.parse(request.body);
    const problem = payload.problemId
      ? await prisma.problem.findUnique({ where: { id: payload.problemId } })
      : await prisma.problem.findUnique({ where: { slug: payload.problemSlug } });

    if (!problem) {
      return response.status(404).json({ error: "Problem not found" });
    }

    const submissionId = randomUUID();
    const reserved = await reserveSubmissionSlot(submissionId);

    if (!reserved) {
      const activeJobs = await getActiveSubmissionCount();
      return response.status(503).json({
        error: "Server busy, try again",
        code: "SERVER_BUSY",
        activeJobs,
        maxConcurrentJobs: env.MAX_CONCURRENT_JOBS
      });
    }

    try {
      const submission = await prisma.submission.create({
        data: {
          id: submissionId,
          problemId: problem.id,
          userId: request.user?.userId,
          userEmail: request.user?.email,
          code: payload.code,
          language: payload.language,
          kind: payload.kind ?? SubmissionKind.SUBMIT,
          customInput: payload.customInput ?? null,
          status: SubmissionStatus.PENDING,
          verdictMessage: "Queued for judging"
        }
      });

      await submissionQueue.add(
        "submission.process",
        { submissionId },
        {
          jobId: submissionId
        }
      );

      response.status(202).json({
        submissionId: submission.id,
        status: submission.status
      });
    } catch (error) {
      await releaseSubmissionSlot(submissionId);
      throw error;
    }
  } catch (error) {
    next(error);
  }
});

router.get("/:id", async (request, response, next) => {
  try {
    const submission = await prisma.submission.findUnique({
      where: { id: request.params.id },
      include: {
        problem: {
          select: {
            id: true,
            title: true,
            slug: true
          }
        }
      }
    });

    if (!submission) {
      return response.status(404).json({ error: "Submission not found" });
    }

    response.json({ submission });
  } catch (error) {
    next(error);
  }
});

export const submissionsRouter = router;

