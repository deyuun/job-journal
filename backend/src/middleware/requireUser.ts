import type { NextFunction, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../auth.js";

// Lets a request through only when someone is signed in, and remembers who
export async function requireUser(req: Request, res: Response, next: NextFunction) {
  const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });

  if (!session) {
    return res.status(401).json({ 
      error: "Sign in first" 
    });
  }

  res.locals.userId = session.user.id;
  next();
}

// The id of the signed-in person. Only use it on routes behind requireUser
export function currentUserId(res: Response): string {
  const userId = res.locals.userId;

  if (typeof userId !== "string") {
    throw new Error("currentUserId was used on a route that isn't behind requireUser");
  }

  return userId;
}