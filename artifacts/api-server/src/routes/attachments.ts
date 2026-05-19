import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import { db, fileAttachmentsTable, usersTable } from "@workspace/db";
import { randomId } from "../lib/id";
import { classifySafety } from "../lib/safety";
import { recordNsfwViolation } from "./chat";
import {
  assertAndConsumeQuota,
  QuotaExceededError,
} from "../lib/subscriptionUsage";

const router: IRouter = Router();

// Upload (data URL based — works in Expo / React Native without multipart)
router.post("/", async (req, res) => {
  const { userId, sessionId, kind, filename, mimeType, sizeBytes, dataUrl } = req.body || {};
  if (!userId || !kind || !filename || !mimeType || !dataUrl) {
    return res.status(400).json({ error: "Missing required fields" });
  }
  if (typeof dataUrl !== "string" || dataUrl.length > 6_000_000) {
    return res.status(413).json({ error: "Attachment too large (max ~4 MB)" });
  }

  // Strict plan enforcement — same model as diagnoses. We count the upload
  // BEFORE writing so a quota-exhausted user never sees their file land.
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

  const id = randomId("att");
  const inserted = await db
    .insert(fileAttachmentsTable)
    .values({
      id,
      userId: String(userId),
      sessionId: sessionId ? String(sessionId) : null,
      kind: String(kind),
      filename: String(filename),
      mimeType: String(mimeType),
      sizeBytes: Number(sizeBytes) || dataUrl.length,
      dataUrl,
    })
    .returning();
  // Lightweight NSFW heuristic on the filename — catches obvious cases like
  // "porn.mp4" or "nude_pic.jpg". Real NSFW image scanning would require a
  // CV model; filename matching is the pragmatic first pass.
  if (classifySafety(String(filename)) === "nsfw") {
    const userRow = (await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, String(userId)))
      .limit(1))[0];
    const isVoice =
      String(kind) === "voice" || String(mimeType).startsWith("audio/");
    await recordNsfwViolation({
      userId: String(userId),
      userName: userRow?.name ?? "Patient",
      source: isVoice ? "attachment_voice" : "attachment_file",
      content: `${kind}: ${filename}`,
    });
  }
  res.status(201).json({ attachment: inserted[0] });
});

router.get("/by-user/:userId", async (req, res) => {
  const rows = await db
    .select()
    .from(fileAttachmentsTable)
    .where(eq(fileAttachmentsTable.userId, req.params.userId))
    .orderBy(desc(fileAttachmentsTable.createdAt));
  res.json({ attachments: rows });
});

router.delete("/:id", async (req, res) => {
  const deleted = await db
    .delete(fileAttachmentsTable)
    .where(eq(fileAttachmentsTable.id, req.params.id))
    .returning();
  if (!deleted.length) return res.status(404).json({ error: "Not found" });
  res.json({ success: true });
});

export default router;
