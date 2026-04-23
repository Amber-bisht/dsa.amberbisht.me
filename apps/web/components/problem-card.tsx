import Link from "next/link";
import { ProblemSummary } from "@/types/api";

const difficultyLabel = {
  EASY: "Easy",
  MEDIUM: "Medium",
  HARD: "Hard"
} as const;

export function ProblemCard({ problem }: { problem: ProblemSummary }) {
  return (
    <article className="problem-card">
      <div className="problem-card-top">
        <span className={`difficulty difficulty-${problem.difficulty.toLowerCase()}`}>
          {difficultyLabel[problem.difficulty]}
        </span>
        <span className="resource-pill">{problem.timeLimitMs} ms</span>
      </div>
      <h3>{problem.title}</h3>
      <div className="tag-row">
        {problem.tags.map((tag) => (
          <span className="tag-chip" key={tag}>
            {tag}
          </span>
        ))}
      </div>
      <Link className="button problem-card-link" href={`/${problem.slug}`}>
        Solve problem
      </Link>
    </article>
  );
}

