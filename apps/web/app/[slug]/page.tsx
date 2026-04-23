import { notFound } from "next/navigation";
import { ProblemWorkspace } from "@/components/problem-workspace";
import { getProblemBySlug } from "@/lib/api";

export const dynamic = "force-dynamic";

export default async function ProblemPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const problem = await getProblemBySlug(slug);

  if (!problem) {
    notFound();
  }

  return <ProblemWorkspace problem={problem} />;
}
