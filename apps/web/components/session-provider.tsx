"use client";

import { SessionProvider } from "next-auth/react";
import { Session } from "next-auth";
import { PropsWithChildren } from "react";

type Props = PropsWithChildren<{
  session: Session | null;
}>;

export function AuthSessionProvider({ children, session }: Props) {
  return <SessionProvider session={session}>{children}</SessionProvider>;
}

