import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, userPreferencesTable, type UserPreferences } from "@workspace/db";

const router: IRouter = Router();

const DEFAULTS: Omit<UserPreferences, "userId" | "updatedAt"> = {
  theme: "system",
  fontSize: "medium",
  fontFamily: "default",
  colorBlindMode: "none",
  pushEnabled: true,
  pushToken: null,
  language: "en",
  screenReaderEnabled: false,
  hasCompletedTour: false,
};

router.get("/:userId", async (req, res) => {
  const { userId } = req.params;
  const rows = await db
    .select()
    .from(userPreferencesTable)
    .where(eq(userPreferencesTable.userId, userId))
    .limit(1);
  if (!rows.length) {
    return res.json({
      preferences: { userId, ...DEFAULTS, updatedAt: new Date().toISOString() },
    });
  }
  res.json({ preferences: rows[0] });
});

const upsertPreferences = async (
  req: import("express").Request<{ userId: string }>,
  res: import("express").Response,
) => {
  const { userId } = req.params;
  const body = req.body || {};
  const allowed: Partial<typeof DEFAULTS> = {};
  if (typeof body.theme === "string") allowed.theme = body.theme;
  if (typeof body.fontSize === "string") allowed.fontSize = body.fontSize;
  if (typeof body.fontFamily === "string") allowed.fontFamily = body.fontFamily;
  if (typeof body.colorBlindMode === "string")
    allowed.colorBlindMode = body.colorBlindMode;
  if (typeof body.pushEnabled === "boolean") allowed.pushEnabled = body.pushEnabled;
  if (body.pushToken === null || typeof body.pushToken === "string")
    allowed.pushToken = body.pushToken;
  if (typeof body.language === "string") allowed.language = body.language;
  if (typeof body.screenReaderEnabled === "boolean")
    allowed.screenReaderEnabled = body.screenReaderEnabled;
  if (typeof body.hasCompletedTour === "boolean")
    allowed.hasCompletedTour = body.hasCompletedTour;

  const existing = await db
    .select()
    .from(userPreferencesTable)
    .where(eq(userPreferencesTable.userId, userId))
    .limit(1);
  if (existing.length) {
    const updated = await db
      .update(userPreferencesTable)
      .set({ ...allowed, updatedAt: new Date() })
      .where(eq(userPreferencesTable.userId, userId))
      .returning();
    return res.json({ preferences: updated[0] });
  }
  const inserted = await db
    .insert(userPreferencesTable)
    .values({ userId, ...DEFAULTS, ...allowed })
    .returning();
  res.json({ preferences: inserted[0] });
}

router.put("/:userId", upsertPreferences);
router.patch("/:userId", upsertPreferences);

export default router;
