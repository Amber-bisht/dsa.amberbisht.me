import { ProblemDetail, ProblemSummary } from "@/types/api";

const publicApiBaseUrl = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:4000";
const internalApiBaseUrl = process.env.INTERNAL_API_BASE_URL ?? publicApiBaseUrl;

export function getBrowserApiBaseUrl() {
  return publicApiBaseUrl;
}

export function getServerApiBaseUrl() {
  return internalApiBaseUrl;
}

export async function getProblems() {
  const response = await fetch(`${getServerApiBaseUrl()}/problems`, {
    cache: "no-store"
  });

  if (!response.ok) {
    throw new Error("Failed to load problems");
  }

  const payload = (await response.json()) as { problems: ProblemSummary[] };
  return payload.problems;
}

export async function getProblemBySlug(slug: string) {
  const response = await fetch(`${getServerApiBaseUrl()}/problems/${slug}`, {
    cache: "no-store"
  });

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error("Failed to load problem");
  }

  const payload = (await response.json()) as { problem: ProblemDetail };
  return payload.problem;
}

