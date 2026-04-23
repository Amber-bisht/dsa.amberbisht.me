import { redirect } from "next/navigation";
import { AdminProblemForm } from "@/components/admin-problem-form";
import { getServerAuthSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function NewProblemPage() {
  const session = await getServerAuthSession();

  if (!session?.user) {
    redirect("/api/auth/signin?callbackUrl=/admin/problems/new");
  }

  if (session.user.role !== "ADMIN") {
    return (
      <section className="hero-panel">
        <div className="eyebrow">Admin Only</div>
        <h1>Problem uploads are limited to admin accounts.</h1>
        <p>Add your email to `ADMIN_EMAILS` if this account should have upload access.</p>
      </section>
    );
  }

  return (
    <div className="page-stack">
      <section className="hero-panel">
        <div className="eyebrow">Admin</div>
        <h1>Upload a new coding problem.</h1>
        <p>Create the statement, visible examples, hidden tests, and starter code from one place.</p>
      </section>
      <AdminProblemForm />
    </div>
  );
}

