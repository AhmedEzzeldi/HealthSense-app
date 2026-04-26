import { boolean, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const contentFlagsTable = pgTable("content_flags", {
  id: varchar("id", { length: 32 }).primaryKey(),
  userId: varchar("user_id", { length: 32 }).notNull(),
  userName: text("user_name").notNull(),
  sessionId: varchar("session_id", { length: 32 }),
  reason: varchar("reason", { length: 32 }).notNull(),
  content: text("content").notNull(),
  resolved: boolean("resolved").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
});

export const insertContentFlagSchema = createInsertSchema(contentFlagsTable).omit({
  createdAt: true,
  resolvedAt: true,
});
export type InsertContentFlag = z.infer<typeof insertContentFlagSchema>;
export type ContentFlag = typeof contentFlagsTable.$inferSelect;
