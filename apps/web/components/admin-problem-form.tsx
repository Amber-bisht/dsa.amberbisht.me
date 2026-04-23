"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { getBrowserApiBaseUrl } from "@/lib/api";

const starterCodeTemplate = `#include <bits/stdc++.h>
using namespace std;

int main() {
  ios::sync_with_stdio(false);
  cin.tie(nullptr);

  return 0;
}
`;

export function AdminProblemForm() {
  const router = useRouter();
  const { data: session } = useSession();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [constraints, setConstraints] = useState("");
  const [difficulty, setDifficulty] = useState("EASY");
  const [tags, setTags] = useState("array, hash-map");
  const [starterCode, setStarterCode] = useState(starterCodeTemplate);
  const [examplesJson, setExamplesJson] = useState(
    JSON.stringify(
      [
        {
          input: "4 9\n2 7 11 15\n",
          output: "0 1\n",
          explanation: "nums[0] + nums[1] = 9"
        }
      ],
      null,
      2
    )
  );
  const [testCasesJson, setTestCasesJson] = useState(
    JSON.stringify(
      [
        {
          input: "4 9\n2 7 11 15\n",
          output: "0 1\n",
          isHidden: false
        },
        {
          input: "5 10\n8 1 2 7 11\n",
          output: "2 3\n",
          isHidden: true
        }
      ],
      null,
      2
    )
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!session?.apiToken) {
      setFeedback("Admin authentication token is missing.");
      return;
    }

    try {
      setIsSaving(true);
      setFeedback(null);

      const response = await fetch(`${getBrowserApiBaseUrl()}/admin/problems`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.apiToken}`
        },
        body: JSON.stringify({
          title,
          slug: slug || undefined,
          description,
          constraints,
          difficulty,
          tags: tags
            .split(",")
            .map((tag) => tag.trim())
            .filter(Boolean),
          starterCode,
          examples: JSON.parse(examplesJson),
          testCases: JSON.parse(testCasesJson)
        })
      });

      const payload = (await response.json().catch(() => null)) as { error?: string; problem?: { slug: string } } | null;

      if (!response.ok || !payload?.problem) {
        throw new Error(payload?.error ?? "Failed to create problem");
      }

      router.push(`/${payload.problem.slug}`);
      router.refresh();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Failed to create problem");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form className="admin-form" onSubmit={handleSubmit}>
      <div className="admin-form-grid">
        <label className="field">
          <span>Title</span>
          <input value={title} onChange={(event) => setTitle(event.target.value)} />
        </label>
        <label className="field">
          <span>Slug</span>
          <input value={slug} onChange={(event) => setSlug(event.target.value)} placeholder="auto-generated if empty" />
        </label>
      </div>

      <label className="field">
        <span>Description</span>
        <textarea rows={6} value={description} onChange={(event) => setDescription(event.target.value)} />
      </label>

      <label className="field">
        <span>Constraints</span>
        <textarea rows={4} value={constraints} onChange={(event) => setConstraints(event.target.value)} />
      </label>

      <div className="admin-form-grid">
        <label className="field">
          <span>Difficulty</span>
          <select value={difficulty} onChange={(event) => setDifficulty(event.target.value)}>
            <option value="EASY">Easy</option>
            <option value="MEDIUM">Medium</option>
            <option value="HARD">Hard</option>
          </select>
        </label>
        <label className="field">
          <span>Tags</span>
          <input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="array, dp, graph" />
        </label>
      </div>

      <label className="field">
        <span>Starter Code</span>
        <textarea rows={12} value={starterCode} onChange={(event) => setStarterCode(event.target.value)} />
      </label>

      <label className="field">
        <span>Examples JSON</span>
        <textarea rows={10} value={examplesJson} onChange={(event) => setExamplesJson(event.target.value)} />
      </label>

      <label className="field">
        <span>Test Cases JSON</span>
        <textarea rows={12} value={testCasesJson} onChange={(event) => setTestCasesJson(event.target.value)} />
      </label>

      {feedback ? <p className="form-feedback">{feedback}</p> : null}

      <button className="button" disabled={isSaving} type="submit">
        {isSaving ? "Uploading..." : "Upload Problem"}
      </button>
    </form>
  );
}

