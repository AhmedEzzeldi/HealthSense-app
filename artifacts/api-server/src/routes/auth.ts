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

router.post("/google", async (req, res) => {
  const { token } = req.body || {};
  if (!token) return res.status(400).json({ error: "Missing token" });
  try {
    const r = await fetch(
      `https://www.googleapis.com/oauth2/v3/userinfo?access_token=${encodeURIComponent(
        String(token),
      )}`,
    );
    if (!r.ok) return res.status(401).json({ error: "Invalid Google token" });
    const profile = (await r.json()) as {
      email?: string;
      name?: string;
      sub?: string;
      picture?: string;
    };
    const email = (profile.email || "").toLowerCase();
    if (!email) return res.status(400).json({ error: "Google profile has no email" });
    const existing = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, email))
      .limit(1);
    let user = existing[0];
    if (!user) {
      const id = randomId("usr");
      const inserted = await db
        .insert(usersTable)
        .values({
          id,
          name: profile.name || email.split("@")[0],
          email,
          passwordHash: "google:" + (profile.sub || randomId("g")),
          role: "patient",
          status: "active",
          phone: null,
          consentForHistory: true,
          consentForResearch: false,
        })
        .returning();
      user = inserted[0]!;
      await db.insert(auditLogsTable).values({
        id: randomId("aud"),
        userId: user.id,
        userName: user.name,
        action: "user.register.google",
        target: email,
        meta: {},
      });
    }
    if (user.status !== "active") {
      return res.status(403).json({ error: "Account is inactive" });
    }
    await db.insert(auditLogsTable).values({
      id: randomId("aud"),
      userId: user.id,
      userName: user.name,
      action: "user.login.google",
      target: email,
      meta: {},
    });
    res.json({ user: publicUser(user) });
  } catch (e) {
    console.error("[auth.google]", e);
    res.status(500).json({ error: "Google sign-in failed" });
  }
});

router.post("/register", async (req, res) => {
  const { name, email, password, phone, dateOfBirth, gender } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: "Name, email and password required" });
  }
  // Phone is now mandatory — required for password recovery via SMS OTP.
  if (!phone || !String(phone).trim()) {
    return res.status(400).json({ error: "Phone number is required" });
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
      dateOfBirth: dateOfBirth ? String(dateOfBirth) : null,
      gender: gender ? String(gender) : null,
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
  const { name, phone, dateOfBirth, gender, consentForHistory, consentForResearch } =
    req.body || {};
  const updated = await db
    .update(usersTable)
    .set({
      ...(name !== undefined ? { name: String(name) } : {}),
      ...(phone !== undefined ? { phone: phone ? String(phone) : null } : {}),
      ...(dateOfBirth !== undefined
        ? { dateOfBirth: dateOfBirth ? String(dateOfBirth) : null }
        : {}),
      ...(gender !== undefined ? { gender: gender ? String(gender) : null } : {}),
      ...(consentForHistory !== undefined ? { consentForHistory: !!consentForHistory } : {}),
      ...(consentForResearch !== undefined ? { consentForResearch: !!consentForResearch } : {}),
    })
    .where(eq(usersTable.id, id))
    .returning();
  if (!updated.length) return res.status(404).json({ error: "User not found" });
  res.json({ user: publicUser(updated[0]!) });
});

// =====================================================================
// FORGOT PASSWORD — phone OTP flow (DEMO MODE)
// ---------------------------------------------------------------------
// In demo mode the 6-digit code is returned in the JSON response so the
// mobile UI can display it on-screen (no real SMS provider configured).
// In production, replace `demoCode` exposure with an SMS dispatch call
// (e.g. Twilio) and remove the code from the response payload.
// All state is held in-memory keyed by requestId with a 10-minute TTL.
// =====================================================================
interface ResetEntry {
  userId: string;
  phone: string;
  code: string;
  expiresAt: number;
  attempts: number;
  verified: boolean;
}
const RESET_TTL_MS = 10 * 60 * 1000;
const resetStore = new Map<string, ResetEntry>();

