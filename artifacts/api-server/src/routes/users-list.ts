import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable } from "@workspace/db";

const router: IRouter = Router();

// Lightweight directory used by mobile pickers (report target = patient,
// doctor target picker, etc.). Only returns id/name/email/role.
router.get("/list", async (req, res) => {
  const { role } = req.query;
  const rows = role
    ? await db.select().from(usersTable).where(eq(usersTable.role, String(role)))
    : await db.select().from(usersTable);
  res.json({
    users: rows.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
    })),
  });
});

export default router;
