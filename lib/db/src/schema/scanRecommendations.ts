import { jsonb, pgTable, varchar, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export interface ScanItem {
  name: string;
  reason: string;
  urgency: "routine" | "soon" | "urgent";
}

export const scanRecommendationsTable = pgTable("scan_recommendations", {
  id: varchar("id", { length: 32 }).primaryKey(),
  historyRecordId: varchar("history_record_id", { length: 32 }).notNull(),
  items: jsonb("items").$type<ScanItem[]>().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertScanRecommendationSchema = createInsertSchema(scanRecommendationsTable).omit({
  createdAt: true,
});
export type InsertScanRecommendation = z.infer<typeof insertScanRecommendationSchema>;
export type ScanRecommendation = typeof scanRecommendationsTable.$inferSelect;
