import { db, diseasesTable } from "@workspace/db";
import { sql } from "drizzle-orm";
import { logger } from "./logger";
import { randomId } from "./id";
import { CLINICAL_DISEASES } from "./clinicalDiseases";

// Inserts the clinical dataset diseases. Idempotent: existing diseases
// (matched by unique name) are left untouched.
export async function seedDiseasesIfMissing(): Promise<void> {
  try {
    const countRows = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(diseasesTable);
    const existing = countRows[0]?.count ?? 0;

    const values = CLINICAL_DISEASES.map((d) => ({
      id: randomId("dis"),
      name: d.name,
      category: d.category,
      icdCategoryCode: d.icdCategoryCode,
      icdSpecificCode: d.icdSpecificCode,
      doctor: d.doctor,
      bodyPart: d.bodyPart,
      recommendedTests: d.recommendedTests,
    }));

    await db
      .insert(diseasesTable)
      .values(values)
      .onConflictDoNothing({ target: diseasesTable.name });

    logger.info(
      { existingBefore: existing, seedCount: values.length },
      "Clinical diseases seed complete",
    );
  } catch (err) {
    logger.error({ err }, "Failed to seed clinical diseases");
  }
}
