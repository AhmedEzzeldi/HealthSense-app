import { Router, type IRouter } from "express";
import { and, asc, eq, gte } from "drizzle-orm";
import {
  db,
  appointmentsTable,
  clinicsTable,
  doctorsTable,
  hospitalsTable,
  usersTable,
  historyRecordsTable,
  auditLogsTable,
} from "@workspace/db";
import { randomId } from "../lib/id";

const router: IRouter = Router();

const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;

function withinSchedule(
  schedule: Record<string, { open: string; close: string; closed?: boolean }>,
  date: Date,
  durationMinutes: number,
): boolean {
  const day = DAY_KEYS[date.getUTCDay()]!;
  const slot = schedule[day];
  if (!slot || slot.closed) return false;
  const [oh, om] = slot.open.split(":").map(Number);
  const [ch, cm] = slot.close.split(":").map(Number);
  const startMin = date.getUTCHours() * 60 + date.getUTCMinutes();
  const endMin = startMin + durationMinutes;
  const openMin = oh! * 60 + om!;
  const closeMin = ch! * 60 + cm!;
  return startMin >= openMin && endMin <= closeMin;
}

// Patient: book appointment
router.post("/", async (req, res) => {
  const { patientId, clinicId, startsAt, notes } = req.body || {};
  if (!patientId || !clinicId || !startsAt) {
    return res.status(400).json({ error: "patientId, clinicId, startsAt required" });
  }
  const clinicRows = await db
    .select()
    .from(clinicsTable)
    .where(eq(clinicsTable.id, clinicId))
    .limit(1);
  if (!clinicRows.length) return res.status(404).json({ error: "Clinic not found" });
  const clinic = clinicRows[0]!;
  if (!clinic.doctorId) {
    return res.status(400).json({ error: "Clinic has no doctor assigned" });
  }
  const start = new Date(startsAt);
  if (Number.isNaN(start.getTime())) {
    return res.status(400).json({ error: "Invalid startsAt" });
  }
  if (!withinSchedule(clinic.schedule as any, start, clinic.appointmentDurationMinutes)) {
    return res.status(400).json({ error: "Slot is outside the clinic's timetable" });
  }
  // Conflict check: same clinic + overlapping time
  const sameDay = await db
    .select()
    .from(appointmentsTable)
    .where(
      and(
        eq(appointmentsTable.clinicId, clinicId),
        eq(appointmentsTable.status, "booked"),
      ),
    );
  const newEnd = start.getTime() + clinic.appointmentDurationMinutes * 60_000;
  for (const a of sameDay) {
    const aStart = new Date(a.startsAt).getTime();
    const aEnd = aStart + a.durationMinutes * 60_000;
    if (start.getTime() < aEnd && newEnd > aStart) {
      return res.status(409).json({ error: "Slot already booked" });
    }
  }
  const id = randomId("apt");
  const qrToken = randomId("qr") + randomId("qr");
  const inserted = await db
    .insert(appointmentsTable)
    .values({
      id,
      patientId: String(patientId),
      doctorId: clinic.doctorId,
      clinicId: clinic.id,
      hospitalId: clinic.hospitalId,
      startsAt: start,
      durationMinutes: clinic.appointmentDurationMinutes,
      status: "booked",
      notes: notes ? String(notes) : null,
      qrToken,
    })
    .returning();
  await db.insert(auditLogsTable).values({
    id: randomId("aud"),
    userId: String(patientId),
    userName: null,
    action: "appointment.book",
    target: clinic.name,
    meta: { clinicId, startsAt },
  });
  res.status(201).json({ appointment: inserted[0] });
});

// Booked slots for a clinic on a given date (so the UI can grey out taken slots)
router.get("/clinic/:clinicId/booked", async (req, res) => {
  const { clinicId } = req.params;
  const since = req.query.since ? new Date(String(req.query.since)) : new Date();
  const rows = await db
    .select({
      startsAt: appointmentsTable.startsAt,
      durationMinutes: appointmentsTable.durationMinutes,
    })
    .from(appointmentsTable)
    .where(
      and(
        eq(appointmentsTable.clinicId, clinicId),
        eq(appointmentsTable.status, "booked"),
        gte(appointmentsTable.startsAt, since),
      ),
    );
  res.json({ booked: rows });
});

// Patient's appointments
router.get("/patient/:patientId", async (req, res) => {
  const { patientId } = req.params;
  const rows = await db
    .select({
      apt: appointmentsTable,
      clinic: clinicsTable,
      hospital: hospitalsTable,
      doctor: doctorsTable,
      doctorUser: usersTable,
    })
    .from(appointmentsTable)
    .leftJoin(clinicsTable, eq(clinicsTable.id, appointmentsTable.clinicId))
    .leftJoin(hospitalsTable, eq(hospitalsTable.id, appointmentsTable.hospitalId))
    .leftJoin(doctorsTable, eq(doctorsTable.id, appointmentsTable.doctorId))
    .leftJoin(usersTable, eq(usersTable.id, doctorsTable.userId))
    .where(eq(appointmentsTable.patientId, patientId))
    .orderBy(asc(appointmentsTable.startsAt));
  res.json({
    appointments: rows.map((r) => ({
      ...r.apt,
      clinicName: r.clinic?.name ?? null,
      hospitalName: r.hospital?.name ?? null,
      hospitalAddress: r.hospital?.address ?? null,
      doctorName: r.doctorUser?.name ?? null,
    })),
  });
});

