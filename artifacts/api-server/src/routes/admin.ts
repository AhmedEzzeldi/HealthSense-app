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
  chatSessionsTable,
  chatMessagesTable,
  contentFlagsTable,
  hospitalReviewsTable,
  userPreferencesTable,
  doctorsTable,
  clinicsTable,
  hospitalsTable,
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

router.delete("/users/:id", async (req, res) => {
  const { id } = req.params;
  const { actorId, actorName } = req.body || {};
  // Admins cannot delete themselves
  if (actorId && String(actorId) === id) {
    return res.status(400).json({ error: "You cannot delete your own admin account." });
  }
  const target = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, id))
    .limit(1);
  if (!target.length) return res.status(404).json({ error: "User not found" });
  const victim = target[0]!;
  // Prevent deleting other admins via this endpoint to avoid accidents
  if (victim.role === "admin") {
    return res
      .status(403)
      .json({ error: "Cannot delete an admin account from this panel." });
  }
  // Cascade-style cleanup. We don't have FK constraints in the schema, but we
  // still want to avoid orphaned rows. Delete chat messages by the user's
  // session ids first, then everything else linked by user_id.
  const userSessions = await db
    .select({ id: chatSessionsTable.id })
    .from(chatSessionsTable)
    .where(eq(chatSessionsTable.userId, id));
  for (const s of userSessions) {
    await db.delete(chatMessagesTable).where(eq(chatMessagesTable.sessionId, s.id));
  }
  await db.delete(chatSessionsTable).where(eq(chatSessionsTable.userId, id));
  await db.delete(historyRecordsTable).where(eq(historyRecordsTable.userId, id));
  await db.delete(contentFlagsTable).where(eq(contentFlagsTable.userId, id));
  await db.delete(hospitalReviewsTable).where(eq(hospitalReviewsTable.userId, id));
  await db.delete(userPreferencesTable).where(eq(userPreferencesTable.userId, id));
  // Audit logs are intentionally retained — we null out the user reference
  // (the column is nullable) so the deletion record itself stays auditable.
  await db
    .update(auditLogsTable)
    .set({ userId: null })
    .where(eq(auditLogsTable.userId, id));

  const deleted = await db
    .delete(usersTable)
    .where(eq(usersTable.id, id))
    .returning();
  if (!deleted.length) return res.status(404).json({ error: "User not found" });
  await db.insert(auditLogsTable).values({
    id: randomId("aud"),
    userId: actorId || null,
    userName: actorName || "Admin",
    action: "user.delete",
    target: victim.email,
    meta: {
      deletedUserId: id,
      deletedUserName: victim.name,
      deletedUserRole: victim.role,
    },
  });
  res.json({ success: true, deletedId: id });
});

// Admin-only: create a new doctor account. Doctors cannot self-register —
// this endpoint is the single supported path for adding a `role=doctor`
// user. Optionally links the new doctor to an existing clinic at the
// chosen hospital. All steps run inside one transaction so a partial
// failure can't leave an orphan user, doctor row, or clinic assignment.
router.post("/doctors", async (req, res) => {
  const {
    name,
    email,
    password,
    phone,
    specialty,
    hospitalId,
    clinicId,
    bio,
    licenseNumber,
    actorId,
    actorName,
  } = req.body || {};
  if (!name || !email || !password || !specialty || !hospitalId) {
    return res.status(400).json({
      error: "name, email, password, specialty, hospitalId are required",
    });
  }
  const lowerEmail = String(email).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lowerEmail)) {
    return res.status(400).json({ error: "Invalid email" });
  }
  if (String(password).length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters" });
  }

  // Pre-flight checks outside the tx (read-only, fail fast).
  const hosp = await db
    .select()
    .from(hospitalsTable)
    .where(eq(hospitalsTable.id, String(hospitalId)))
    .limit(1);
  if (!hosp.length) return res.status(404).json({ error: "Hospital not found" });

  // Server-side enforcement: even though the UI restricts the dropdown
  // to the hospital's offered specialties, a direct API caller could
  // submit anything. Reject specialties not actually offered by this
  // hospital so doctor records stay consistent with the dataset.
  const offered = (hosp[0]!.specialties ?? []) as string[];
  if (offered.length && !offered.includes(String(specialty))) {
    return res.status(400).json({
      error: `Specialty "${specialty}" is not offered by this hospital`,
    });
  }

  const dupe = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, lowerEmail))
    .limit(1);
  if (dupe.length) {
    return res.status(409).json({ error: "Email already registered" });
  }

  let clinic = null as null | typeof clinicsTable.$inferSelect;
  if (clinicId) {
    const cRows = await db
      .select()
      .from(clinicsTable)
      .where(eq(clinicsTable.id, String(clinicId)))
      .limit(1);
    if (!cRows.length) return res.status(404).json({ error: "Clinic not found" });
    if (cRows[0]!.hospitalId !== String(hospitalId)) {
      return res
        .status(400)
        .json({ error: "Clinic does not belong to the selected hospital" });
    }
    clinic = cRows[0]!;
  }

  const userId = randomId("usr");
  const doctorId = randomId("doc");

  try {
    await db.transaction(async (tx) => {
      await tx.insert(usersTable).values({
        id: userId,
        name: String(name),
        email: lowerEmail,
        passwordHash: String(password),
        role: "doctor",
        status: "active",
        phone: phone ? String(phone) : null,
        consentForHistory: true,
        consentForResearch: false,
      });
      await tx.insert(doctorsTable).values({
        id: doctorId,
        userId,
        hospitalId: String(hospitalId),
        specialty: String(specialty),
        licenseNumber: licenseNumber ? String(licenseNumber) : null,
        bio: bio ? String(bio) : null,
      });
      if (clinic) {
        await tx
          .update(clinicsTable)
          .set({ doctorId })
          .where(eq(clinicsTable.id, clinic.id));
      }
      await tx.insert(auditLogsTable).values({
        id: randomId("aud"),
        userId: actorId || null,
        userName: actorName || "Admin",
        action: "doctor.create",
        target: lowerEmail,
        meta: {
          doctorId,
          hospitalId: String(hospitalId),
          clinicId: clinic?.id ?? null,
          specialty: String(specialty),
        },
      });
    });
  } catch (e) {
    req.log.error({ err: e }, "[admin.doctors.create] failed");
    return res.status(500).json({ error: "Failed to create doctor" });
  }

  res.status(201).json({
    user: { id: userId, name, email: lowerEmail, role: "doctor" },
    doctorId,
    hospitalId: String(hospitalId),
    clinicId: clinic?.id ?? null,
  });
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
