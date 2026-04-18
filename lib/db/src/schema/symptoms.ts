import { pgTable, text, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const symptomsTable = pgTable("symptoms", {
  id: varchar("id", { length: 32 }).primaryKey(),
  name: text("name").notNull().unique(),
  category: varchar("category", { length: 64 }),
});

export const insertSymptomSchema = createInsertSchema(symptomsTable);
export type InsertSymptom = z.infer<typeof insertSymptomSchema>;
export type Symptom = typeof symptomsTable.$inferSelect;
