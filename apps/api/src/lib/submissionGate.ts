import { env } from "../config";
import { redis } from "./redis";

const ACTIVE_LEASES_KEY = "submission:active_leases";

const reserveScript = `
  local key = KEYS[1]
  local now = tonumber(ARGV[1])
  local ttl = tonumber(ARGV[2])
  local limit = tonumber(ARGV[3])
  local member = ARGV[4]

  redis.call("ZREMRANGEBYSCORE", key, "-inf", now)
  local current = redis.call("ZCARD", key)
  if current >= limit then
    return 0
  end

  redis.call("ZADD", key, now + ttl, member)
  return 1
`;

export async function reserveSubmissionSlot(submissionId: string) {
  const now = Date.now();
  const result = await redis.eval(
    reserveScript,
    1,
    ACTIVE_LEASES_KEY,
    now,
    env.JOB_LEASE_TTL_MS,
    env.MAX_CONCURRENT_JOBS,
    submissionId
  );

  return Number(result) === 1;
}

export async function releaseSubmissionSlot(submissionId: string) {
  await redis.zrem(ACTIVE_LEASES_KEY, submissionId);
}

export async function refreshSubmissionSlot(submissionId: string) {
  await redis.zadd(ACTIVE_LEASES_KEY, Date.now() + env.JOB_LEASE_TTL_MS, submissionId);
}

export async function getActiveSubmissionCount() {
  const now = Date.now();
  await redis.zremrangebyscore(ACTIVE_LEASES_KEY, "-inf", now);
  return redis.zcard(ACTIVE_LEASES_KEY);
}

