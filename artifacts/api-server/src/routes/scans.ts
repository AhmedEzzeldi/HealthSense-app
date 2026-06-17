import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import {
  db,
  scanRecommendationsTable,
  historyRecordsTable,
  diseasesTable,
  type ScanItem,
  type Disease,
} from "@workspace/db";
import { randomId } from "../lib/id";

const router: IRouter = Router();

export interface DiseaseDetail {
  disease: string;
  category: string | null;
  icdCategoryCode: string | null;
  icdSpecificCode: string | null;
  doctor: string | null;
  bodyPart: string | null;
}

// Heuristic fallback mapping for diseases NOT present in the clinical dataset.
// Keeps the card useful and scalable for any disease the AI model may return.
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

function heuristicScansFor(disease: string): ScanItem[] {
  const seen = new Set<string>();
  const out: ScanItem[] = [];
  for (const m of DISEASE_TO_SCANS) {
    if (m.match.test(disease)) {
      for (const it of m.items) {
        const key = it.name.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          out.push(it);
        }
      }
    }
  }
  return out;
}

// Look up a predicted disease in the clinical dataset.
// Exact (case-insensitive) match first, then a contained-name match.
async function lookupDisease(name: string): Promise<Disease | null> {
  const norm = name.trim();
  if (!norm) return null;
  const exact = await db
    .select()
    .from(diseasesTable)
    .where(sql`lower(${diseasesTable.name}) = lower(${norm})`)
    .limit(1);
  if (exact.length) return exact[0]!;
  const like = await db
    .select()
    .from(diseasesTable)
    .where(
      sql`lower(${diseasesTable.name}) like lower(${`%${norm}%`}) or lower(${norm}) like '%' || lower(${diseasesTable.name}) || '%'`,
    )
    .orderBy(sql`length(${diseasesTable.name})`)
    .limit(1);
  return like.length ? like[0]! : null;
}

async function buildRecommendation(
  diseaseNames: string[],
): Promise<{ items: ScanItem[]; details: DiseaseDetail[] }> {
  const seen = new Set<string>();
  const items: ScanItem[] = [];
  const details: DiseaseDetail[] = [];
  const detailSeen = new Set<string>();

  for (const name of diseaseNames) {
    const match = await lookupDisease(name);
    if (match && match.recommendedTests && match.recommendedTests.length) {
      // Real, disease-specific tests from the clinical dataset.
      for (const test of match.recommendedTests) {
        const key = test.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          items.push({
            name: test,
            reason: `Recommended for ${match.name}`,
            urgency: "routine",
          });
        }
      }
      const dkey = match.name.toLowerCase();
      if (!detailSeen.has(dkey)) {
        detailSeen.add(dkey);
        details.push({
          disease: match.name,
          category: match.category,
          icdCategoryCode: match.icdCategoryCode,
          icdSpecificCode: match.icdSpecificCode,
          doctor: match.doctor,
          bodyPart: match.bodyPart,
        });
      }
    } else {
      // Not in dataset → fall back to heuristic tests for this disease.
      for (const it of heuristicScansFor(name)) {
        const key = it.name.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          items.push(it);
        }
      }
    }
  }

  if (items.length === 0) {
    items.push({
      name: "General physical exam",
      reason: "Baseline assessment by your physician",
      urgency: "routine",
    });
  }
  return { items, details };
}

// Get or auto-generate scan recommendations for a history record
router.get("/by-record/:historyRecordId", async (req, res) => {
  const { historyRecordId } = req.params;

  const recRows = await db
    .select()
    .from(historyRecordsTable)
    .where(eq(historyRecordsTable.id, historyRecordId))
    .limit(1);
  if (!recRows.length) return res.status(404).json({ error: "Record not found" });

  const diseaseNames = recRows[0]!.results.map((r) => r.disease);
  const built = await buildRecommendation(diseaseNames);

  const existing = await db
    .select()
    .from(scanRecommendationsTable)
    .where(eq(scanRecommendationsTable.historyRecordId, historyRecordId))
    .limit(1);
  if (existing.length) {
    // Keep cached items in sync with the current clinical dataset.
    const updated = await db
      .update(scanRecommendationsTable)
      .set({ items: built.items })
      .where(eq(scanRecommendationsTable.id, existing[0]!.id))
      .returning();
    return res.json({
      recommendation: updated[0],
      diseaseDetails: built.details,
    });
  }

  const id = randomId("scn");
  const inserted = await db
    .insert(scanRecommendationsTable)
    .values({ id, historyRecordId, items: built.items })
    .returning();
  res.json({ recommendation: inserted[0], diseaseDetails: built.details });
});

export default router;
