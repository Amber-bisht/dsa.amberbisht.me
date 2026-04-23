import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import { env } from "./config";
import { problemsRouter } from "./routes/problems";
import { submissionsRouter } from "./routes/submissions";
import { adminRouter } from "./routes/admin";

const app = express();

app.use(
  cors({
    origin: env.CORS_ORIGIN ?? "http://localhost:3000",
    credentials: true
  })
);
app.use(helmet());
app.use(express.json({ limit: "2mb" }));

app.get("/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.use("/problems", problemsRouter);
app.use("/submission", submissionsRouter);
app.use("/submit", submissionsRouter);
app.use("/admin", adminRouter);

app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
  if (error instanceof ZodError) {
    return response.status(400).json({
      error: "Validation error",
      issues: error.flatten()
    });
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return response.status(409).json({ error: "Duplicate resource" });
  }

  console.error(error);
  response.status(500).json({ error: "Internal server error" });
});

app.listen(env.PORT, () => {
  console.log(`API listening on port ${env.PORT}`);
});
