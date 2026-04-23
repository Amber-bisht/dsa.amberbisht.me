import type { NextFunction, Request, Response } from "express";
import { verifyApiToken } from "../lib/auth";

export function optionalAuth(request: Request, _response: Response, next: NextFunction) {
  const authorization = request.headers.authorization;

  if (!authorization?.startsWith("Bearer ")) {
    request.user = null;
    return next();
  }

  try {
    request.user = verifyApiToken(authorization.slice("Bearer ".length));
    next();
  } catch {
    request.user = null;
    next();
  }
}

export function requireAdmin(request: Request, response: Response, next: NextFunction) {
  if (!request.user) {
    return response.status(401).json({ error: "Authentication required" });
  }

  if (request.user.role !== "ADMIN") {
    return response.status(403).json({ error: "Admin role required" });
  }

  next();
}

