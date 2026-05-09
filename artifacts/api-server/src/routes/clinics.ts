import { Router, type IRouter } from "express";
import { and, asc, eq } from "drizzle-orm";
import {
  db,
  clinicsTable,
  doctorsTable,
  hospitalsTable,
  usersTable,
  auditLogsTable,
} from "@workspace/db";
import { randomId } from "../lib/id";

const router: IRouter = Router();

// List clinics for a hospital, joined with doctor info
router.get("/by-hospital/:hospitalId", async (req, res) => {
  const { hospitalId } = req.params;
  const rows = await db
    .select({
      clinic: clinicsTable,
      doctor: doctorsTable,
      doctorUser: usersTable,
    })
    .from(clinicsTable)
    .leftJoin(doctorsTable, eq(doctorsTable.id, clinicsTable.doctorId))
    .leftJoin(usersTable, eq(usersTable.id, doctorsTable.userId))
    .where(eq(clinicsTable.hospitalId, hospitalId))
    .orderBy(asc(clinicsTable.name));
  const clinics = rows.map((r) => ({
    ...r.clinic,
    doctorName: r.doctorUser?.name ?? null,
    doctorBio: r.doctor?.bio ?? null,
    doctorSpecialty: r.doctor?.specialty ?? null,
  }));
  res.json({ clinics });
});

router.get("/:id", async (req, res) => {
  const rows = await db
    .select({ clinic: clinicsTable, doctor: doctorsTable, doctorUser: usersTable })
    .from(clinicsTable)
    .leftJoin(doctorsTable, eq(doctorsTable.id, clinicsTable.doctorId))
    .leftJoin(usersTable, eq(usersTable.id, doctorsTable.userId))
    .where(eq(clinicsTable.id, req.params.id))
    .limit(1);
  if (!rows.length) return res.status(404).json({ error: "Clinic not found" });
  const r = rows[0]!;
  res.json({
    clinic: {
      ...r.clinic,
      doctorName: r.doctorUser?.name ?? null,
      doctorBio: r.doctor?.bio ?? null,
      doctorSpecialty: r.doctor?.specialty ?? null,
    },
  });
});

// Create clinic + auto-create doctor user account
router.post("/", async (req, res) => {
  const {
    hospitalId,
    specialty,
    name,
    description,
    schedule,
    appointmentDurationMinutes,
    fee,
    doctorName,
    doctorEmail,
    doctorPassword,
    doctorBio,
    actorId,
    actorName,
  } = req.body || {};
  if (!hospitalId || !specialty || !name || !schedule) {
    return res
      .status(400)
      .json({ error: "hospitalId, specialty, name, schedule required" });
  }
  if (!doctorName || !doctorEmail || !doctorPassword) {
    return res
      .status(400)
      .json({ error: "doctorName, doctorEmail, doctorPassword required" });
  }
  const hospital = await db
    .select()
    .from(hospitalsTable)
    .where(eq(hospitalsTable.id, hospitalId))
    .limit(1);
  if (!hospital.length) return res.status(404).json({ error: "Hospital not found" });

  const lowerEmail = String(doctorEmail).toLowerCase();
  const existing = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, lowerEmail))
    .limit(1);
  if (existing.length) {
    return res.status(409).json({ error: "Doctor email already in use" });
  }

  const userId = randomId("usr");
  await db.insert(usersTable).values({
    id: userId,
    name: String(doctorName),
    email: lowerEmail,
    passwordHash: String(doctorPassword),
    role: "doctor",
    status: "active",
    consentForHistory: true,
    consentForResearch: false,
  });
  const doctorId = randomId("doc");
  await db.insert(doctorsTable).values({
    id: doctorId,
    userId,
    hospitalId,
    specialty: String(specialty),
    bio: doctorBio ? String(doctorBio) : null,
  });
  const clinicId = randomId("cli");
  const inserted = await db
    .insert(clinicsTable)
    .values({
      id: clinicId,
      hospitalId,
      doctorId,
      specialty: String(specialty),
      name: String(name),
      description: description ? String(description) : null,
      schedule,
      appointmentDurationMinutes: Number(appointmentDurationMinutes) || 30,
      fee: Number(fee) || 0,
    })
    .returning();
  await db.insert(auditLogsTable).values({
    id: randomId("aud"),
    userId: actorId || null,
    userName: actorName || "Admin",
    action: "clinic.create",
    target: name,
    meta: { hospitalId, doctorEmail: lowerEmail },
  });
  res.status(201).json({ clinic: inserted[0], doctorId, userId });
});

router.delete("/:id", async (req, res) => {
  const { id } = req.params;
  const { actorId, actorName } = req.body || {};
  const deleted = await db.delete(clinicsTable).where(eq(clinicsTable.id, id)).returning();
  if (!deleted.length) return res.status(404).json({ error: "Not found" });
  await db.insert(auditLogsTable).values({
    id: randomId("aud"),
    userId: actorId || null,
    userName: actorName || "Admin",
    action: "clinic.delete",
    target: deleted[0]!.name,
    meta: {},
  });
  res.json({ success: true });
});

export default router;
