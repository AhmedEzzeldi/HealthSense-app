import {
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const diagnosisFeedbackTable = pgTable("diagnosis_feedback", {
  id: varchar("id", { length: 32 }).primaryKey(),
  historyRecordId: varchar("history_record_id", { length: 32 }).notNull(),
  patientId: varchar("patient_id", { length: 32 }).notNull(),
  doctorId: varchar("doctor_id", { length: 32 }).notNull(),
  doctorUserId: varchar("doctor_user_id", { length: 32 }).notNull(),
  // The doctor's verdict on the AI prediction.
  assessment: varchar("assessment", { length: 16 })
    .$type<"correct" | "incorrect" | "partially">()
    .notNull(),
  // Snapshot of the AI's top predicted disease at review time (for admin display).
  predictedDisease: text("predicted_disease"),
  // What the doctor believes the correct diagnosis is (when not "correct").
  correctedDiagnosis: text("corrected_diagnosis"),
  note: text("note"),
  // Admin triage of the feedback.
  adminStatus: varchar("admin_status", { length: 16 })
    .$type<"new" | "reviewed" | "actioned">()
    .notNull()
    .default("new"),
  adminNote: text("admin_note"),
  reviewedByName: varchar("reviewed_by_name", { length: 64 }),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
}, (t) => [
  // One feedback row per (record, doctor) so upserts are atomic.
  uniqueIndex("diagnosis_feedback_record_doctor_uq").on(
    t.historyRecordId,
    t.doctorId,
  ),
]);

export const insertDiagnosisFeedbackSchema = createInsertSchema(
  diagnosisFeedbackTable,
).omit({ createdAt: true, updatedAt: true });
export type InsertDiagnosisFeedback = z.infer<
  typeof insertDiagnosisFeedbackSchema
>;
export type DiagnosisFeedback = typeof diagnosisFeedbackTable.$inferSelect;
