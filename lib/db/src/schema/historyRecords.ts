import { jsonb, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export interface PredictionResult {
  disease: string;
  confidence: number;
  description: string;
  urgencyLevel: "monitor" | "advice" | "urgent";
  recommendations: string[];
}

export const historyRecordsTable = pgTable("history_records", {
  id: varchar("id", { length: 32 }).primaryKey(),
  userId: varchar("user_id", { length: 32 }).notNull(),
  symptoms: jsonb("symptoms").$type<string[]>().notNull(),
  results: jsonb("results").$type<PredictionResult[]>().notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertHistoryRecordSchema = createInsertSchema(historyRecordsTable).omit({
  createdAt: true,
});
export type InsertHistoryRecord = z.infer<typeof insertHistoryRecordSchema>;
export type HistoryRecord = typeof historyRecordsTable.$inferSelect;
