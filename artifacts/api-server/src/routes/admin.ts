import { Router, type IRouter } from "express";
import { and, desc, eq, sql } from "drizzle-orm";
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
import { normalizePhone } from "./auth";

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
  // Keep `bannedAt` in lockstep with `status`. The mobile login + auth/me
  // flows treat anyone with status !== "active" as banned, but downstream
  // moderation UI surfaces the timestamp, so flipping status without
  // touching bannedAt left "phantom" bans where the user couldn't log in
  // but the admin saw no ban record.
  const patch: Record<string, unknown> = {};
  if (status) {
    patch.status = String(status);
    if (status === "inactive") patch.bannedAt = new Date();
    if (status === "active") patch.bannedAt = null;
  }
  if (role) patch.role = String(role);

  const updated = await db
    .update(usersTable)
    .set(patch)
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

// Admin moderation from the Users tab (no source flag). Creates a
// synthetic content flag of kind="admin_action" so the user sees the
// warning/ban in their notifications, and applies the same side-effects
// as the flag-based path (warningCount, status flip, bannedAt).
router.post("/users/:id/moderate", async (req, res) => {
  const { id } = req.params;
  const { action, reason, actorId, actorName } = req.body || {};
  if (action !== "warn" && action !== "ban" && action !== "unban") {
    return res.status(400).json({ error: "action must be warn, ban or unban" });
  }
  const trimmed = (reason ? String(reason) : "").trim();
  // Warn/ban demand a stated reason — that's the whole point of doing it
  // from the Users tab where there's no originating flag to inherit
  // context from. Unban can be silent.
  if (action !== "unban" && trimmed.length < 5) {
    return res
      .status(400)
      .json({ error: "Please provide a reason (at least 5 characters)." });
  }
  if (trimmed.length > 2000) {
    return res.status(400).json({ error: "Reason too long" });
  }

  const targetRows = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, id))
    .limit(1);
  const target = targetRows[0];
  if (!target) return res.status(404).json({ error: "User not found" });
  if (target.role === "admin") {
    return res.status(403).json({ error: "Cannot moderate an admin account." });
  }
  if (actorId && String(actorId) === id) {
    return res.status(400).json({ error: "You cannot moderate yourself." });
  }

  const adminLabel = actorName ? String(actorName) : "Admin";
  const adminRef = actorId ? String(actorId) : null;

  await db.transaction(async (tx) => {
    if (action === "warn") {
      await tx
        .update(usersTable)
        .set({ warningCount: sql`${usersTable.warningCount} + 1` })
        .where(eq(usersTable.id, id));
      await tx.insert(contentFlagsTable).values({
        id: randomId("flag"),
        userId: id,
        userName: target.name,
        reporterId: adminRef,
        reporterName: adminLabel,
        reporterRole: "admin",
        sessionId: null,
        reason: "admin_warn",
        kind: "admin_action",
        targetType: target.role === "doctor" ? "doctor" : "patient",
        targetId: id,
        targetName: target.name,
        content: trimmed,
        adminNote: trimmed,
        status: "warned",
        resolved: false,
      });
    } else if (action === "ban") {
      await tx
        .update(usersTable)
        .set({ status: "inactive", bannedAt: new Date() })
        .where(eq(usersTable.id, id));
      await tx.insert(contentFlagsTable).values({
        id: randomId("flag"),
        userId: id,
        userName: target.name,
        reporterId: adminRef,
        reporterName: adminLabel,
        reporterRole: "admin",
        sessionId: null,
        reason: "admin_ban",
        kind: "admin_action",
        targetType: target.role === "doctor" ? "doctor" : "patient",
        targetId: id,
        targetName: target.name,
        content: trimmed,
        adminNote: trimmed,
        status: "banned",
        resolved: false,
      });
    } else {
      await tx
        .update(usersTable)
        .set({ status: "active", bannedAt: null })
        .where(eq(usersTable.id, id));
      // Auto-resolve any open admin_action ban flags so the user's
      // notifications feed reflects that the ban is lifted.
      await tx
        .update(contentFlagsTable)
        .set({
          status: "resolved",
          resolved: true,
          resolvedAt: new Date(),
          adminNote: trimmed || "Account reactivated",
        })
        .where(
          and(
            eq(contentFlagsTable.userId, id),
            eq(contentFlagsTable.kind, "admin_action"),
            eq(contentFlagsTable.status, "banned"),
          ),
        );
    }
    await tx.insert(auditLogsTable).values({
      id: randomId("aud"),
      userId: adminRef,
      userName: adminLabel,
      action: `user.${action}`,
      target: target.email,
      meta: { reason: trimmed || null },
    });
  });

  res.json({ ok: true });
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
  // Phone uniqueness — same rule as patient registration. We compare on
  // a normalized form so formatting differences ("+20 100..." vs
  // "+20100...") don't slip past the check.
  let normalizedPhone: string | null = null;
  if (phone && String(phone).trim()) {
    normalizedPhone = normalizePhone(String(phone));
    const phoneDupes = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.phone, normalizedPhone))
      .limit(1);
    if (phoneDupes.length) {
      return res.status(409).json({ error: "Phone number already registered" });
    }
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
        phone: normalizedPhone,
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
