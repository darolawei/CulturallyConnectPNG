import { index, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { usersTable } from "./provinces";

export const authSessions = pgTable("auth_sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: text("user_id").references(() => usersTable.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
}, (table) => [index("auth_sessions_expires_at_idx").on(table.expiresAt)]);
