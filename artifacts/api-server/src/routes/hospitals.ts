import { Router, type IRouter } from "express";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import {
  db,
  hospitalsTable,
  hospitalReviewsTable,
  auditLogsTable,
} from "@workspace/db";
import { randomId } from "../lib/id";

const router: IRouter = Router();

router.get("/", async (_req, res) => {
  const list = await db.select().from(hospitalsTable).orderBy(asc(hospitalsTable.name));
  // Aggregate review counts/avg
  const stats = await db
    .select({
      hospitalId: hospitalReviewsTable.hospitalId,
      avgRating: sql<number>`avg(${hospitalReviewsTable.rating})::float`,
      reviewCount: sql<number>`count(*)::int`,
    })
    .from(hospitalReviewsTable)
    .groupBy(hospitalReviewsTable.hospitalId);
  const byId = new Map(stats.map((s) => [s.hospitalId, s]));
  const enriched = list.map((h) => {
    const s = byId.get(h.id);
    return {
      ...h,
      avgRating: s?.avgRating ?? null,
      reviewCount: s?.reviewCount ?? 0,
    };
  });
  res.json({ hospitals: enriched });
});

router.get("/:id", async (req, res) => {
  const rows = await db
    .select()
    .from(hospitalsTable)
    .where(eq(hospitalsTable.id, req.params.id))
    .limit(1);
  if (!rows.length) return res.status(404).json({ error: "Hospital not found" });
  const reviews = await db
    .select()
    .from(hospitalReviewsTable)
    .where(eq(hospitalReviewsTable.hospitalId, req.params.id))
    .orderBy(desc(hospitalReviewsTable.createdAt));
  const avg =
    reviews.length > 0
      ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
      : null;
  res.json({
    hospital: { ...rows[0]!, avgRating: avg, reviewCount: reviews.length },
    reviews,
  });
});

router.post("/:id/reviews", async (req, res) => {
  const { id } = req.params;
  const { userId, userName, rating, comment } = req.body || {};
  if (!userId || !userName || typeof rating !== "number") {
    return res.status(400).json({ error: "userId, userName, rating required" });
  }
  if (rating < 1 || rating > 5) {
    return res.status(400).json({ error: "rating must be 1-5" });
  }
  const hospitalExists = await db
    .select({ id: hospitalsTable.id })
    .from(hospitalsTable)
    .where(eq(hospitalsTable.id, id))
    .limit(1);
  if (!hospitalExists.length)
    return res.status(404).json({ error: "Hospital not found" });

  // One review per user per hospital — replace existing
  await db
    .delete(hospitalReviewsTable)
    .where(
      and(
        eq(hospitalReviewsTable.hospitalId, id),
        eq(hospitalReviewsTable.userId, String(userId)),
      ),
    );
  const reviewId = randomId("rev");
  const inserted = await db
    .insert(hospitalReviewsTable)
    .values({
      id: reviewId,
      hospitalId: id,
      userId: String(userId),
      userName: String(userName),
      rating: Math.round(rating),
      comment: comment ? String(comment) : null,
    })
    .returning();
  await db.insert(auditLogsTable).values({
    id: randomId("aud"),
    userId: String(userId),
    userName: String(userName),
    action: "hospital.review",
    target: id,
    meta: { rating: Math.round(rating) },
  });
  res.status(201).json({ review: inserted[0] });
});

export default router;
