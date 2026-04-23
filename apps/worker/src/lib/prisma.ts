import { PrismaClient } from "@prisma/client";

declare global {
  var __dsaWorkerPrisma: PrismaClient | undefined;
}

export const prisma =
  global.__dsaWorkerPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"]
  });

if (process.env.NODE_ENV !== "production") {
  global.__dsaWorkerPrisma = prisma;
}

