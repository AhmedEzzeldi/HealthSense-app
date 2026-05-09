import { boolean, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const userPreferencesTable = pgTable("user_preferences", {
  userId: varchar("user_id", { length: 32 }).primaryKey(),
  theme: varchar("theme", { length: 16 }).notNull().default("system"),
  fontSize: varchar("font_size", { length: 16 }).notNull().default("medium"),
  fontFamily: varchar("font_family", { length: 24 }).notNull().default("default"),
  colorBlindMode: varchar("color_blind_mode", { length: 24 }).notNull().default("none"),
  pushEnabled: boolean("push_enabled").notNull().default(true),
  pushToken: text("push_token"),
  language: varchar("language", { length: 8 }).notNull().default("en"),
  screenReaderEnabled: boolean("screen_reader_enabled").notNull().default(false),
  hasCompletedTour: boolean("has_completed_tour").notNull().default(false),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertUserPreferencesSchema = createInsertSchema(userPreferencesTable).omit({
  updatedAt: true,
});
export type InsertUserPreferences = z.infer<typeof insertUserPreferencesSchema>;
export type UserPreferences = typeof userPreferencesTable.$inferSelect;
