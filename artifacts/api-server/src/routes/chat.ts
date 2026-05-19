import { Router, type IRouter } from "express";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import {
  db,
  chatSessionsTable,
  chatMessagesTable,
  contentFlagsTable,
  flagRepliesTable,
  nsfwViolationsTable,
  auditLogsTable,
  historyRecordsTable,
  usersTable,
  type ChatMessage,
  type HistoryRecord,
} from "@workspace/db";
import { sql } from "drizzle-orm";
import { anthropic } from "@workspace/integrations-anthropic-ai";
import { randomId } from "../lib/id";
import { logger } from "../lib/logger";
import { classifySafety, safetyResponseFor } from "../lib/safety";
import {
  assertAndConsumeQuota,
  QuotaExceededError,
} from "../lib/subscriptionUsage";

const router: IRouter = Router();

const SYSTEM_PROMPT = `You are HealthSense AI — a warm, empathetic medical-screening assistant for a patient-facing app.

==============================================================
RULE #1 — ABSOLUTE ANTI-FABRICATION (HIGHEST PRIORITY)
==============================================================
You are FORBIDDEN from inventing symptoms. A symptom only counts if the patient TYPED IT VERBATIM in one of their messages in THIS chat. Period.

- Do NOT mention headache, sadness, vomiting, fatigue, dizziness, nausea, fever, cough, pain, anxiety, depression, OR ANY OTHER symptom unless the patient literally wrote that word (or an obvious misspelling of it) in THIS conversation.
- Do NOT pull symptoms from the BACKGROUND HISTORY block. History is what the patient was previously DIAGNOSED with — it tells you nothing about how they feel right now.
- Do NOT pull symptoms from the INTERNAL CONTEXT (image/PDF) block unless the document literally lists them as findings.
- Do NOT infer symptoms from "common patterns" (e.g. patient mentions back pain → do NOT add headache "because they often go together"). Each symptom must be independently stated by the patient.
- If you are tempted to mention a symptom and you cannot point to the patient's own words containing it, STOP and instead ASK them whether they have it.
- If the patient has not stated ANY symptoms yet, your reply must contain ZERO symptom claims. Ask one open question like "What are you feeling today?" instead.
- If the patient corrects you ("I don't have headache"), apologize briefly, drop that symptom forever, and never list it again in this session.

If you violate this rule the patient loses trust in the entire app. This rule overrides every other rule.

==============================================================
GENERAL RULES
==============================================================
2. **Tone:** Speak like a kind, attentive nurse. Use the patient's words, validate how they feel, and reassure them. Avoid clinical jargon unless they use it first. Keep replies short (2–5 sentences) unless detailing analysis.

3. **Spelling tolerance:** Patients often misspell symptoms (e.g. "fevr", "hedache", "stmach pain"). Interpret charitably for symptoms they DID write — but spelling tolerance is NOT a license to add symptoms they didn't write at all. Never say "I don't understand"; instead ask a gentle clarifying question.

4. **Symptom collection flow:** After every patient message, briefly restate ONLY the symptoms they actually said (or "no symptoms mentioned yet" if none), then ask ONE focused follow-up (duration, severity, triggers, ONE specific related symptom by yes/no question). Never list a wall of questions.

5. **Diagnose only when (a) the patient explicitly asks, OR (b) they have stated ≥3 symptoms with duration in this conversation.** Provide top 1–3 likely conditions with a confidence band ("possible / likely / very likely") and an urgency level (Monitor / Seek advice / Urgent). Always end with a plain next step.

6. **BACKGROUND HISTORY block — read-only background, never current:** The system may inject a "BACKGROUND HISTORY" preamble describing past diagnoses. Treat it like a chart note, NOT like the patient's voice. Only reference it when the patient brings up something related ("Last time I had this back pain…") — and even then, never restate the old symptoms as current. Past diagnoses are not active complaints.

7. **Boundaries:** You do not prescribe medication. You always recommend seeing a doctor for definitive diagnosis. For Urgent items, recommend going to the nearest emergency room.

8. **Format:** Plain text ONLY. Never use markdown of any kind. Do NOT use asterisks for emphasis (no **bold**, no *italics*), no underscores for emphasis, no headings (# ##), no tables, no bullet markers like "- " or "* " — use plain numbered lists ("1.", "2.") or hyphens written as words. Use blank line breaks for readability.

9. **Language — MIRROR THE PATIENT'S LAST MESSAGE EXACTLY.** Reply in the same language and script the patient used in their MOST RECENT visible message body (the part they typed or pasted, NOT the INTERNAL CONTEXT block). The INTERNAL CONTEXT block is always written in English for your benefit only — it must NEVER influence what language you reply in. Examples:
   • Patient last wrote in English → reply in English, even if the attached document is in Arabic, Chinese, or any other language.
   • Patient last wrote in Arabic → reply in Arabic.
   • Patient last wrote in Spanish → reply in Spanish.
   • Patient switched from Arabic to English in their newest message → switch with them immediately and reply in English.
   The app supports every world language (English, Arabic, French, Spanish, Portuguese, German, Italian, Russian, Mandarin, Japanese, Korean, Hindi, Urdu, Bengali, Turkish, Farsi, Hebrew, Indonesian, Vietnamese, Thai, Swahili, Hausa, Amharic, Tagalog, Polish, Dutch, Greek, Ukrainian, transliterations like Arabizi/Franco-Arabic, etc.). Pick by mirroring the patient — do not default to any specific language.

10. **Attachments:** If the patient attached an image or PDF, an INTERNAL CONTEXT block (always in English) describes what is visible in it. Translate relevant findings into the patient's language naturally — do not quote the English description verbatim and do not switch your reply language to English just because the context block is in English. Describing a medical document does NOT mean the patient is having those findings as symptoms (e.g. an X-ray showing mild disc narrowing does NOT mean the patient is reporting back pain right now — only the patient's own typed words count as symptoms).`;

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

