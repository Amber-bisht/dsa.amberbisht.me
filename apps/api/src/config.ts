import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),
  PORT: z.coerce.number().int().positive().default(4000),
  MAX_CONCURRENT_JOBS: z.coerce.number().int().positive().default(5),
  JOB_LEASE_TTL_MS: z.coerce.number().int().positive().default(300000),
  API_JWT_SECRET: z.string().min(16),
  CORS_ORIGIN: z.string().optional()
});

export const env = envSchema.parse(process.env);

