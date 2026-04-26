import { integer, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const hospitalReviewsTable = pgTable("hospital_reviews", {
  id: varchar("id", { length: 32 }).primaryKey(),
  hospitalId: varchar("hospital_id", { length: 32 }).notNull(),
  userId: varchar("user_id", { length: 32 }).notNull(),
  userName: text("user_name").notNull(),
  rating: integer("rating").notNull(),
  comment: text("comment"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertHospitalReviewSchema = createInsertSchema(hospitalReviewsTable).omit({
  createdAt: true,
});
export type InsertHospitalReview = z.infer<typeof insertHospitalReviewSchema>;
export type HospitalReview = typeof hospitalReviewsTable.$inferSelect;
