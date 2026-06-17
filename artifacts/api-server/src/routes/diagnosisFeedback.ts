import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import {
  db,
  diagnosisFeedbackTable,
  doctorsTable,
  usersTable,
  historyRecordsTable,
  auditLogsTable,
} from "@workspace/db";
import { randomId } from "../lib/id";

const router: IRouter = Router();

const ASSESSMENTS = ["correct", "incorrect", "partially"] as const;
type Assessment = (typeof ASSESSMENTS)[number];

// Doctor: submit (or update) feedback for a patient's analysis record.
router.post("/", async (req, res) => {
  const {
    historyRecordId,
    doctorUserId,
    assessment,
    correctedDiagnosis,
    note,
  } = req.body || {};

  if (!historyRecordId || !doctorUserId || !assessment) {
    return res
      .status(400)
      .json({ error: "historyRecordId, doctorUserId, assessment required" });
  }
  if (!ASSESSMENTS.includes(assessment as Assessment)) {
    return res.status(400).json({ error: "Invalid assessment" });
  }

  const docRows = await db
    .select()
    .from(doctorsTable)
    .where(eq(doctorsTable.userId, String(doctorUserId)))
    .limit(1);
  if (!docRows.length) {
    return res.status(403).json({ error: "Not a doctor" });
  }
  const doctor = docRows[0]!;

  const recRows = await db
    .select()
    .from(historyRecordsTable)
    .where(eq(historyRecordsTable.id, String(historyRecordId)))
    .limit(1);
  if (!recRows.length) {
    return res.status(404).json({ error: "Record not found" });
  }
  const record = recRows[0]!;
  const predictedDisease = record.results?.[0]?.disease ?? null;

  const values = {
    assessment: assessment as Assessment,
    predictedDisease,
    correctedDiagnosis: correctedDiagnosis ? String(correctedDiagnosis) : null,
    note: note ? String(note) : null,
    updatedAt: new Date(),
    // Re-open for admin triage whenever the doctor changes their feedback.
    adminStatus: "new" as const,
  };

  // One feedback row per (record, doctor): atomic upsert so a doctor can
  // revise without racing a duplicate insert. Relies on the unique index on
  // (historyRecordId, doctorId).
  const inserted = await db
    .insert(diagnosisFeedbackTable)
    .values({
      id: randomId("fb"),
      historyRecordId: record.id,
      patientId: record.userId,
      doctorId: doctor.id,
      doctorUserId: String(doctorUserId),
      ...values,
    })
    .onConflictDoUpdate({
      target: [
        diagnosisFeedbackTable.historyRecordId,
        diagnosisFeedbackTable.doctorId,
      ],
      set: values,
    })
    .returning();
  const row = inserted[0];

  await db.insert(auditLogsTable).values({
    id: randomId("aud"),
    userId: String(doctorUserId),
    userName: null,
    action: "FEEDBACK.submit",
    target: predictedDisease ?? record.id,
    meta: { assessment, historyRecordId: record.id },
  });

  res.status(201).json({ feedback: row });
});

// Doctor: existing feedback for a patient's records, keyed by record id.
router.get("/doctor/:doctorUserId/patient/:patientId", async (req, res) => {
  const { doctorUserId, patientId } = req.params;
  const docRows = await db
    .select()
    .from(doctorsTable)
    .where(eq(doctorsTable.userId, doctorUserId))
    .limit(1);
  if (!docRows.length) return res.json({ feedback: {} });
  const rows = await db
    .select()
    .from(diagnosisFeedbackTable)
    .where(
      and(
        eq(diagnosisFeedbackTable.doctorId, docRows[0]!.id),
        eq(diagnosisFeedbackTable.patientId, patientId),
      ),
    );
  const byRecord: Record<string, (typeof rows)[number]> = {};
  for (const r of rows) byRecord[r.historyRecordId] = r;
  res.json({ feedback: byRecord });
});

// Admin: list all feedback with doctor + patient names joined.
router.get("/admin", async (_req, res) => {
  const patient = usersTable;
  const rows = await db
    .select({
      fb: diagnosisFeedbackTable,
      doctor: doctorsTable,
      doctorUser: usersTable,
      patientName: patient.name,
    })
    .from(diagnosisFeedbackTable)
    .leftJoin(doctorsTable, eq(doctorsTable.id, diagnosisFeedbackTable.doctorId))
    .leftJoin(
      usersTable,
      eq(usersTable.id, diagnosisFeedbackTable.doctorUserId),
    )
    .orderBy(desc(diagnosisFeedbackTable.updatedAt));

  // Patient names need a separate lookup because usersTable is already joined
  // for the doctor. Resolve them in one batch.
  const patientIds = Array.from(new Set(rows.map((r) => r.fb.patientId)));
  const patientRows = patientIds.length
    ? await db.select().from(usersTable)
    : [];
  const patientNameById = new Map(patientRows.map((u) => [u.id, u.name]));

  res.json({
    feedback: rows.map((r) => ({
      ...r.fb,
      doctorName: r.doctorUser?.name ?? null,
      doctorSpecialty: r.doctor?.specialty ?? null,
      patientName: patientNameById.get(r.fb.patientId) ?? null,
    })),
  });
});

// Admin: triage a feedback item (reviewed / actioned) with an optional note.
router.patch("/:id/review", async (req, res) => {
  const { id } = req.params;
  const { adminStatus, adminNote, reviewedByName } = req.body || {};
  if (adminStatus && !["new", "reviewed", "actioned"].includes(adminStatus)) {
    return res.status(400).json({ error: "Invalid adminStatus" });
  }
  const updated = await db
    .update(diagnosisFeedbackTable)
    .set({
      adminStatus: adminStatus ?? "reviewed",
      adminNote: adminNote != null ? String(adminNote) : null,
      reviewedByName: reviewedByName ? String(reviewedByName) : null,
      reviewedAt: new Date(),
    })
    .where(eq(diagnosisFeedbackTable.id, id))
    .returning();
  if (!updated.length) return res.status(404).json({ error: "Not found" });
  res.json({ feedback: updated[0] });
});

export default router;
