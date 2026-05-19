import {
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

/**
 * Current active subscription for each user. One row per user. Free is the
 * default — users only get a row inserted once they upgrade (or once the
 * server lazily materialises a free row on first access).
 *
 * Limits and counters live here so enforcement is a single fast read on
 * every diagnosis / attachment request — no joins required.
 */
export const userSubscriptionsTable = pgTable("user_subscriptions", {
  userId: varchar("user_id", { length: 32 }).primaryKey(),
  plan: varchar("plan", { length: 16 }).notNull().default("free"),
  status: varchar("status", { length: 16 }).notNull().default("active"),
  // Start/end of the current 30-day billing period. We reset the usage
  // counters when `now > periodEndsAt`.
  periodStartsAt: timestamp("period_starts_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  periodEndsAt: timestamp("period_ends_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  diagnosesUsed: integer("diagnoses_used").notNull().default(0),
  attachmentsUsed: integer("attachments_used").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertUserSubscriptionSchema = createInsertSchema(
  userSubscriptionsTable,
).omit({ updatedAt: true });
export type InsertUserSubscription = z.infer<typeof insertUserSubscriptionSchema>;
export type UserSubscription = typeof userSubscriptionsTable.$inferSelect;

/**
 * Submitted payments awaiting (or having received) admin review. We keep
 * the screenshot inline as a data URL — same pattern the rest of the app
 * uses for file_attachments, no separate object store.
 */
export const subscriptionPaymentsTable = pgTable("subscription_payments", {
  id: varchar("id", { length: 32 }).primaryKey(),
  userId: varchar("user_id", { length: 32 }).notNull(),
  userName: text("user_name").notNull(),
  userEmail: text("user_email").notNull(),
  plan: varchar("plan", { length: 16 }).notNull(),
  amountEgp: integer("amount_egp").notNull(),
  method: varchar("method", { length: 24 }).notNull(),
  // Card-flow fields (visa, google_play)
  cardHolderName: text("card_holder_name"),
  cardLast4: varchar("card_last4", { length: 4 }),
  // Wallet-flow fields (etisalat/vodafone/orange/we cash)
  senderName: text("sender_name"),
  senderPhone: text("sender_phone"),
  receiptDataUrl: text("receipt_data_url"),
  // Free-form notes the patient added when submitting.
  notes: text("notes"),
  status: varchar("status", { length: 16 }).notNull().default("pending"),
  reviewedBy: varchar("reviewed_by", { length: 32 }),
  reviewedByName: text("reviewed_by_name"),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  reviewNote: text("review_note"),
  meta: jsonb("meta").$type<Record<string, unknown>>(),
  submittedAt: timestamp("submitted_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertSubscriptionPaymentSchema = createInsertSchema(
  subscriptionPaymentsTable,
).omit({ submittedAt: true });
export type InsertSubscriptionPayment = z.infer<
  typeof insertSubscriptionPaymentSchema
>;
export type SubscriptionPayment =
  typeof subscriptionPaymentsTable.$inferSelect;
