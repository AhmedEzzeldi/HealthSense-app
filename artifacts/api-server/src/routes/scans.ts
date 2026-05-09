import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import {
  db,
  scanRecommendationsTable,
  historyRecordsTable,
  type ScanItem,
} from "@workspace/db";
import { randomId } from "../lib/id";

const router: IRouter = Router();

// Heuristic mapping from disease/category to suggested scans/tests.
const DISEASE_TO_SCANS: Array<{ match: RegExp; items: ScanItem[] }> = [
  {
    match: /pneumonia|bronchitis|asthma|covid|tuberculosis|respiratory/i,
    items: [
      { name: "Chest X-Ray", reason: "Visualise lungs and airway", urgency: "soon" },
      { name: "CBC (Complete Blood Count)", reason: "Check for infection markers", urgency: "soon" },
      { name: "Pulse oximetry / SpO₂", reason: "Assess oxygen saturation", urgency: "urgent" },
    ],
  },
  {
    match: /heart|cardiac|angina|arrhythmia|myocardial/i,
    items: [
      { name: "ECG (Electrocardiogram)", reason: "Heart rhythm assessment", urgency: "urgent" },
      { name: "Cardiac enzymes (Troponin)", reason: "Rule out heart attack", urgency: "urgent" },
      { name: "Echocardiogram", reason: "Heart structure & function", urgency: "soon" },
    ],
  },
  {
    match: /diabetes|hyperglycemia|hypoglycemia/i,
    items: [
      { name: "Fasting blood glucose", reason: "Baseline glucose level", urgency: "soon" },
      { name: "HbA1c", reason: "3-month average glucose control", urgency: "routine" },
    ],
  },
  {
    match: /migraine|headache|stroke|neurological/i,
    items: [
      { name: "Brain MRI", reason: "Rule out structural cause", urgency: "soon" },
      { name: "Blood pressure check", reason: "Hypertension can trigger headaches", urgency: "routine" },
    ],
  },
  {
    match: /psych|depress|anxiety|panic|bipolar|mental/i,
    items: [
      { name: "PHQ-9 questionnaire", reason: "Standard depression screening", urgency: "routine" },
      { name: "GAD-7 questionnaire", reason: "Generalised anxiety screening", urgency: "routine" },
      { name: "Thyroid function (TSH)", reason: "Rule out thyroid as mood cause", urgency: "routine" },
    ],
  },
  {
    match: /allergy|allergic|rhinitis|eczema|dermatitis/i,
    items: [
      { name: "IgE allergy panel", reason: "Identify common allergens", urgency: "routine" },
    ],
  },
  {
    match: /uti|urinary|kidney|renal/i,
    items: [
      { name: "Urinalysis", reason: "Detect infection or blood", urgency: "soon" },
      { name: "Kidney function (Creatinine, eGFR)", reason: "Assess kidney health", urgency: "routine" },
    ],
  },
  {
    match: /gastritis|gastric|reflux|stomach|gerd/i,
    items: [
      { name: "H. pylori test", reason: "Common cause of gastritis", urgency: "routine" },
      { name: "Upper endoscopy", reason: "Visualise stomach lining", urgency: "soon" },
    ],
  },
];

function pickScansFor(diseases: { disease: string }[]): ScanItem[] {
  const seen = new Set<string>();
  const out: ScanItem[] = [];
  for (const d of diseases) {
    for (const m of DISEASE_TO_SCANS) {
      if (m.match.test(d.disease)) {
        for (const it of m.items) {
          const key = it.name.toLowerCase();
          if (!seen.has(key)) {
            seen.add(key);
            out.push(it);
          }
        }
      }
    }
  }
  if (out.length === 0) {
    out.push({
      name: "General physical exam",
      reason: "Baseline assessment by your physician",
      urgency: "routine",
    });
  }
  return out;
}

// Get or auto-generate scan recommendations for a history record
router.get("/by-record/:historyRecordId", async (req, res) => {
  const { historyRecordId } = req.params;
  const existing = await db
    .select()
    .from(scanRecommendationsTable)
    .where(eq(scanRecommendationsTable.historyRecordId, historyRecordId))
    .limit(1);
  if (existing.length) return res.json({ recommendation: existing[0] });

  const recRows = await db
    .select()
    .from(historyRecordsTable)
    .where(eq(historyRecordsTable.id, historyRecordId))
    .limit(1);
  if (!recRows.length) return res.status(404).json({ error: "Record not found" });
  const items = pickScansFor(recRows[0]!.results);
  const id = randomId("scn");
  const inserted = await db
    .insert(scanRecommendationsTable)
    .values({ id, historyRecordId, items })
    .returning();
  res.json({ recommendation: inserted[0] });
});

export default router;
