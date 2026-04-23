import { Queue } from "bullmq";
import { redis } from "./redis";

export const SUBMISSION_QUEUE = "submission-queue";

export type SubmissionJobData = {
  submissionId: string;
};

export const submissionQueue = new Queue<SubmissionJobData>(SUBMISSION_QUEUE, {
  connection: redis,
  defaultJobOptions: {
    attempts: 1,
    removeOnComplete: 500,
    removeOnFail: 500
  }
});

