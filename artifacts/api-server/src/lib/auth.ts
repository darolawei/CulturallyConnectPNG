import { createHash, randomBytes } from "node:crypto";
import type { CookieOptions, Request, RequestHandler, Response } from "express";
import { and, eq, gt, lte, or } from "drizzle-orm";
import { db } from "@workspace/db";
import { authSessions, usersTable } from "@workspace/db/schema";

const secure = process.env.NODE_ENV === "production";
const cookieName = secure ? "__Host-ccpng-session" : "ccpng-session";
const cookieOptions: CookieOptions = { httpOnly: true, secure, sameSite: "strict", path: "/" };
const sessionTtl = 7 * 24 * 60 * 60 * 1000;

export const publicUserFields = {
  id: usersTable.id,
  name: usersTable.displayName,
  email: usersTable.email,
  role: usersTable.role,
};

export type UserRole = typeof usersTable.$inferSelect.role;
type User = { id: string; name: string; email: string; role: UserRole };
const guest: User = { id: "guest", name: "Guest Visitor", email: "", role: "visitor" };

declare global {
  namespace Express {
    interface Request {
      archiveSession?: { tokenHash: string; user: User | null };
    }
  }
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export const loadSession: RequestHandler = async (req, _res, next) => {
  const token = req.cookies[cookieName];
  if (typeof token === "string" && /^[A-Za-z0-9_-]{43}$/.test(token)) {
    const tokenHash = hashToken(token);
    const [session] = await db.select({ user: publicUserFields })
      .from(authSessions)
      .leftJoin(usersTable, eq(authSessions.userId, usersTable.id))
      .where(and(eq(authSessions.tokenHash, tokenHash), gt(authSessions.expiresAt, new Date())));
    if (session) req.archiveSession = { tokenHash, user: session.user };
  }
  next();
};

export function sessionUser(req: Request): User | null {
  return req.archiveSession ? req.archiveSession.user ?? guest : null;
}

export async function startSession(req: Request, res: Response, user: User | null) {
  const token = randomBytes(32).toString("base64url");
  const now = new Date();
  const expired = lte(authSessions.expiresAt, now);
  const oldSession = req.archiveSession;
  await db.transaction(async (tx) => {
    await tx.delete(authSessions).where(oldSession ? or(expired, eq(authSessions.tokenHash, oldSession.tokenHash)) : expired);
    await tx.insert(authSessions).values({
      tokenHash: hashToken(token),
      userId: user?.id ?? null,
      expiresAt: new Date(now.getTime() + sessionTtl),
    });
  });
  res.cookie(cookieName, token, { ...cookieOptions, maxAge: sessionTtl });
  return user ?? guest;
}

export async function endSession(req: Request, res: Response): Promise<void> {
  if (req.archiveSession) {
    await db.delete(authSessions).where(eq(authSessions.tokenHash, req.archiveSession.tokenHash));
  }
  res.clearCookie(cookieName, cookieOptions);
}
