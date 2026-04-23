export type ProblemSummary = {
  
  id: string;
  title: string;
  slug: string;
  difficulty: "EASY" | "MEDIUM" | "HARD";
  tags: string[];
  timeLimitMs: number;
  memoryLimitMb: number;
};

export type ProblemExample = {
  input: string;
  output: string;
  explanation?: string;
};

export type PublicTestCase = {
  id: string;
  input: string;
  output: string;
  isHidden: boolean;
};

export type ProblemDetail = ProblemSummary & {
  description: string;
  constraints: string;
  examples: ProblemExample[];
  starterCode: string;
  driverCode: string;
  config: {
    parameters?: Array<{ name: string; type: string; label: string }>;
  };
  testCases: PublicTestCase[];
};

export type SubmissionRecord = {
  id: string;
  userId: string | null;
  userEmail: string | null;
  problemId: string;
  code: string;
  language: string;
  kind: "RUN" | "SUBMIT";
  customInput: string | null;
  status: "PENDING" | "RUNNING" | "ACCEPTED" | "WRONG_ANSWER" | "TLE" | "ERROR" | "COMPILATION_ERROR";
  runtime: number | null;
  memory: number | null;
  stdout: string | null;
  stderr: string | null;
  compilerOutput: string | null;
  verdictMessage: string | null;
  testResults: Array<Record<string, unknown>> | null;
  createdAt: string;
  updatedAt: string;
  problem: {
    id: string;
    title: string;
    slug: string;
  };
};

