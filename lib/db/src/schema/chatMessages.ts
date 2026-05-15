import { jsonb, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export interface ChatMessageAttachment {
  kind: "image" | "pdf" | "file";
  name: string;
  mimeType: string;
  sizeKb: number;
  pages?: number;
  // Inline base64 data URL — only persisted for small images so the viewer can
  // render a thumbnail. Larger files / PDFs omit this and rely on the
  // extracted text in the message body.
  dataUrl?: string | null;
  // Server-side AI analysis of the attachment (e.g. vision description for
  // images, extracted text for PDFs). Used as context for the assistant LLM
  // call but NEVER shown to the patient.
  analysis?: string | null;
}

export interface ChatMessageMeta {
  symptoms?: string[];
  duration?: string | null;
  severity?: "mild" | "moderate" | "severe" | null;
  safety?: "suicide" | "nsfw" | null;
  analysisRecordId?: string | null;
  attachment?: ChatMessageAttachment | null;
}

export const chatMessagesTable = pgTable("chat_messages", {
  id: varchar("id", { length: 32 }).primaryKey(),
  sessionId: varchar("session_id", { length: 32 }).notNull(),
  role: varchar("role", { length: 16 }).notNull(),
  content: text("content").notNull(),
  meta: jsonb("meta").$type<ChatMessageMeta>(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertChatMessageSchema = createInsertSchema(chatMessagesTable).omit({
  createdAt: true,
});
export type InsertChatMessage = z.infer<typeof insertChatMessageSchema>;
export type ChatMessage = typeof chatMessagesTable.$inferSelect;
