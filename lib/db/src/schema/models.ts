import { integer, numeric, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const modelsTable = pgTable("ml_models", {
  id: varchar("id", { length: 32 }).primaryKey(),
  version: text("version").notNull(),
  accuracy: numeric("accuracy", { precision: 5, scale: 2 }).notNull(),
  datasetSize: integer("dataset_size").notNull(),
  status: varchar("status", { length: 16 }).notNull().default("inactive"),
  releasedAt: timestamp("released_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertModelSchema = createInsertSchema(modelsTable);
export type InsertModel = z.infer<typeof insertModelSchema>;
export type Model = typeof modelsTable.$inferSelect;
