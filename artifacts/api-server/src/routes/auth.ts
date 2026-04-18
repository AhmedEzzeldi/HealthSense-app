import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, usersTable, auditLogsTable, type User } from "@workspace/db";
import { randomId } from "../lib/id";

const router: IRouter = Router();

function publicUser(u: User) {
  // Strip password hash before returning
  const { passwordHash: _passwordHash, ...rest } = u;
  return rest;
}

router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }
  const rows = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, String(email).toLowerCase()))
    .limit(1);
  const user = rows[0];
  if (!user || user.passwordHash !== password) {
    return res.status(401).json({ error: "Invalid email or password" });
  }
  if (user.status !== "active") {
    return res.status(403).json({ error: "Account is inactive" });
  }
  await db.insert(auditLogsTable).values({
    id: randomId("aud"),
    userId: user.id,
    userName: user.name,
    action: "user.login",
    target: user.email,
    meta: {},
  });
  res.json({ user: publicUser(user) });
});

router.post("/register", async (req, res) => {
  const { name, email, password, phone } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: "Name, email and password required" });
  }
  const lowerEmail = String(email).toLowerCase();
  const existing = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, lowerEmail))
    .limit(1);
  if (existing.length) {
    return res.status(409).json({ error: "Email already registered" });
  }
  const id = randomId("usr");
  const newUserRows = await db
    .insert(usersTable)
    .values({
      id,
      name: String(name),
      email: lowerEmail,
      passwordHash: String(password),
      role: "patient",
      status: "active",
      phone: phone ? String(phone) : null,
      consentForHistory: true,
      consentForResearch: false,
    })
    .returning();
  const newUser = newUserRows[0]!;
  await db.insert(auditLogsTable).values({
    id: randomId("aud"),
    userId: id,
    userName: name,
    action: "user.register",
    target: lowerEmail,
    meta: {},
  });
  res.status(201).json({ user: publicUser(newUser) });
});

router.patch("/profile/:id", async (req, res) => {
  const { id } = req.params;
  const { name, phone, consentForHistory, consentForResearch } = req.body || {};
  const updated = await db
    .update(usersTable)
    .set({
      ...(name !== undefined ? { name: String(name) } : {}),
      ...(phone !== undefined ? { phone: phone ? String(phone) : null } : {}),
      ...(consentForHistory !== undefined ? { consentForHistory: !!consentForHistory } : {}),
      ...(consentForResearch !== undefined ? { consentForResearch: !!consentForResearch } : {}),
    })
    .where(eq(usersTable.id, id))
    .returning();
  if (!updated.length) return res.status(404).json({ error: "User not found" });
  res.json({ user: publicUser(updated[0]!) });
});

export default router;