// Doctor's appointments (by doctor id)
router.get("/doctor/by-user/:userId", async (req, res) => {
  const { userId } = req.params;
  const docRows = await db
    .select()
    .from(doctorsTable)
    .where(eq(doctorsTable.userId, userId))
    .limit(1);
  if (!docRows.length) return res.json({ doctor: null, appointments: [] });
  const doc = docRows[0]!;
  const rows = await db
    .select({
      apt: appointmentsTable,
      patient: usersTable,
      clinic: clinicsTable,
    })
    .from(appointmentsTable)
    .leftJoin(usersTable, eq(usersTable.id, appointmentsTable.patientId))
    .leftJoin(clinicsTable, eq(clinicsTable.id, appointmentsTable.clinicId))
    .where(eq(appointmentsTable.doctorId, doc.id))
    .orderBy(asc(appointmentsTable.startsAt));
  res.json({
    doctor: doc,
    appointments: rows.map((r) => {
      const { passwordHash: _ph, ...patient } = r.patient ?? ({} as any);
      return {
        ...r.apt,
        patient,
        clinicName: r.clinic?.name ?? null,
      };
    }),
  });
});

// Doctor: get patient diagnosis history
router.get("/doctor/patient/:patientId/history", async (req, res) => {
  const { patientId } = req.params;
  const userRows = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, patientId))
    .limit(1);
  if (!userRows.length) return res.status(404).json({ error: "Patient not found" });
  const { passwordHash: _ph, ...patient } = userRows[0]!;
  const records = await db
    .select()
    .from(historyRecordsTable)
    .where(eq(historyRecordsTable.userId, patientId))
    .orderBy(asc(historyRecordsTable.createdAt));
  res.json({ patient, records });
});

// Patient: clear all cancelled + past appointments (keeps upcoming booked ones)
router.delete("/patient/:patientId/clear", async (req, res) => {
  const { patientId } = req.params;
  const actorId = String(req.query.actorId || (req.body && req.body.actorId) || "");
  if (!actorId) return res.status(400).json({ error: "actorId required" });
  if (actorId !== patientId) return res.status(403).json({ error: "Forbidden" });
  const all = await db
    .select()
    .from(appointmentsTable)
    .where(eq(appointmentsTable.patientId, patientId));
  const now = Date.now();
  const toDelete = all.filter(
    (a) => a.status !== "booked" || new Date(a.startsAt).getTime() < now,
  );
  for (const a of toDelete) {
    await db.delete(appointmentsTable).where(eq(appointmentsTable.id, a.id));
  }
  await db.insert(auditLogsTable).values({
    id: randomId("aud"),
    userId: patientId,
    userName: null,
    action: "appointment.clear",
    target: patientId,
    meta: { count: toDelete.length },
  });
  res.json({ success: true, deleted: toDelete.length });
});

// Patient: delete a single appointment (must be cancelled or in the past)
router.delete("/:id", async (req, res) => {
  const { id } = req.params;
  const actorId = String(req.query.actorId || (req.body && req.body.actorId) || "");
  if (!actorId) return res.status(400).json({ error: "actorId required" });
  const rows = await db
    .select()
    .from(appointmentsTable)
    .where(eq(appointmentsTable.id, id))
    .limit(1);
  if (!rows.length) return res.status(404).json({ error: "Not found" });
  const apt = rows[0]!;
  if (apt.patientId !== actorId) {
    return res.status(403).json({ error: "Forbidden" });
  }
  const isPast = new Date(apt.startsAt).getTime() < Date.now();
  if (apt.status === "booked" && !isPast) {
    return res
      .status(400)
      .json({ error: "Cancel the appointment before deleting it" });
  }
  await db.delete(appointmentsTable).where(eq(appointmentsTable.id, id));
  await db.insert(auditLogsTable).values({
    id: randomId("aud"),
    userId: actorId || null,
    userName: null,
    action: "appointment.delete",
    target: id,
    meta: {},
  });
  res.json({ success: true });
});

router.patch("/:id/cancel", async (req, res) => {
  const { id } = req.params;
  const { actorId, actorName } = req.body || {};
  const updated = await db
    .update(appointmentsTable)
    .set({ status: "cancelled" })
    .where(eq(appointmentsTable.id, id))
    .returning();
  if (!updated.length) return res.status(404).json({ error: "Not found" });
  await db.insert(auditLogsTable).values({
    id: randomId("aud"),
    userId: actorId || null,
    userName: actorName || null,
    action: "appointment.cancel",
    target: id,
    meta: {},
  });
  res.json({ appointment: updated[0] });
});

export default router;
