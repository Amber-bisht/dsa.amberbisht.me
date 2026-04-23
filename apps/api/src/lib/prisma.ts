import { PrismaClient } from "@prisma/client";

declare global {
  var __dsaApiPrisma: PrismaClient | undefined;
}

export const prisma =
  global.__dsaApiPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "warn", "error"] : ["error"]
  });

if (process.env.NODE_ENV !== "production") {
  global.__dsaApiPrisma = prisma;
}

