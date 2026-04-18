import { pgTable, text, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const diseasesTable = pgTable("diseases", {
  id: varchar("id", { length: 32 }).primaryKey(),
  name: text("name").notNull().unique(),
  category: varchar("category", { length: 64 }),
  description: text("description"),
});

export const insertDiseaseSchema = createInsertSchema(diseasesTable);
export type InsertDisease = z.infer<typeof insertDiseaseSchema>;
export type Disease = typeof diseasesTable.$inferSelect;
