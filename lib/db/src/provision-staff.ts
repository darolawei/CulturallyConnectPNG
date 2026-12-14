import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { z } from "zod/v4";
import { db, pool } from "./index";
import { authSessions, usersTable } from "./schema";
import { hashPassword } from "./passwords";

try {
  const credentials = z.object({
    role: z.enum(["reviewer", "admin"]),
    email: z.string().trim().toLowerCase().email().max(254),
    name: z.string().trim().min(1).max(100),
    password: z.string().min(15).max(128),
  }).safeParse({
    role: process.env.STAFF_ROLE,
    email: process.env.STAFF_EMAIL,
    name: process.env.STAFF_NAME,
    password: process.env.STAFF_PASSWORD,
  });
  if (!credentials.success) {
    throw new Error("Set STAFF_ROLE (admin or reviewer), STAFF_EMAIL, STAFF_NAME and STAFF_PASSWORD (15 to 128 characters).");
  }

  const { role, email, name, password } = credentials.data;
  const passwordHash = await hashPassword(password);
  await db.transaction(async (tx) => {
    const [user] = await tx.insert(usersTable)
      .values({ id: randomUUID(), email, displayName: name, role, passwordHash })
      .onConflictDoUpdate({
        target: usersTable.email,
        set: { displayName: name, passwordHash, updatedAt: new Date() },
        setWhere: and(eq(usersTable.email, email), eq(usersTable.role, role)),
      })
      .returning({ id: usersTable.id });
    if (!user) throw new Error("This email belongs to an account with a different role.");
    await tx.delete(authSessions).where(eq(authSessions.userId, user.id));
  });
  console.log(`Credentials saved for the ${role} account.`);
} finally {
  await pool.end();
}