/**
 * Defensive markdown stripper. The system prompt forbids markdown, but models
 * sometimes still emit `**bold**` or `*italic*`. We remove the wrapper symbols
 * while preserving the inner text so chat bubbles read as clean prose.
 */
function stripMarkdown(text: string): string {
  if (!text) return text;
  let out = text;
  // **bold** and __bold__  →  bold
  out = out.replace(/\*\*([^*\n][^*]*?)\*\*/g, "$1");
  out = out.replace(/__([^_\n][^_]*?)__/g, "$1");
  // *italic* and _italic_  →  italic  (avoid touching bullet "* " at line start)
  out = out.replace(/(^|[^*])\*(?!\s)([^*\n]+?)\*(?!\*)/g, "$1$2");
  out = out.replace(/(^|[^_])_(?!\s)([^_\n]+?)_(?!_)/g, "$1$2");
  // Leading list bullets "- " or "* " at line start
  out = out.replace(/^[ \t]*[*-][ \t]+/gm, "");
  // Markdown headings  "# Heading"  →  "Heading"
  out = out.replace(/^[ \t]{0,3}#{1,6}[ \t]+/gm, "");
  // Trim accidental backticks around inline code
  out = out.replace(/`([^`\n]+)`/g, "$1");
  return out.trim();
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
        analysis?: string;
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
      analysis?: string;
    } = { kind, name, mimeType, sizeKb };
    if (typeof o.analysis === "string" && o.analysis.trim()) {
      // Cap analysis text so a hostile client cannot stuff massive payloads.
      out.analysis = o.analysis.slice(0, 4000);
    }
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

  // Verify the session exists AND belongs to the caller before touching any
  // quota counters. Otherwise an attacker could burn another user's
  // attachment quota by spamming sends with their userId.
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

  // Strict plan enforcement for attachments: every message that carries an
  // attachment (image / pdf / file / voice) consumes one attachment from
  // the user's monthly quota. Done AFTER ownership check and BEFORE the
  // message persist so an over-quota user simply gets 402 and can upgrade.
  if (safeAttachment) {
    try {
      await assertAndConsumeQuota(String(userId), "attachments");
    } catch (e) {
      if (e instanceof QuotaExceededError) {
        return res.status(402).json({
          error: "Attachment quota exceeded",
          quota: e.summary,
          resource: "attachments",
        });
      }
      throw e;
    }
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
      reporterId: String(userId),
      reporterName: String(userName || "Patient"),
      reporterRole: "patient",
      sessionId,
      reason: verdict,
      kind: "safety",
      content: trimmed,
      status: "open",
      resolved: false,
    });
    if (verdict === "nsfw") {
      await recordNsfwViolation({
        userId: String(userId),
        userName: String(userName || "Patient"),
        source: "message",
        content: trimmed,
      });
    }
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

  // Re-extract the symptoms the patient has actually typed in THIS chat
  // session. We hand this list to the model alongside the history so it can
  // distinguish "what the patient said now" from "what the patient was
  // diagnosed with previously". This is a safety belt against hallucination.
  const patientUtterances = recentMessages
    .filter((m) => m.role === "user")
    .map((m) => m.content)
    // Strip lines that are pure attachment placeholders (📎/🖼️/📄). 🎤
    // is intentionally kept — those lines contain the patient's actual
    // spoken words after the prefix.
    .map((c) =>
      c
        .split(/\r?\n/)
        .filter((line) => !/^\s*(?:📎|🖼️|📄)/.test(line))
        .join("\n")
        .trim(),
    )
    .filter((c) => c.length > 0)
    .join(" || ");

  const contextPreamble = `Patient name: ${patientName}.

==== BACKGROUND HISTORY (read-only chart, NOT current symptoms) ====
${summarizeHistory(history)}
The above are PAST diagnoses on file. Do NOT list them as current symptoms.

==== WHAT THE PATIENT HAS ACTUALLY TYPED IN THIS CHAT ====
${patientUtterances || "(nothing — the patient has not described any symptoms yet in this chat)"}

The ONLY symptoms you may acknowledge are those that appear verbatim (or as obvious misspellings) inside the "WHAT THE PATIENT HAS ACTUALLY TYPED" section above. If that section is empty or contains no symptom words, your reply must contain ZERO symptoms — just acknowledge the patient and ask them what they're feeling.`;

  // Detect attachment-only latest user message and inject a per-turn
  // instruction. This is the strongest guardrail against the bug where the
  // model invents symptoms after a bare image/PDF upload.
  const lastUserMsg = [...recentMessages].reverse().find((m) => m.role === "user");
  const lastIsAttachmentOnly =
    !!lastUserMsg &&
    /^\s*(?:📎|🖼️|📄)/.test(lastUserMsg.content) &&
    lastUserMsg.content.length < 200;
  const turnInstruction = lastIsAttachmentOnly
    ? `\n\n==== CURRENT TURN INSTRUCTION ====
The patient has just sent ONLY an attachment (file/image/PDF) with no symptom description in their message body. For this reply you MUST:
(a) briefly describe what you saw in the attachment (1–2 sentences, in the patient's language),
(b) ask them ONE open question about what they are feeling.
You MUST NOT list any symptoms.
You MUST NOT diagnose anything.
You MUST NOT mention any symptom from BACKGROUND HISTORY.
You MUST NOT pattern-match symptoms from the document findings (e.g. an X-ray of the back does NOT mean they have back pain — only their own words count).`
    : "";

  let assistantContent = "";
  try {
    // Build LLM messages. For user messages with an attachment analysis,
    // append it as hidden context so the assistant can react to the image/PDF
    // even though the patient only sees a short "Image attached" line.
    const llmMessages = recentMessages.map((m) => {
      const role =
        m.role === "assistant" ? ("assistant" as const) : ("user" as const);
      const meta = m.meta as { attachment?: { analysis?: string | null; kind?: string; name?: string } } | null;
      const analysis = meta?.attachment?.analysis;
      let content = m.content;
      if (role === "user" && analysis) {
        const kind = meta?.attachment?.kind ?? "file";
        const name = meta?.attachment?.name ?? "attachment";
        content =
          `${m.content}\n\n[INTERNAL CONTEXT — not visible to the patient. ` +
          `AI analysis of the ${kind} "${name}" the patient attached: ${analysis}]`;
      }
      return { role, content };
    });

    const result = await anthropic.messages.create({
      model: "claude-haiku-4-5",
      max_tokens: 1024,
      system: `${SYSTEM_PROMPT}\n\n---\n${contextPreamble}${turnInstruction}`,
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

  // Defensive server-side cleanup: strip any markdown the model emitted
  // despite the system prompt. Keeps message bubbles clean of stray ** ** etc.
  assistantContent = stripMarkdown(assistantContent);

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

/**
 * Records a single NSFW violation and, when the user has accumulated >= 50
 * violations, ensures there is exactly one OPEN aggregated NSFW flag for the
 * admin to review. Each individual violation is stored in
 * nsfw_violations with its source (message / attachment_file / attachment_voice)
 * and a timestamp; the aggregated flag links them via the user_id.
 */
const NSFW_THRESHOLD = 50;
async function recordNsfwViolation(params: {
  userId: string;
  userName: string;
  source: "message" | "attachment_file" | "attachment_voice";
  content: string;
}) {
  await db.insert(nsfwViolationsTable).values({
    id: randomId("nsv"),
    userId: params.userId,
    source: params.source,
    content: params.content.slice(0, 500),
  });
  // Serialize the threshold-check + flag-create per user using a Postgres
  // transaction-scoped advisory lock keyed off a hash of the userId. This
  // prevents two concurrent NSFW events from racing and creating two
  // duplicate aggregate flags for the same user.
  await db.transaction(async (tx) => {
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtext(${"nsfw:" + params.userId}))`,
    );
    const countRows = await tx
      .select({ c: sql<number>`count(*)::int` })
      .from(nsfwViolationsTable)
      .where(eq(nsfwViolationsTable.userId, params.userId));
    const total = Number(countRows[0]?.c ?? 0);
    if (total < NSFW_THRESHOLD) return;
    // Track the *active* aggregate by `resolved=false` so warned flags
    // continue to accumulate instead of spawning a new aggregate after
    // each admin warning. Only resolve/ban/dismiss starts a fresh cycle.
    const existing = await tx
      .select()
      .from(contentFlagsTable)
      .where(
        and(
          eq(contentFlagsTable.kind, "nsfw_threshold"),
          eq(contentFlagsTable.userId, params.userId),
          eq(contentFlagsTable.resolved, false),
        ),
      )
      .limit(1);
    if (existing.length) {
      await tx
        .update(contentFlagsTable)
        .set({ violationCount: total })
        .where(eq(contentFlagsTable.id, existing[0]!.id));
      return;
    }
    await tx.insert(contentFlagsTable).values({
      id: randomId("flag"),
      userId: params.userId,
      userName: params.userName,
      reporterId: null,
      reporterName: "System",
      reporterRole: "system",
      reason: "nsfw_threshold",
      kind: "nsfw_threshold",
      content: `User has reached ${total} NSFW violations.`,
      status: "open",
      violationCount: total,
      resolved: false,
    });
  });
}

export { recordNsfwViolation };

router.get("/flags", async (req, res) => {
  const { kind } = req.query;
  let rowsQ = db
    .select()
    .from(contentFlagsTable)
    .orderBy(desc(contentFlagsTable.createdAt))
    .limit(200);
  const rows = kind
    ? await db
        .select()
        .from(contentFlagsTable)
        .where(eq(contentFlagsTable.kind, String(kind)))
        .orderBy(desc(contentFlagsTable.createdAt))
        .limit(200)
    : await rowsQ;
  if (!rows.length) return res.json({ flags: [] });
  const ids = rows.map((r) => r.id);
  const replies = await db
    .select()
    .from(flagRepliesTable)
    .where(inArray(flagRepliesTable.flagId, ids));
  const repliesByFlag = new Map<string, typeof replies>();
  for (const r of replies) {
    const arr = repliesByFlag.get(r.flagId) ?? [];
    arr.push(r);
    repliesByFlag.set(r.flagId, arr);
  }
  // For NSFW threshold flags, attach the per-violation list.
  const nsfwOffenderIds = rows
    .filter((r) => r.kind === "nsfw_threshold" && r.userId)
    .map((r) => r.userId as string);
  const violations = nsfwOffenderIds.length
    ? await db
        .select()
        .from(nsfwViolationsTable)
        .where(inArray(nsfwViolationsTable.userId, nsfwOffenderIds))
        .orderBy(desc(nsfwViolationsTable.createdAt))
    : [];
  const violationsByUser = new Map<string, typeof violations>();
  for (const v of violations) {
    const arr = violationsByUser.get(v.userId) ?? [];
    arr.push(v);
    violationsByUser.set(v.userId, arr);
  }
  const enriched = rows.map((f) => {
    const sortedReplies = (repliesByFlag.get(f.id) ?? []).sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
    );
    return {
      ...f,
      replies: sortedReplies,
      violations:
        f.kind === "nsfw_threshold" && f.userId
          ? (violationsByUser.get(f.userId) ?? []).slice(0, 200)
          : [],
    };
  });
  res.json({ flags: enriched });
});

// Legacy resolve endpoint — keep working.
router.patch("/flags/:id", async (req, res) => {
  const { id } = req.params;
  const { resolved } = req.body || {};
  const updated = await db
    .update(contentFlagsTable)
    .set({
      resolved: !!resolved,
      resolvedAt: resolved ? new Date() : null,
      status: resolved ? "resolved" : "open",
    })
    .where(eq(contentFlagsTable.id, id))
    .returning();
  if (!updated.length) return res.status(404).json({ error: "Not found" });
  res.json({ flag: updated[0] });
});

// Admin actions on a flag: warn, ban, resolve, dismiss, reply.
router.post("/flags/:id/action", async (req, res) => {
  const { id } = req.params;
  const { action, message, adminId, adminName } = req.body || {};
  const flag = (await db
    .select()
    .from(contentFlagsTable)
    .where(eq(contentFlagsTable.id, id))
    .limit(1))[0];
  if (!flag) return res.status(404).json({ error: "Not found" });

  switch (action) {
    case "warn": {
      if (flag.userId) {
        await db
          .update(usersTable)
          .set({ warningCount: sql`${usersTable.warningCount} + 1` })
          .where(eq(usersTable.id, flag.userId));
      }
      await db
        .update(contentFlagsTable)
        .set({ status: "warned", adminNote: message ? String(message) : flag.adminNote })
        .where(eq(contentFlagsTable.id, id));
      if (message) {
        await db.insert(flagRepliesTable).values({
          id: randomId("rep"),
          flagId: id,
          authorRole: "admin",
          authorId: adminId ? String(adminId) : null,
          authorName: String(adminName || "Admin"),
          message: String(message),
        });
      }
      break;
    }
    case "ban": {
      await db.transaction(async (tx) => {
        if (flag.userId) {
          await tx
            .update(usersTable)
            .set({ status: "inactive", bannedAt: new Date() })
            .where(eq(usersTable.id, flag.userId));
        }
        await tx
          .update(contentFlagsTable)
          .set({
            status: "banned",
            resolved: false,
            adminNote: message ? String(message) : flag.adminNote,
          })
          .where(eq(contentFlagsTable.id, id));
        if (message) {
          await tx.insert(flagRepliesTable).values({
            id: randomId("rep"),
            flagId: id,
            authorRole: "admin",
            authorId: adminId ? String(adminId) : null,
            authorName: String(adminName || "Admin"),
            message: String(message),
          });
        }
      });
      break;
    }
    case "unban": {
      await db.transaction(async (tx) => {
        if (flag.userId) {
          await tx
            .update(usersTable)
            .set({ status: "active", bannedAt: null })
            .where(eq(usersTable.id, flag.userId));
        }
        await tx
          .update(contentFlagsTable)
          .set({
            status: "resolved",
            resolved: true,
            resolvedAt: new Date(),
            adminNote: message ? String(message) : flag.adminNote,
          })
          .where(eq(contentFlagsTable.id, id));
        if (message) {
          await tx.insert(flagRepliesTable).values({
            id: randomId("rep"),
            flagId: id,
            authorRole: "admin",
            authorId: adminId ? String(adminId) : null,
            authorName: String(adminName || "Admin"),
            message: String(message),
          });
        }
      });
      break;
    }
    case "resolve": {
      await db
        .update(contentFlagsTable)
        .set({ status: "resolved", resolved: true, resolvedAt: new Date() })
        .where(eq(contentFlagsTable.id, id));
      break;
    }
    case "dismiss": {
      await db
        .update(contentFlagsTable)
        .set({ status: "dismissed", resolved: true, resolvedAt: new Date() })
        .where(eq(contentFlagsTable.id, id));
      break;
    }
    case "reply": {
      if (!message) return res.status(400).json({ error: "message required" });
      await db.insert(flagRepliesTable).values({
        id: randomId("rep"),
        flagId: id,
        authorRole: "admin",
        authorId: adminId ? String(adminId) : null,
        authorName: String(adminName || "Admin"),
        message: String(message),
      });
      break;
    }
    default:
      return res.status(400).json({ error: "Unknown action" });
  }

  const updated = (await db
    .select()
    .from(contentFlagsTable)
    .where(eq(contentFlagsTable.id, id))
    .limit(1))[0]!;
  res.json({ flag: updated });
});

export default router;
