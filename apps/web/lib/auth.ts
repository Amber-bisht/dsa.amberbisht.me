import { SignJWT } from "jose";
import { getServerSession, type NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";

const apiJwtSecret = process.env.API_JWT_SECRET ?? "";
const authSecret = process.env.NEXTAUTH_SECRET ?? process.env.AUTH_SECRET ?? "";
const adminEmails = new Set(
  (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
);

function resolveRole(email?: string | null): "USER" | "ADMIN" {
  if (!email) {
    return "USER";
  }

  return adminEmails.has(email.toLowerCase()) ? "ADMIN" : "USER";
}

async function createApiToken(input: {
  sub: string;
  email: string;
  name?: string | null;
  picture?: string | null;
  role: "USER" | "ADMIN";
}) {
  if (!apiJwtSecret) {
    return undefined;
  }

  return new SignJWT({
    email: input.email,
    name: input.name ?? undefined,
    picture: input.picture ?? undefined,
    role: input.role
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(input.sub)
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(new TextEncoder().encode(apiJwtSecret));
}

export const authOptions: NextAuthOptions = {
  secret: authSecret,
  session: {
    strategy: "jwt"
  },
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? ""
    })
  ],
  callbacks: {
    async jwt({ token }) {
      token.role = resolveRole(typeof token.email === "string" ? token.email : null);

      if (typeof token.sub === "string" && typeof token.email === "string") {
        token.apiToken = await createApiToken({
          sub: token.sub,
          email: token.email,
          name: typeof token.name === "string" ? token.name : undefined,
          picture: typeof token.picture === "string" ? token.picture : undefined,
          role: token.role
        });
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = typeof token.sub === "string" ? token.sub : "";
        session.user.role = token.role === "ADMIN" ? "ADMIN" : "USER";
      }

      session.apiToken = typeof token.apiToken === "string" ? token.apiToken : undefined;
      return session;
    }
  }
};

export function getServerAuthSession() {
  return getServerSession(authOptions);
}

