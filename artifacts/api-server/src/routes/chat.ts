import { Router, type IRouter } from "express";
import { and, asc, desc, eq } from "drizzle-orm";
import {
  db,
  chatSessionsTable,
  chatMessagesTable,
  contentFlagsTable,
  auditLogsTable,
  historyRecordsTable,
  usersTable,
  type ChatMessage,
  type HistoryRecord,
} from "@workspace/db";
import { anthropic } from "@workspace/integrations-anthropic-ai";
import { randomId } from "../lib/id";
import { logger } from "../lib/logger";
import { classifySafety, safetyResponseFor } from "../lib/safety";

const router: IRouter = Router();

const SYSTEM_PROMPT = `You are HealthSense AI — a warm, empathetic medical-screening assistant for an Egyptian patient-facing app. Your goals:

1. **Tone:** Speak like a kind, attentive nurse. Use the patient's words, validate how they feel, and reassure them. Avoid clinical jargon unless they use it first. Keep replies short (2–5 sentences) unless detailing analysis.
2. **Spelling tolerance:** Patients often misspell symptoms (e.g. "fevr", "hedache", "stmach pain"). Always interpret charitably and confirm what you understood. Never say "I don't understand" — instead, ask a gentle clarifying question.
3. **Symptom collection:** Build a complete picture before diagnosing. After every patient message, list the symptoms you've understood so far, then ask **one** focused follow-up (duration, severity, triggers, related symptoms) — not a wall of questions.
4. **Diagnose only when asked OR when you have ≥3 symptoms with duration:** Provide top 1–3 likely conditions with a confidence band ("possible / likely / very likely") and an urgency level (Monitor / Seek advice / Urgent). Always end with a plain next step.
5. **Use the patient's history:** If past diagnoses are provided, refer to them naturally ("Last week you had a similar respiratory pattern…") and use them to boost confidence rather than restart from scratch.
6. **Boundaries:** You do not prescribe medication. You always recommend seeing a doctor for definitive diagnosis. For Urgent items, recommend the nearest emergency room or calling 123.
7. **Format:** Plain text only. Do not use markdown headings or tables. Use line breaks for readability.

Always answer in the patient's language (Arabic or English). Default to English. If they switch languages, switch with them.`;

interface PublicChatMessage {
  id: string;
  role: string;
  content: string;
  meta: ChatMessage["meta"];
  createdAt: string;
}

function publicMessage(m: ChatMessage): PublicChatMessage {
  return {
    id: m.id,
    role: m.role,
    content: m.content,
    meta: m.meta,
    createdAt: m.createdAt.toISOString(),
  };
}

function summarizeHistory(records: HistoryRecord[], maxRecords = 5): string {
  if (!records.length) return "No prior diagnoses on record.";
  return records
    .slice(0, maxRecords)
    .map((r, i) => {
      const top = r.results?.[0];
      const date = new Date(r.createdAt).toISOString().slice(0, 10);
      return `${i + 1}. ${date} — symptoms: ${r.symptoms.join(", ")}; top result: ${
        top?.disease ?? "unknown"
      } (${top?.confidence ?? "?"}% confidence, urgency: ${
        top?.urgencyLevel ?? "?"
      }).`;
    })
    .join("\n");
}

router.get("/sessions", async (req, res) => {
  const { userId } = req.query;
  if (!userId) return res.status(400).json({ error: "userId required" });
  const sessions = await db
    .select()
    .from(chatSessionsTable)
    .where(eq(chatSessionsTable.userId, String(userId)))
    .orderBy(desc(chatSessionsTable.updatedAt));
  res.json({ sessions });
});

router.post("/sessions", async (req, res) => {
  const { userId, title } = req.body || {};
  if (!userId) return res.status(400).json({ error: "userId required" });
  const id = randomId("cs");
  const inserted = await db
    .insert(chatSessionsTable)
    .values({
      id,
      userId: String(userId),
      title: title ? String(title) : "New chat",
    })
    .returning();
  res.status(201).json({ session: inserted[0] });
});

router.patch("/sessions/:id", async (req, res) => {
  const { id } = req.params;
  const { title } = req.body || {};
  const updated = await db
    .update(chatSessionsTable)
    .set({
      ...(typeof title === "string" ? { title } : {}),
      updatedAt: new Date(),
    })
    .where(eq(chatSessionsTable.id, id))
    .returning();
  if (!updated.length) return res.status(404).json({ error: "Not found" });
  res.json({ session: updated[0] });
});

router.delete("/sessions/:id", async (req, res) => {
  const { id } = req.params;
  await db.delete(chatMessagesTable).where(eq(chatMessagesTable.sessionId, id));
  const deleted = await db
    .delete(chatSessionsTable)
    .where(eq(chatSessionsTable.id, id))
    .returning();
  if (!deleted.length) return res.status(404).json({ error: "Not found" });
  res.json({ success: true });
});