// Simple per-key rate limit (in-memory sliding window) — used to throttle
// /forgot-password/request by both IP and normalized phone so an attacker
// can't spam either to enumerate accounts or burn through SMS quota in a
// real deployment.
const RATE_WINDOW_MS = 60 * 1000;
const RATE_MAX = 3; // 3 requests per minute per key
const rateBuckets = new Map<string, number[]>();
function isRateLimited(key: string): boolean {
  const now = Date.now();
  const bucket = (rateBuckets.get(key) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (bucket.length >= RATE_MAX) {
    rateBuckets.set(key, bucket);
    return true;
  }
  bucket.push(now);
  rateBuckets.set(key, bucket);
  return false;
}

function pruneResetStore(): void {
  const now = Date.now();
  for (const [k, v] of resetStore) if (v.expiresAt < now) resetStore.delete(k);
}

function normalizePhone(p: string): string {
  return String(p).replace(/[\s\-()]/g, "");
}

router.post("/forgot-password/request", async (req, res) => {
  pruneResetStore();
  const { phone } = req.body || {};
  if (!phone) return res.status(400).json({ error: "Phone number required" });
  const normalized = normalizePhone(phone);

  // Throttle on both IP and phone — either dimension blocks, so a single
  // attacker IP can't enumerate many phones, and a single phone can't be
  // bombarded from many IPs.
  const ip = (req.ip || req.socket.remoteAddress || "unknown").toString();
  if (isRateLimited(`ip:${ip}`) || isRateLimited(`phone:${normalized}`)) {
    return res.status(429).json({ error: "Too many requests. Please wait a minute." });
  }

  // Look up user by phone (last-N-digits match to tolerate country-code
  // formatting differences).
  const all = await db.select().from(usersTable);
  const matched = all.find((u) => {
    if (!u.phone) return false;
    const stored = normalizePhone(u.phone);
    if (stored === normalized) return true;
    const a = stored.replace(/^\+?\d{1,3}/, "");
    const b = normalized.replace(/^\+?\d{1,3}/, "");
    return a.length >= 7 && a === b;
  });

  // Always return the SAME response shape regardless of whether a user
  // matched, to prevent account enumeration. In demo mode we always
  // surface a 6-digit code; if no user matched it's a decoy that simply
  // won't verify (the requestId has no entry in resetStore).
  const requestId = randomId("rst");
  const code = String(Math.floor(100000 + Math.random() * 900000));
  if (matched) {
    resetStore.set(requestId, {
      userId: matched.id,
      phone: normalized,
      code,
      expiresAt: Date.now() + RESET_TTL_MS,
      attempts: 0,
      verified: false,
    });
    req.log.info({ requestId, userId: matched.id }, "[forgot-password] code issued (demo)");
  } else {
    req.log.info({ requestId, normalized }, "[forgot-password] decoy code issued (no match)");
  }
  res.json({
    requestId,
    // DEMO ONLY — remove when wiring real SMS. Returned unconditionally so
    // the response shape doesn't reveal whether the phone is registered.
    demoCode: code,
    ttlSeconds: Math.floor(RESET_TTL_MS / 1000),
  });
});

router.post("/forgot-password/verify", async (req, res) => {
  pruneResetStore();
  const { requestId, code } = req.body || {};
  if (!requestId || !code) {
    return res.status(400).json({ error: "Request ID and code required" });
  }
  const entry = resetStore.get(String(requestId));
  if (!entry) return res.status(400).json({ error: "Code expired or invalid" });
  entry.attempts += 1;
  if (entry.attempts > 5) {
    resetStore.delete(String(requestId));
    return res.status(429).json({ error: "Too many attempts. Start over." });
  }
  if (entry.code !== String(code).trim()) {
    return res.status(400).json({ error: "Incorrect code" });
  }
  entry.verified = true;
  res.json({ ok: true });
});

router.post("/forgot-password/reset", async (req, res) => {
  pruneResetStore();
  const { requestId, code, newPassword } = req.body || {};
  if (!requestId || !code || !newPassword) {
    return res.status(400).json({ error: "Missing fields" });
  }
  const entry = resetStore.get(String(requestId));
  if (!entry) return res.status(400).json({ error: "Reset session expired" });
  if (!entry.verified || entry.code !== String(code).trim()) {
    return res.status(400).json({ error: "Code not verified" });
  }
  if (String(newPassword).length < 8) {
    return res.status(400).json({ error: "Password must be at least 8 characters" });
  }
  const updated = await db
    .update(usersTable)
    .set({ passwordHash: String(newPassword) })
    .where(eq(usersTable.id, entry.userId))
    .returning();
  if (!updated.length) return res.status(404).json({ error: "User not found" });
  resetStore.delete(String(requestId));
  await db.insert(auditLogsTable).values({
    id: randomId("aud"),
    userId: entry.userId,
    userName: updated[0]!.name,
    action: "user.password.reset",
    target: updated[0]!.email,
    meta: {},
  });
  res.json({ ok: true });
});

export default router;
