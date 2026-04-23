import { promises as fs } from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { env } from "../config";

const RUNNER_ROOT = path.join(env.RUNNER_DATA_PATH, "submissions");

export type RunnerTestCase = {
  input: string;
  output: string;
  isHidden: boolean;
};

export type RunnerExecutionOptions = {
  submissionId: string;
  code: string;
  language: string;
  kind: "RUN" | "SUBMIT";
  customInput?: string | null;
  timeLimitMs: number;
  memoryLimitMb: number;
  testCases: RunnerTestCase[];
};

export type RunnerExecutionResult = {
  status: "ACCEPTED" | "WRONG_ANSWER" | "TLE" | "ERROR" | "COMPILATION_ERROR";
  runtime: number | null;
  memory: number | null;
  stdout: string | null;
  stderr: string | null;
  compilerOutput: string | null;
  verdictMessage: string;
  testResults: Array<Record<string, unknown>>;
};

function getSubmissionDirName(submissionId: string) {
  return `submission-${submissionId}`;
}

function getWorkspacePath(submissionId: string) {
  return path.join(RUNNER_ROOT, getSubmissionDirName(submissionId));
}

export async function cleanupSubmissionWorkspace(submissionId: string) {
  await fs.rm(getWorkspacePath(submissionId), { recursive: true, force: true });
}

export async function executeSubmissionInDocker(options: RunnerExecutionOptions): Promise<RunnerExecutionResult> {
  const workspacePath = getWorkspacePath(options.submissionId);
  const dirName = getSubmissionDirName(options.submissionId);
  const manifestPath = path.join(workspacePath, "manifest.json");
  const sourcePath = path.join(workspacePath, "main.cpp");
  const resultPath = path.join(workspacePath, "result.json");

  await cleanupSubmissionWorkspace(options.submissionId);
  await fs.mkdir(workspacePath, { recursive: true });
  await fs.writeFile(sourcePath, options.code, "utf8");
  await fs.writeFile(
    manifestPath,
    JSON.stringify(
      {
        language: options.language,
        kind: options.kind,
        customInput: options.customInput ?? null,
        timeLimitMs: options.timeLimitMs,
        memoryLimitMb: options.memoryLimitMb,
        testCases: options.testCases
      },
      null,
      2
    ),
    "utf8"
  );

  const containerName = `judge-${options.submissionId}`;
  const timeoutMs = Math.max(15000, options.timeLimitMs * Math.max(options.testCases.length, 1) + 10000);

  await new Promise<void>((resolve, reject) => {
    let settled = false;

    const finish = (callback: () => void) => {
      if (settled) {
        return;
      }

      settled = true;
      callback();
    };

    const args = [
      "run",
      "--rm",
      "--name",
      containerName,
      `--memory=${options.memoryLimitMb}m`,
      `--cpus=${env.RUNNER_CPU_LIMIT}`,
      "--network=none",
      "--pids-limit=64",
      "--security-opt=no-new-privileges",
      "--cap-drop=ALL",
      "--read-only",
      "--tmpfs",
      "/tmp:rw,noexec,nosuid,size=64m",
      "--mount",
      `type=bind,source=${env.RUNNER_DATA_PATH},target=/runner-data`,
      env.RUNNER_IMAGE,
      "python3",
      "/opt/runner/run.py",
      `/runner-data/submissions/${dirName}`
    ];

    const child = spawn("docker", args, {
      stdio: ["ignore", "pipe", "pipe"]
    });

    let stderr = "";
    let stdout = "";

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });

    const timeout = setTimeout(() => {
      const kill = spawn("docker", ["kill", containerName], { stdio: "ignore" });
      kill.on("close", () => {
        finish(() => reject(new Error("Runner container timed out")));
      });
      kill.on("error", () => {
        finish(() => reject(new Error("Runner container timed out")));
      });
    }, timeoutMs);

    child.on("error", (error) => {
      clearTimeout(timeout);
      finish(() => reject(error));
    });

    child.on("close", async (code) => {
      clearTimeout(timeout);

      if (settled) {
        return;
      }

      if (code !== 0) {
        try {
          await fs.access(resultPath);
          finish(() => resolve());
          return;
        } catch {
          finish(() => reject(new Error(stderr || stdout || `docker run failed with code ${code}`)));
          return;
        }
      }

      finish(() => resolve());
    });
  });

  const result = await fs.readFile(resultPath, "utf8");
  return JSON.parse(result) as RunnerExecutionResult;
}
