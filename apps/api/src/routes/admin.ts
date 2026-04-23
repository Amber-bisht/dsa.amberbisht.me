import { randomUUID } from "node:crypto";
import { Router } from "express";
import { Difficulty } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { slugify } from "../lib/slugify";
import { optionalAuth, requireAdmin } from "../middleware/auth";

const router = Router();

const problemInputSchema = z.object({
  title: z.string().min(3),
  slug: z.string().min(3).optional(),
  description: z.string().min(20),
  constraints: z.string().min(5),
  difficulty: z.nativeEnum(Difficulty),
  tags: z.array(z.string().min(1)).min(1),
  starterCode: z.string().min(1),
  examples: z
    .array(
      z.object({
        input: z.string(),
        output: z.string(),
        explanation: z.string().optional()
      })
    )
    .min(1),
  timeLimitMs: z.coerce.number().int().positive().max(10000).default(2000),
  memoryLimitMb: z.coerce.number().int().positive().max(1024).default(256),
  testCases: z
    .array(
      z.object({
        input: z.string(),
        output: z.string(),
        isHidden: z.boolean().default(true)
      })
    )
    .min(1)
});

router.post("/problems", optionalAuth, requireAdmin, async (request, response, next) => {
  try {
    const payload = problemInputSchema.parse(request.body);
    const slug = slugify(payload.slug ?? payload.title);

    const problem = await prisma.problem.create({
      data: {
        id: randomUUID(),
        title: payload.title,
        slug,
        description: payload.description,
        constraints: payload.constraints,
        difficulty: payload.difficulty,
        tags: payload.tags.map((tag) => tag.trim().toLowerCase()),
        examples: payload.examples,
        starterCode: payload.starterCode,
        timeLimitMs: payload.timeLimitMs,
        memoryLimitMb: payload.memoryLimitMb,
        testCases: {
          create: payload.testCases.map((testCase) => ({
            id: randomUUID(),
            input: testCase.input,
            output: testCase.output,
            isHidden: testCase.isHidden
          }))
        }
      }
    });

    response.status(201).json({ problem });
  } catch (error) {
    next(error);
  }
});

export const adminRouter = router;

