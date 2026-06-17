import { jsonb, pgTable, text, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const diseasesTable = pgTable("diseases", {
  id: varchar("id", { length: 32 }).primaryKey(),
  name: text("name").notNull().unique(),
  category: varchar("category", { length: 64 }),
  description: text("description"),
  icdCategoryCode: varchar("icd_category_code", { length: 16 }),
  icdSpecificCode: varchar("icd_specific_code", { length: 16 }),
  doctor: varchar("doctor", { length: 64 }),
  bodyPart: varchar("body_part", { length: 128 }),
  recommendedTests: jsonb("recommended_tests").$type<string[]>(),
});

export const insertDiseaseSchema = createInsertSchema(diseasesTable);
export type InsertDisease = z.infer<typeof insertDiseaseSchema>;
export type Disease = typeof diseasesTable.$inferSelect;
