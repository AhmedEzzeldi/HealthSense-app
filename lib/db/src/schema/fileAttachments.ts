import { integer, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const fileAttachmentsTable = pgTable("file_attachments", {
  id: varchar("id", { length: 32 }).primaryKey(),
  userId: varchar("user_id", { length: 32 }).notNull(),
  sessionId: varchar("session_id", { length: 32 }),
  kind: varchar("kind", { length: 16 }).notNull(),
  filename: text("filename").notNull(),
  mimeType: varchar("mime_type", { length: 64 }).notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  dataUrl: text("data_url").notNull(),
  transcription: text("transcription"),
  analysis: text("analysis"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertFileAttachmentSchema = createInsertSchema(fileAttachmentsTable).omit({
  createdAt: true,
});
export type InsertFileAttachment = z.infer<typeof insertFileAttachmentSchema>;
export type FileAttachment = typeof fileAttachmentsTable.$inferSelect;
