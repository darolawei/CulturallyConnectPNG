import { randomUUID } from "node:crypto";
import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db } from "@workspace/db";
import { hashPassword, verifyPassword } from "@workspace/db/passwords";
import { usersTable } from "@workspace/db/schema";
import { RegisterAccountBody, SignInBody } from "@workspace/api-zod";
import { endSession, publicUserFields, sessionUser, startSession } from "../lib/auth";

const router: IRouter = Router();
const credentials = SignInBody.extend({ email: SignInBody.shape.email.toLowerCase() });
const signupInput = RegisterAccountBody.extend({
  email: RegisterAccountBody.shape.email.toLowerCase(),
  name: RegisterAccountBody.shape.name.trim().min(1),
});

router.get("/auth/session", (req, res) => {
  res.json({ user: sessionUser(req) });
});

router.post("/auth/guest", async (req, res) => {
  const user = req.archiveSession && !req.archiveSession.user ? sessionUser(req) : await startSession(req, res, null);
  res.json({ user });
});

router.post("/auth/login", async (req, res) => {
  const parsed = credentials.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Enter a valid email and password." });
    return;
  }
  const { email, role, password } = parsed.data;
  const [account] = await db.select({ ...publicUserFields, passwordHash: usersTable.passwordHash })
    .from(usersTable).where(eq(usersTable.email, email));
  const passwordMatches = await verifyPassword(password, account?.passwordHash);
  if (!account || !passwordMatches || role !== account.role) {
    res.status(401).json({ error: "Those details do not match the selected role." });
    return;
  }
  const { passwordHash, ...user } = account;
  res.json({ user: await startSession(req, res, user) });
});

router.post("/auth/signup", async (req, res) => {
  const parsed = signupInput.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Enter a name, valid email, and a password of 15 to 128 characters." });
    return;
  }
  const { name, email, role, password } = parsed.data;
  const [user] = await db.insert(usersTable).values({
    id: randomUUID(), email, displayName: name, role, passwordHash: await hashPassword(password),
  }).onConflictDoNothing({ target: usersTable.email }).returning(publicUserFields);
  if (!user) {
    res.status(409).json({ error: "An account with this email already exists." });
    return;
  }
  res.status(201).json({ user: await startSession(req, res, user) });
});

router.post("/auth/logout", async (req, res) => {
  await endSession(req, res);
  res.json({ user: null });
});

export default router;
