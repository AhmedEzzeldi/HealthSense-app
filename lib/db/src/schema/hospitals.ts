import {
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export interface DaySchedule {
  open: string;
  close: string;
  closed?: boolean;
}

export type WeeklySchedule = {
  mon: DaySchedule;
  tue: DaySchedule;
  wed: DaySchedule;
  thu: DaySchedule;
  fri: DaySchedule;
  sat: DaySchedule;
  sun: DaySchedule;
};

export const hospitalsTable = pgTable("hospitals", {
  id: varchar("id", { length: 32 }).primaryKey(),
  name: text("name").notNull(),
  address: text("address").notNull(),
  city: varchar("city", { length: 32 }).notNull(),
  governorate: varchar("governorate", { length: 64 }).notNull(),
  lat: doublePrecision("lat").notNull(),
  lng: doublePrecision("lng").notNull(),
  phone: text("phone").notNull(),
  website: text("website"),
  specialties: jsonb("specialties").$type<string[]>().notNull(),
  schedule: jsonb("schedule").$type<WeeklySchedule>().notNull(),
  reservationFee: integer("reservation_fee").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertHospitalSchema = createInsertSchema(hospitalsTable).omit({
  createdAt: true,
});
export type InsertHospital = z.infer<typeof insertHospitalSchema>;
export type Hospital = typeof hospitalsTable.$inferSelect;
