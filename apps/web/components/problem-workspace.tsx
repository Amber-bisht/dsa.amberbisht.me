"use client";

import Editor from "@monaco-editor/react";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { ProblemDetail, SubmissionRecord } from "@/types/api";
import { getBrowserApiBaseUrl } from "@/lib/api";

const terminalStatuses = new Set(["ACCEPTED", "WRONG_ANSWER", "TLE", "ERROR", "COMPILATION_ERROR"]);

function prettifyLabel(status?: string) {
  if (!status) {
    return "Idle";
  }

  return status
    .toLowerCase()
    .split("_")
    .map((part) => part[0]?.toUpperCase() + part.slice(1))
    .join(" ");
}

export function ProblemWorkspace({ problem }: { problem: ProblemDetail }) {
  const { data: session } = useSession();
  const [leftTab, setLeftTab] = useState<"description" | "submissions">("description");
  const [rightTab, setRightTab] = useState<"testcase" | "result">("testcase");
  const [code, setCode] = useState(problem.starterCode);
  
  // Parameter-based inputs
  const [paramValues, setParamValues] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    problem.config?.parameters?.forEach(p => {
      // Find a sample from test cases if possible
      initial[p.name] = "";
    });
    // Default to the first test case if no params defined
    return initial;
  });

  const [customInput, setCustomInput] = useState(problem.testCases[0]?.input ?? "");
  const [submission, setSubmission] = useState<SubmissionRecord | null>(null);
  const [activeSubmissionId, setActiveSubmissionId] = useState<string | null>(null);
  const [requestState, setRequestState] = useState<"idle" | "run" | "submit">("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [serverBusy, setServerBusy] = useState(false);

  const browserApiBaseUrl = getBrowserApiBaseUrl();
  const isWorking = requestState !== "idle";
  const disableSubmit = isWorking || serverBusy;

  useEffect(() => {
    if (!serverBusy) return;
    const timer = window.setTimeout(() => setServerBusy(false), 5000);
    return () => window.clearTimeout(timer);
  }, [serverBusy]);

  useEffect(() => {
    if (!activeSubmissionId) return;
    let cancelled = false;
    let timeoutId: number | undefined;

    const poll = async () => {
      try {
        const response = await fetch(`${browserApiBaseUrl}/submission/${activeSubmissionId}`, { cache: "no-store" });
        if (!response.ok) throw new Error("Unable to fetch status");
        const payload = (await response.json()) as { submission: SubmissionRecord };
        if (cancelled) return;

        setSubmission(payload.submission);
        if (terminalStatuses.has(payload.submission.status)) {
          setActiveSubmissionId(null);
          setRequestState("idle");
          setRightTab("result");
          return;
        }
        timeoutId = window.setTimeout(poll, 1500);
      } catch (error) {
        if (cancelled) return;
        setErrorMessage(error instanceof Error ? error.message : "Polling failed");
        setRequestState("idle");
      }
    };

    void poll();
    return () => {
      cancelled = true;
      if (timeoutId) window.clearTimeout(timeoutId);
    };
  }, [activeSubmissionId, browserApiBaseUrl]);

  async function startExecution(kind: "RUN" | "SUBMIT") {
    try {
      setRequestState(kind === "RUN" ? "run" : "submit");
      setErrorMessage(null);
      setServerBusy(false);
      if (kind === "RUN") setRightTab("result");

      // Serialize structured params to stdin if they exist
      let finalInput = customInput;
      if (kind === "RUN" && problem.config.parameters?.length) {
        // Special logic for Two Sum serialization: [size] [target] [elements...]
        const numsStr = paramValues["nums"] || "";
        const targetStr = paramValues["target"] || "0";
        // Simple parser for [1,2,3] or 1,2,3
        const nums = numsStr.replace(/[\[\]]/g, "").split(",").map(s => s.trim()).filter(s => s !== "");
        finalInput = `${nums.length} ${targetStr}\n${nums.join(" ")}\n`;
      }

      const response = await fetch(`${browserApiBaseUrl}/submit`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(session?.apiToken ? { Authorization: `Bearer ${session.apiToken}` } : {})
        },
        body: JSON.stringify({
          problemId: problem.id,
          code,
          language: "cpp17",
          kind,
          customInput: kind === "RUN" ? finalInput : undefined
        })
      });

      if (response.status === 503) {
        setServerBusy(true);
        setRequestState("idle");
        setErrorMessage("Server busy, try again soon.");
        return;
      }

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(payload?.error ?? "Submission failed");
      }

      const payload = (await response.json()) as { submissionId: string };
      setSubmission(null);
      setActiveSubmissionId(payload.submissionId);
    } catch (error) {
      setRequestState("idle");
      setErrorMessage(error instanceof Error ? error.message : "Submission failed");
    }
  }

  return (
    <div className="workspace-shell">
      {/* Left Panel: Description & Submissions */}
      <div className="workspace-left pane-container">
        <header className="pane-header">
          <div className="tabs-list">
            <button className={`tab-btn ${leftTab === "description" ? "active" : ""}`} onClick={() => setLeftTab("description")}>
              Description
            </button>
            <button className={`tab-btn ${leftTab === "submissions" ? "active" : ""}`} onClick={() => setLeftTab("submissions")}>
              Submissions
            </button>
          </div>
        </header>
        <div className="pane-content">
          {leftTab === "description" ? (
            <div className="workspace-description">
              <div className="eyebrow">Problem {problem.id.slice(0, 4)}</div>
              <h1>{problem.title}</h1>
              <div className="meta-row">
                <span className={`difficulty difficulty-${problem.difficulty.toLowerCase()}`}>
                  {prettifyLabel(problem.difficulty)}
                </span>
              </div>
              <p className="lead-copy">{problem.description}</p>
              <div className="tag-row">
                {problem.tags.map((tag) => <span className="tag-chip" key={tag}>{tag}</span>)}
              </div>

              <div className="panel">
                <h2>Constraints</h2>
                <pre>{problem.constraints}</pre>
              </div>

              {(problem.examples as any[] || []).map((example, index) => (
                <div className="panel" key={`ex-${index}`}>
                  <h2>Example {index + 1}</h2>
                  <div className="sample-grid">
                    <div><span className="label">Input</span><pre>{example.input}</pre></div>
                    <div><span className="label">Output</span><pre>{example.output}</pre></div>
                  </div>
                  {example.explanation && <p>{example.explanation}</p>}
                </div>
              ))}
            </div>
          ) : (
            <div className="submissions-list">
              <p className="muted">Your past submissions will appear here.</p>
            </div>
          )}
        </div>
      </div>

      {/* Right Panel: Editor & Results */}
      <div className="workspace-right">
        <div className="pane-container editor-pane">
          <header className="pane-header">
            <div className="tabs-list">
              <div className="tab-btn active">Code</div>
            </div>
            <div className="editor-actions">
              <button className="button button-secondary" disabled={disableSubmit} onClick={() => void startExecution("RUN")}>
                {requestState === "run" ? "Running..." : "Run"}
              </button>
              <button className="button" disabled={disableSubmit} onClick={() => void startExecution("SUBMIT")}>
                {requestState === "submit" ? "Submitting..." : "Submit"}
              </button>
            </div>
          </header>
          <div className="pane-content">
            <Editor
              defaultLanguage="cpp"
              height="100%"
              language="cpp"
              theme="vs-light"
              value={code}
              onChange={(v) => setCode(v ?? "")}
              options={{ fontSize: 14, minimap: { enabled: false }, automaticLayout: true, padding: { top: 16 } }}
            />
          </div>
        </div>

        <div className={`pane-container results-pane ${rightTab === "result" ? "expanded" : ""}`}>
          <header className="pane-header">
            <div className="tabs-list">
              <button className={`tab-btn ${rightTab === "testcase" ? "active" : ""}`} onClick={() => setRightTab("testcase")}>
                Testcase
              </button>
              <button className={`tab-btn ${rightTab === "result" ? "active" : ""}`} onClick={() => setRightTab("result")}>
                Test Result
              </button>
            </div>
          </header>
          <div className="pane-content">
            {rightTab === "testcase" ? (
              <div className="testcase-editor">
                {problem.config.parameters?.length ? (
                  <div className="params-grid">
                    {problem.config.parameters.map(p => (
                      <div key={p.name} className="param-field">
                        <span className="label">{p.label} =</span>
                        <input
                          type="text"
                          className="input-field"
                          placeholder={p.type === "array" ? "[2, 7, 11, 15]" : "9"}
                          value={paramValues[p.name] || ""}
                          onChange={(e) => setParamValues(v => ({ ...v, [p.name]: e.target.value }))}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <>
                    <span className="label">Input</span>
                    <textarea
                      className="input-area"
                      rows={8}
                      value={customInput}
                      onChange={(e) => setCustomInput(e.target.value)}
                      placeholder="Enter custom input here..."
                    />
                  </>
                )}
              </div>
            ) : (
              <div className="execution-result">
                <div className="status-panel-top">
                  <span className={`status-badge status-${submission?.status?.toLowerCase() ?? "idle"}`}>
                    {isWorking && !submission ? "Running..." : prettifyLabel(submission?.status)}
                  </span>
                  <div className="metrics-row">
                    <span className="resource-pill">Runtime: {submission?.runtime ?? "-"} ms</span>
                    <span className="resource-pill">Memory: {submission?.memory ?? "-"} KB</span>
                  </div>
                </div>
                
                <p className="verdict-text">{errorMessage ?? submission?.verdictMessage ?? "Run your code first to see results."}</p>

                {submission?.testResults?.length ? (
                  <div className="results-list">
                    {submission.testResults.map((res, i) => (
                      <div className="result-item" key={`res-${i}`}>
                        <strong>Case {(res.index as number) ?? i + 1}</strong>
                        <span>{res.passed ? "Passed" : "Failed"}</span>
                        <span>{String(res.runtimeMs)} ms</span>
                      </div>
                    ))}
                  </div>
                ) : null}

                {submission?.stderr && (
                  <div className="error-log">
                    <span className="label">Error</span>
                    <pre>{submission.stderr}</pre>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