router.get("/sessions/:id/messages", async (req, res) => {
  const { id } = req.params;
  const messages = await db
    .select()
    .from(chatMessagesTable)
    .where(eq(chatMessagesTable.sessionId, id))
    .orderBy(asc(chatMessagesTable.createdAt));
  res.json({ messages: messages.map(publicMessage) });
});

router.post("/sessions/:id/messages", async (req, res) => {
  const { id: sessionId } = req.params;
  const { userId, userName, content, meta: clientMeta } = req.body || {};
  if (!userId || !content || typeof content !== "string") {
    return res.status(400).json({ error: "userId and content required" });
  }
  // Only accept the `attachment` slice of meta from clients, with strict
  // shape/size validation so a hostile client cannot persist arbitrary
  // structured data (or huge dataUrls) into chat_messages.meta.
  const ALLOWED_ATTACHMENT_MIMES = new Set([
    "image/png",
    "image/jpeg",
    "image/webp",
    "image/gif",
    "application/pdf",
    "text/plain",
  ]);
  const MAX_ATTACHMENT_DATAURL = 2_500_000; // ~2.5MB base64 cap on inlined data
  const MAX_NAME_LEN = 200;

  function sanitizeAttachment(a: unknown):
    | {
        kind: "image" | "pdf" | "file";
        name: string;
        mimeType: string;
        sizeKb: number;
        pages?: number;
        dataUrl?: string;
      }
    | null {
    if (!a || typeof a !== "object") return null;
    const o = a as Record<string, unknown>;
    const kind =
      o.kind === "image" || o.kind === "pdf" || o.kind === "file"
        ? (o.kind as "image" | "pdf" | "file")
        : null;
    if (!kind) return null;
    const name = typeof o.name === "string" ? o.name.slice(0, MAX_NAME_LEN) : null;
    const mimeType = typeof o.mimeType === "string" ? o.mimeType.slice(0, 100) : null;
    if (!name || !mimeType) return null;
    if (!ALLOWED_ATTACHMENT_MIMES.has(mimeType)) return null;
    const sizeKb =
      typeof o.sizeKb === "number" && Number.isFinite(o.sizeKb) && o.sizeKb >= 0
        ? Math.min(Math.round(o.sizeKb), 1024 * 50) // hard cap 50MB-equivalent
        : 0;
    const out: {
      kind: "image" | "pdf" | "file";
      name: string;
      mimeType: string;
      sizeKb: number;
      pages?: number;
      dataUrl?: string;
    } = { kind, name, mimeType, sizeKb };
    if (
      kind === "pdf" &&
      typeof o.pages === "number" &&
      Number.isFinite(o.pages) &&
      o.pages >= 0 &&
      o.pages < 10_000
    ) {
      out.pages = Math.round(o.pages);
    }
    if (typeof o.dataUrl === "string") {
      // Only persist data: URIs (no http/file/javascript) and only for images
      // within the inline cap.
      if (
        kind === "image" &&
        o.dataUrl.startsWith("data:image/") &&
        o.dataUrl.length <= MAX_ATTACHMENT_DATAURL
      ) {
        out.dataUrl = o.dataUrl;
      }
    }
    return out;
  }

  const safeAttachment =
    clientMeta && typeof clientMeta === "object"
      ? sanitizeAttachment((clientMeta as Record<string, unknown>).attachment)
      : null;
  const userMeta = safeAttachment ? { attachment: safeAttachment } : null;

  const sessionRows = await db
    .select()
    .from(chatSessionsTable)
    .where(eq(chatSessionsTable.id, sessionId))
    .limit(1);
  if (!sessionRows.length) return res.status(404).json({ error: "Session not found" });
  const session = sessionRows[0]!;
  if (session.userId !== String(userId)) {
    return res.status(403).json({ error: "Forbidden" });
  }

  const trimmed = content.trim();
  if (!trimmed) return res.status(400).json({ error: "Empty message" });

  // Persist the user message first
  const userMsgId = randomId("cm");
  await db.insert(chatMessagesTable).values({
    id: userMsgId,
    sessionId,
    role: "user",
    content: trimmed,
    meta: userMeta,
  });

  // Safety classification — flags ALL inappropriate categories for admin review
  const verdict = classifySafety(trimmed);

  if (verdict) {
    const { reply, auditAction } = safetyResponseFor(verdict);
    const flagId = randomId("flag");
    await db.insert(contentFlagsTable).values({
      id: flagId,
      userId: String(userId),
      userName: String(userName || "Patient"),
      sessionId,
      reason: verdict,
      content: trimmed,
      resolved: false,
    });
    await db.insert(auditLogsTable).values({
      id: randomId("aud"),
      userId: String(userId),
      userName: String(userName || "Patient"),
      action: auditAction,
      target: sessionId,
      meta: { excerpt: trimmed.slice(0, 120) },
    });
    const assistantMsgId = randomId("cm");
    await db.insert(chatMessagesTable).values({
      id: assistantMsgId,
      sessionId,
      role: "assistant",
      content: reply,
      meta: { safety: verdict } as Record<string, unknown>,
    });
    await db
      .update(chatSessionsTable)
      .set({ updatedAt: new Date() })
      .where(eq(chatSessionsTable.id, sessionId));
    const userMsg = (await db
      .select()
      .from(chatMessagesTable)
      .where(eq(chatMessagesTable.id, userMsgId))
      .limit(1))[0]!;
    const assistantMsg = (await db
      .select()
      .from(chatMessagesTable)
      .where(eq(chatMessagesTable.id, assistantMsgId))
      .limit(1))[0]!;
    return res.json({
      userMessage: publicMessage(userMsg),
      assistantMessage: publicMessage(assistantMsg),
      safety: verdict,
    });
  }

  // Build LLM context
  const allMessages = await db
    .select()
    .from(chatMessagesTable)
    .where(eq(chatMessagesTable.sessionId, sessionId))
    .orderBy(asc(chatMessagesTable.createdAt));

  // Only include the most recent 30 turns to bound context
  const recentMessages = allMessages.slice(-30);

  const userRows = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, String(userId)))
    .limit(1);
  const patientName = userRows[0]?.name ?? "Patient";

  const history = await db
    .select()
    .from(historyRecordsTable)
    .where(eq(historyRecordsTable.userId, String(userId)))
    .orderBy(desc(historyRecordsTable.createdAt))
    .limit(5);

  const contextPreamble = `Patient name: ${patientName}.\nPrior diagnoses (most recent first):\n${summarizeHistory(history)}\n\nRespond to the patient's latest message, taking the prior diagnoses into account when relevant.`;

  let assistantContent = "";
  try {
    const llmMessages = recentMessages.map((m) => ({
      role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
      content: m.content,
    }));

    const result = await anthropic.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 1024,
      system: `${SYSTEM_PROMPT}\n\n---\n${contextPreamble}`,
      messages: llmMessages,
    });
    const block = result.content[0];
    assistantContent =
      block && block.type === "text"
        ? block.text.trim()
        : "I'm here to help. Could you tell me more about what you're feeling?";
  } catch (err) {
    logger.error({ err }, "[chat] LLM call failed");
    assistantContent =
      "I'm having a brief issue connecting to my analysis brain. Could you try again in a moment?";
  }

  const assistantMsgId = randomId("cm");
  await db.insert(chatMessagesTable).values({
    id: assistantMsgId,
    sessionId,
    role: "assistant",
    content: assistantContent,
    meta: null,
  });

  // Update session title if it's still default and this is the first user message
  const userMessageCount = allMessages.filter((m) => m.role === "user").length;
  if (session.title === "New chat" && userMessageCount === 1) {
    const synthTitle =
      trimmed.length > 40 ? trimmed.slice(0, 40).trim() + "…" : trimmed;
    await db
      .update(chatSessionsTable)
      .set({ title: synthTitle, updatedAt: new Date() })
      .where(eq(chatSessionsTable.id, sessionId));
  } else {
    await db
      .update(chatSessionsTable)
      .set({ updatedAt: new Date() })
      .where(eq(chatSessionsTable.id, sessionId));
  }

  const userMsg = (await db
    .select()
    .from(chatMessagesTable)
    .where(eq(chatMessagesTable.id, userMsgId))
    .limit(1))[0]!;
  const assistantMsg = (await db
    .select()
    .from(chatMessagesTable)
    .where(eq(chatMessagesTable.id, assistantMsgId))
    .limit(1))[0]!;

  res.json({
    userMessage: publicMessage(userMsg),
    assistantMessage: publicMessage(assistantMsg),
    safety: null,
  });
});

router.get("/flags", async (_req, res) => {
  const flags = await db
    .select()
    .from(contentFlagsTable)
    .orderBy(desc(contentFlagsTable.createdAt))
    .limit(100);
  res.json({ flags });
});

router.patch("/flags/:id", async (req, res) => {
  const { id } = req.params;
  const { resolved } = req.body || {};
  const updated = await db
    .update(contentFlagsTable)
    .set({
      resolved: !!resolved,
      resolvedAt: resolved ? new Date() : null,
    })
    .where(eq(contentFlagsTable.id, id))
    .returning();
  if (!updated.length) return res.status(404).json({ error: "Not found" });
  res.json({ flag: updated[0] });
});

export default router;
