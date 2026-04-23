import type { ApiUser } from "../lib/auth";

declare global {
  namespace Express {
    interface Request {
      user?: ApiUser | null;
    }
  }
}

export {};

