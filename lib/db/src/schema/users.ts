import { boolean, integer, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const usersTable = pgTable("users", {
  id: varchar("id", { length: 32 }).primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: varchar("role", { length: 16 }).notNull().default("patient"),
  status: varchar("status", { length: 16 }).notNull().default("active"),
  phone: text("phone"),
  dateOfBirth: text("date_of_birth"),
  gender: varchar("gender", { length: 16 }),
  consentForHistory: boolean("consent_for_history").notNull().default(true),
  consentForResearch: boolean("consent_for_research").notNull().default(false),
  warningCount: integer("warning_count").notNull().default(0),
  bannedAt: timestamp("banned_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(usersTable).omit({
  createdAt: true,
});
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof usersTable.$inferSelect;
