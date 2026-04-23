import type { Metadata } from "next";
import { getServerAuthSession } from "@/lib/auth";
import { AuthSessionProvider } from "@/components/session-provider";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import "./globals.css";

export const metadata: Metadata = {
  title: "dsa.amberbisht.me",
  description: "A full-stack coding platform with isolated Docker judging."
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerAuthSession();

  return (
    <html lang="en">
      <body>
        <AuthSessionProvider session={session}>
          <SiteHeader />
          <main className="app-shell">{children}</main>
          <SiteFooter />
        </AuthSessionProvider>
      </body>
    </html>
  );
}
