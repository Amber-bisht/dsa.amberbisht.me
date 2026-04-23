"use client";

import { signIn, signOut, useSession } from "next-auth/react";

export function AuthControls() {
  const { data: session, status } = useSession();

  if (status === "loading") {
    return <div className="auth-pill">Checking session...</div>;
  }

  if (!session?.user) {
    return (
      <button className="button button-secondary" onClick={() => signIn("google")}>
        Sign in with Google
      </button>
    );
  }

  return (
    <div className="auth-group">
      <div className="auth-pill">
        <span>{session.user.name ?? session.user.email}</span>
        <strong>{session.user.role}</strong>
      </div>
      <button className="button button-secondary" onClick={() => signOut()}>
        Sign out
      </button>
    </div>
  );
}

