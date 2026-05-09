import { integer, jsonb, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import type { WeeklySchedule } from "./hospitals";

export const clinicsTable = pgTable("clinics", {
  id: varchar("id", { length: 32 }).primaryKey(),
  hospitalId: varchar("hospital_id", { length: 32 }).notNull(),
  doctorId: varchar("doctor_id", { length: 32 }),
  specialty: varchar("specialty", { length: 64 }).notNull(),
  name: text("name").notNull(),
  description: text("description"),
  schedule: jsonb("schedule").$type<WeeklySchedule>().notNull(),
  appointmentDurationMinutes: integer("appointment_duration_minutes").notNull().default(30),
  fee: integer("fee").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertClinicSchema = createInsertSchema(clinicsTable).omit({ createdAt: true });
export type InsertClinic = z.infer<typeof insertClinicSchema>;
export type Clinic = typeof clinicsTable.$inferSelect;
