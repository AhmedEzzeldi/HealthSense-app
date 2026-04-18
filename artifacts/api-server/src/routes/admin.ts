import { Router, type IRouter } from "express";
import { desc, eq, sql } from "drizzle-orm";
import {
  db,
  usersTable,
  auditLogsTable,
  historyRecordsTable,
  diseasesTable,
  symptomsTable,
  modelsTable,
} from "@workspace/db";
import { randomId } from "../lib/id";

const router: IRouter = Router();

router.get("/users", async (_req, res) => {
  const rows = await db.select().from(usersTable).orderBy(desc(usersTable.createdAt));
  const users = rows.map((u) => {
    const { passwordHash: _passwordHash, ...rest } = u;
    return rest;
  });
  res.json({ users });
});

router.patch("/users/:id", async (req, res) => {
  const { id } = req.params;
  const { status, role, actorName, actorId } = req.body || {};
  const updated = await db
    .update(usersTable)
    .set({
      ...(status ? { status: String(status) } : {}),
      ...(role ? { role: String(role) } : {}),
    })
    .where(eq(usersTable.id, id))
    .returning();
  if (!updated.length) return res.status(404).json({ error: "Not found" });
  await db.insert(auditLogsTable).values({
    id: randomId("aud"),
    userId: actorId || null,
    userName: actorName || "Admin",
    action: status === "inactive" ? "user.deactivate" : "user.update",
    target: id,
    meta: { status, role },
  });
  const { passwordHash: _passwordHash, ...rest } = updated[0]!;
  res.json({ user: rest });
});

router.get("/audit-logs", async (_req, res) => {
  const logs = await db
    .select()
    .from(auditLogsTable)
    .orderBy(desc(auditLogsTable.createdAt))
    .limit(100);
  res.json({ logs });
});

router.get("/diseases", async (_req, res) => {
  const list = await db.select().from(diseasesTable).orderBy(diseasesTable.name);
  res.json({ diseases: list });
});

router.post("/diseases", async (req, res) => {
  const { name, category, description, actorName, actorId } = req.body || {};
  if (!name) return res.status(400).json({ error: "name required" });
  const id = randomId("dis");
  const inserted = await db
    .insert(diseasesTable)
    .values({ id, name, category: category || null, description: description || null })
    .returning();
  await db.insert(auditLogsTable).values({
    id: randomId("aud"),
    userId: actorId || null,
    userName: actorName || "Admin",
    action: "taxonomy.add",
    target: name,
    meta: { type: "disease" },
  });
  res.status(201).json({ disease: inserted[0] });
});

router.delete("/diseases/:id", async (req, res) => {
  const { id } = req.params;
  const { actorName, actorId } = req.body || {};
  const deleted = await db.delete(diseasesTable).where(eq(diseasesTable.id, id)).returning();
  if (!deleted.length) return res.status(404).json({ error: "Not found" });
  await db.insert(auditLogsTable).values({
    id: randomId("aud"),
    userId: actorId || null,
    userName: actorName || "Admin",
    action: "taxonomy.delete",
    target: deleted[0]!.name,
    meta: { type: "disease" },
  });
  res.json({ success: true });
});

router.get("/symptoms", async (_req, res) => {
  const list = await db.select().from(symptomsTable).orderBy(symptomsTable.name);
  res.json({ symptoms: list });
});

router.post("/symptoms", async (req, res) => {
  const { name, category, actorName, actorId } = req.body || {};
  if (!name) return res.status(400).json({ error: "name required" });
  const id = randomId("sym");
  const inserted = await db
    .insert(symptomsTable)
    .values({ id, name, category: category || null })
    .returning();
  await db.insert(auditLogsTable).values({
    id: randomId("aud"),
    userId: actorId || null,
    userName: actorName || "Admin",
    action: "taxonomy.add",
    target: name,
    meta: { type: "symptom" },
  });
  res.status(201).json({ symptom: inserted[0] });
});

router.delete("/symptoms/:id", async (req, res) => {
  const { id } = req.params;
  const { actorName, actorId } = req.body || {};
  const deleted = await db.delete(symptomsTable).where(eq(symptomsTable.id, id)).returning();
  if (!deleted.length) return res.status(404).json({ error: "Not found" });
  await db.insert(auditLogsTable).values({
    id: randomId("aud"),
    userId: actorId || null,
    userName: actorName || "Admin",
    action: "taxonomy.delete",
    target: deleted[0]!.name,
    meta: { type: "symptom" },
  });
  res.json({ success: true });
});

router.get("/models", async (_req, res) => {
  const list = await db.select().from(modelsTable).orderBy(desc(modelsTable.releasedAt));
  res.json({ models: list });
});

router.post("/models/:id/activate", async (req, res) => {
  const { id } = req.params;
  const { actorName, actorId } = req.body || {};
  await db.update(modelsTable).set({ status: "inactive" });
  const activated = await db
    .update(modelsTable)
    .set({ status: "active" })
    .where(eq(modelsTable.id, id))
    .returning();
  if (!activated.length) return res.status(404).json({ error: "Not found" });
  await db.insert(auditLogsTable).values({
    id: randomId("aud"),
    userId: actorId || null,
    userName: actorName || "Admin",
    action: "model.activate",
    target: activated[0]!.version,
    meta: {},
  });
  res.json({ model: activated[0] });
});

router.get("/dashboard-stats", async (_req, res) => {
  const [{ count: totalUsers }] = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(usersTable);
  const [{ count: activeUsers }] = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(usersTable)
    .where(eq(usersTable.status, "active"));
  const [{ count: totalRecords }] = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(historyRecordsTable);
  const [{ count: diseaseCount }] = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(diseasesTable);
  const [{ count: symptomCount }] = await db
    .select({ count: sql<number>`cast(count(*) as int)` })
    .from(symptomsTable);
  const activeModelRows = await db
    .select()
    .from(modelsTable)
    .where(eq(modelsTable.status, "active"))
    .limit(1);
  res.json({
    stats: {
      totalUsers,
      activeUsers,
      totalAnalyses: totalRecords,
      diseaseCount,
      symptomCount,
      activeModel: activeModelRows[0] || null,
    },
  });
});

export default router;
