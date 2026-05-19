import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import { db, historyRecordsTable, auditLogsTable } from "@workspace/db";
import { randomId } from "../lib/id";
import {
  assertAndConsumeQuota,
  QuotaExceededError,
} from "../lib/subscriptionUsage";

const router: IRouter = Router();

router.get("/", async (req, res) => {
  const { userId } = req.query;
  if (!userId) return res.status(400).json({ error: "userId required" });
  const records = await db
    .select()
    .from(historyRecordsTable)
    .where(eq(historyRecordsTable.userId, String(userId)))
    .orderBy(desc(historyRecordsTable.createdAt));
  res.json({ records });
});

router.post("/", async (req, res) => {
  const { userId, symptoms, results, notes, userName } = req.body || {};
  if (!userId || !Array.isArray(symptoms) || !Array.isArray(results)) {
    return res.status(400).json({ error: "userId, symptoms, results are required" });
  }

  // Strict plan enforcement — diagnoses are server-counted so a tampered
  // client cannot bypass the limit. Returns HTTP 402 with the current
  // quota summary so the mobile UI can show an upgrade prompt.
  try {
    await assertAndConsumeQuota(String(userId), "diagnoses");
  } catch (e) {
    if (e instanceof QuotaExceededError) {
      return res
        .status(402)
        .json({ error: "Diagnosis quota exceeded", quota: e.summary, resource: "diagnoses" });
    }
    throw e;
  }

  const id = randomId("hist");
  const inserted = await db
    .insert(historyRecordsTable)
    .values({
      id,
      userId: String(userId),
      symptoms,
      results,
      notes: notes ?? null,
    })
    .returning();
  await db.insert(auditLogsTable).values({
    id: randomId("aud"),
    userId: String(userId),
    userName: userName || null,
    action: "history.create",
    target: id,
    meta: { symptomCount: symptoms.length },
  });
  res.status(201).json({ record: inserted[0] });
});

router.delete("/:id", async (req, res) => {
  const { id } = req.params;
  const { userName, userId } = req.body || {};
  const deleted = await db
    .delete(historyRecordsTable)
    .where(eq(historyRecordsTable.id, id))
    .returning();
  if (!deleted.length) return res.status(404).json({ error: "Not found" });
  await db.insert(auditLogsTable).values({
    id: randomId("aud"),
    userId: userId || null,
    userName: userName || null,
    action: "history.delete",
    target: id,
    meta: {},
  });
  res.json({ success: true });
});

router.delete("/", async (req, res) => {
  const { userId, userName } = req.body || {};
  if (!userId) return res.status(400).json({ error: "userId required" });
  await db
    .delete(historyRecordsTable)
    .where(eq(historyRecordsTable.userId, String(userId)));
  await db.insert(auditLogsTable).values({
    id: randomId("aud"),
    userId: String(userId),
    userName: userName || null,
    action: "history.clear",
    target: String(userId),
    meta: {},
  });
  res.json({ success: true });
});

export default router;
