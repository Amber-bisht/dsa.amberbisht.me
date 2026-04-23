import { ProblemCatalog } from "@/components/problem-catalog";
import { getProblems } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const problems = await getProblems();

  return (
    <div className="page-stack">
      <section className="hero-banner">
        <h1>Practice Algorithms. Master Engineering.</h1>
        <p>
          High-performance execution engine for serious developers.
        </p>
      </section>
      <ProblemCatalog problems={problems} />
    </div>
  );
}

