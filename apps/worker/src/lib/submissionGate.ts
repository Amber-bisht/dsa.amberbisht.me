import { env } from "../config";
import { redis } from "./redis";

const ACTIVE_LEASES_KEY = "submission:active_leases";

export async function refreshSubmissionSlot(submissionId: string) {
  await redis.zadd(ACTIVE_LEASES_KEY, Date.now() + env.JOB_LEASE_TTL_MS, submissionId);
}

export async function releaseSubmissionSlot(submissionId: string) {
  await redis.zrem(ACTIVE_LEASES_KEY, submissionId);
}

