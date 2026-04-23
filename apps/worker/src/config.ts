import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url(),
  RUNNER_IMAGE: z.string().min(1),
  RUNNER_VOLUME_NAME: z.string().min(1),
  RUNNER_TIME_LIMIT_MS: z.coerce.number().int().positive().default(2000),
  RUNNER_MEMORY_LIMIT_MB: z.coerce.number().int().positive().default(256),
  RUNNER_CPU_LIMIT: z.coerce.number().positive().default(0.5),
  JOB_LEASE_TTL_MS: z.coerce.number().int().positive().default(300000),
  MAX_CONCURRENT_JOBS: z.coerce.number().int().positive().default(5),
  RUNNER_DATA_PATH: z.string().default("/runner-data")
});

export const env = envSchema.parse(process.env);

