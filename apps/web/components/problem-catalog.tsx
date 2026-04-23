"use client";

import { useState } from "react";
import { ProblemSummary } from "@/types/api";
import Link from "next/link";

export function ProblemCatalog({ problems }: { problems: ProblemSummary[] }) {
  const [activeTag, setActiveTag] = useState<string>("all");
  const tags = Array.from(new Set(problems.flatMap((problem) => problem.tags))).sort();
  const visibleProblems =
    activeTag === "all" ? problems : problems.filter((problem) => problem.tags.includes(activeTag));

  return (
    <section className="catalog-shell">
      <div className="filter-row">
        <button
          className={`filter-chip ${activeTag === "all" ? "filter-chip-active" : ""}`}
          onClick={() => setActiveTag("all")}
        >
          All
        </button>
        {tags.map((tag) => (
          <button
            className={`filter-chip ${activeTag === tag ? "filter-chip-active" : ""}`}
            key={tag}
            onClick={() => setActiveTag(tag)}
          >
            {tag}
          </button>
        ))}
      </div>
      
      <div className="table-container">
        <table className="problem-table">
          <thead>
            <tr>
              <th>Status</th>
              <th>Title</th>
              <th>Difficulty</th>
              <th>Category</th>
            </tr>
          </thead>
          <tbody>
            {visibleProblems.map((problem) => (
              <tr key={problem.id} className="problem-row">
                <td className="status-cell">
                  <div className="status-dot"></div>
                </td>
                <td className="title-cell">
                  <Link href={`/${problem.slug}`}>{problem.title}</Link>
                </td>
                <td className="difficulty-cell">
                  <span className={`difficulty difficulty-${problem.difficulty.toLowerCase()}`}>
                    {problem.difficulty[0] + problem.difficulty.slice(1).toLowerCase()}
                  </span>
                </td>
                <td className="category-cell">
                  <div className="tag-row">
                    {problem.tags.slice(0, 2).map((tag) => (
                      <span className="tag-chip" key={tag}>{tag}</span>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
