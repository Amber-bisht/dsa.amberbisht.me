import { Router } from "express";
import { prisma } from "../lib/prisma";

const router = Router();

router.get("/", async (_request, response, next) => {
  try {
    const problems = await prisma.problem.findMany({
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        title: true,
        slug: true,
        difficulty: true,
        tags: true,
        timeLimitMs: true,
        memoryLimitMb: true
      }
    });

    response.json({ problems });
  } catch (error) {
    next(error);
  }
});

router.get("/:slug", async (request, response, next) => {
  try {
    const problem = await prisma.problem.findUnique({
      where: { slug: request.params.slug },
      include: {
        testCases: {
          where: { isHidden: false },
          select: {
            id: true,
            input: true,
            output: true,
            isHidden: true
          }
        }
      }
    });

    if (!problem) {
      return response.status(404).json({ error: "Problem not found" });
    }

    response.json({ problem });
  } catch (error) {
    next(error);
  }
});

export const problemsRouter = router;

