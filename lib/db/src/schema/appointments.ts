import { integer, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const appointmentsTable = pgTable("appointments", {
  id: varchar("id", { length: 32 }).primaryKey(),
  patientId: varchar("patient_id", { length: 32 }).notNull(),
  doctorId: varchar("doctor_id", { length: 32 }).notNull(),
  clinicId: varchar("clinic_id", { length: 32 }).notNull(),
  hospitalId: varchar("hospital_id", { length: 32 }).notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  durationMinutes: integer("duration_minutes").notNull().default(30),
  status: varchar("status", { length: 16 }).notNull().default("booked"),
  notes: text("notes"),
  qrToken: varchar("qr_token", { length: 64 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertAppointmentSchema = createInsertSchema(appointmentsTable).omit({
  createdAt: true,
});
export type InsertAppointment = z.infer<typeof insertAppointmentSchema>;
export type Appointment = typeof appointmentsTable.$inferSelect;
