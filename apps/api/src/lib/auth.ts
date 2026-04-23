import jwt from "jsonwebtoken";
import { env } from "../config";

export type ApiRole = "USER" | "ADMIN";

export type ApiUser = {
  userId: string;
  email: string;
  name?: string;
  picture?: string;
  role: ApiRole;
};

export function verifyApiToken(token: string): ApiUser {
  const payload = jwt.verify(token, env.API_JWT_SECRET);

  if (typeof payload !== "object" || payload === null) {
    throw new Error("Invalid auth token");
  }

  const userId = typeof payload.sub === "string" ? payload.sub : "";
  const email = typeof payload.email === "string" ? payload.email : "";
  const role = payload.role === "ADMIN" ? "ADMIN" : "USER";

  if (!userId || !email) {
    throw new Error("Missing token identity");
  }

  return {
    userId,
    email,
    role,
    name: typeof payload.name === "string" ? payload.name : undefined,
    picture: typeof payload.picture === "string" ? payload.picture : undefined
  };
}

