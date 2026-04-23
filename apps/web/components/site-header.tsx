import Link from "next/link";
import { getServerAuthSession } from "@/lib/auth";
import { AuthControls } from "./auth-controls";

export async function SiteHeader() {
  const session = await getServerAuthSession();

  return (
    <header className="site-header">
      <div>
        <Link className="brand-mark" href="/">
          dsa.amberbisht.me
        </Link>
      </div>
      <nav className="header-actions">
        <Link className="nav-link" href="/">
          Problems
        </Link>
        {session?.user.role === "ADMIN" ? (
          <Link className="nav-link" href="/admin/problems/new">
            Upload Problem
          </Link>
        ) : null}
        <AuthControls />
      </nav>
    </header>
  );
}

