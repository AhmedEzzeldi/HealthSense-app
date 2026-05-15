import { boolean, integer, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const contentFlagsTable = pgTable("content_flags", {
  id: varchar("id", { length: 32 }).primaryKey(),
  // The user the flag is ABOUT (offender, or reportee). Nullable because
  // some reports target a hospital/clinic that has no user account.
  userId: varchar("user_id", { length: 32 }),
  userName: text("user_name").notNull(),
  // Who created the flag. For safety auto-flags this equals userId. For
  // patient/doctor reports this is the reporter.
  reporterId: varchar("reporter_id", { length: 32 }),
  reporterName: text("reporter_name"),
  reporterRole: varchar("reporter_role", { length: 16 }),
  sessionId: varchar("session_id", { length: 32 }),
  // Backwards-compatible reason for safety flags ('suicide','nsfw',...).
  reason: varchar("reason", { length: 32 }).notNull(),
  // Higher-level kind: 'safety' (legacy auto), 'nsfw_threshold' (>=50 NSFW
  // hits aggregated), 'patient_report', 'doctor_report'.
  kind: varchar("kind", { length: 24 }).notNull().default("safety"),
  // For reports: what was reported.
  targetType: varchar("target_type", { length: 16 }),
  targetId: varchar("target_id", { length: 64 }),
  targetName: text("target_name"),
  content: text("content").notNull(),
  status: varchar("status", { length: 16 }).notNull().default("open"),
  adminNote: text("admin_note"),
  violationCount: integer("violation_count").notNull().default(0),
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

export const flagRepliesTable = pgTable("flag_replies", {
  id: varchar("id", { length: 32 }).primaryKey(),
  flagId: varchar("flag_id", { length: 32 }).notNull(),
  authorRole: varchar("author_role", { length: 16 }).notNull(), // 'admin' | 'user'
  authorId: varchar("author_id", { length: 32 }),
  authorName: text("author_name").notNull(),
  message: text("message").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type FlagReply = typeof flagRepliesTable.$inferSelect;

export const nsfwViolationsTable = pgTable("nsfw_violations", {
  id: varchar("id", { length: 32 }).primaryKey(),
  userId: varchar("user_id", { length: 32 }).notNull(),
  // 'message' | 'attachment_file' | 'attachment_voice'
  source: varchar("source", { length: 24 }).notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type NsfwViolation = typeof nsfwViolationsTable.$inferSelect;
