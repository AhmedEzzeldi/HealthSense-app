import { Router, type IRouter } from "express";
import { and, eq, ne } from "drizzle-orm";
import {
  db,
  usersTable,
  auditLogsTable,
  contentFlagsTable,
  type User,
} from "@workspace/db";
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
    // Surface the userId so the client can offer the banned user a path to
    // file a review/appeal request without re-authenticating.
    return res.status(403).json({
      error: "Account is inactive",
      banned: true,
      userId: user.id,
      userName: user.name,
      email: user.email,
    });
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

// Re-validate a stored session against the database. The mobile app
// caches the user in AsyncStorage to keep them signed in across launches,
// but a banned-while-offline user must not silently keep accessing the
// app. The client calls this on boot and signs out if status !== active.
router.get("/me/:id", async (req, res) => {
  const rows = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, String(req.params.id)))
    .limit(1);
  const user = rows[0];
  if (!user) return res.status(404).json({ error: "User not found" });
  if (user.status !== "active") {
    return res.status(403).json({
      error: "Account is inactive",
      banned: true,
      userId: user.id,
      userName: user.name,
      email: user.email,
    });
  }
  res.json({ user: publicUser(user) });
});

// Banned users can file a review request asking an admin to re-examine
// their case. We re-validate credentials here (instead of trusting a
// stored userId) so randoms can't spam appeals on someone else's behalf.
//
// Anti-abuse:
//   - reject if there is already an OPEN ban_appeal for this user
//     (admin must act on the existing one before they can re-submit).
//   - per-IP rate limit (3/min) reuses the same in-memory window as the
//     forgot-password flow.
router.post("/appeal", async (req, res) => {
  const ip = (req.ip || req.socket.remoteAddress || "unknown").toString();
  if (isRateLimited(`appeal:ip:${ip}`)) {
    return res.status(429).json({ error: "Too many requests. Please wait a minute." });
  }
  const { email, password, message } = req.body || {};
  if (!email || !password || !message) {
    return res.status(400).json({ error: "Email, password and message are required" });
  }
  const trimmed = String(message).trim();
  if (trimmed.length < 10) {
    return res.status(400).json({ error: "Please describe your situation (10+ characters)." });
  }
  if (trimmed.length > 2000) {
    return res.status(400).json({ error: "Message too long" });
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
  if (user.status === "active") {
    return res.status(400).json({ error: "Your account is already active. Please sign in." });
  }
  if (isRateLimited(`appeal:user:${user.id}`)) {
    return res.status(429).json({ error: "Too many requests. Please wait a minute." });
  }
  // Block duplicate open appeals — the admin should resolve the existing
  // one before the user can submit a new one.
  const open = await db
    .select({ id: contentFlagsTable.id })
    .from(contentFlagsTable)
    .where(
      and(
        eq(contentFlagsTable.kind, "ban_appeal"),
        eq(contentFlagsTable.reporterId, user.id),
        eq(contentFlagsTable.status, "open"),
      ),
    )
    .limit(1);
  if (open.length) {
    return res
      .status(409)
      .json({ error: "You already have a pending review request." });
  }
  const isDoctor = user.role === "doctor";
  const flagId = randomId("flag");
  await db.insert(contentFlagsTable).values({
    id: flagId,
    userId: user.id,
    userName: user.name,
    reporterId: user.id,
    reporterName: user.name,
    reporterRole: isDoctor ? "doctor" : "patient",
    sessionId: null,
    reason: "ban_appeal",
    kind: "ban_appeal",
    // Reflect the appealing user's role so admin moderation queues
    // classify doctor appeals correctly.
    targetType: isDoctor ? "doctor" : "patient",
    targetId: user.id,
    targetName: user.name,
    content: trimmed,
    status: "open",
    resolved: false,
  });
  await db.insert(auditLogsTable).values({
    id: randomId("aud"),
    userId: user.id,
    userName: user.name,
    action: "user.ban.appeal",
    target: user.email,
    meta: { flagId },
  });
  res.status(201).json({ ok: true });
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

// Phone normalization shared by /register, /profile/:id, and the admin
// doctor-create route. We strip every character that isn't a digit or a
// leading "+", so "+20 100 123 4567", "+20-100-123-4567", and
// "+201001234567" all collapse to the same canonical form. This is what
// we both store in the DB and compare against for duplicate detection,
// so formatting differences can't slip past the uniqueness check.
export function normalizePhone(raw: unknown): string {
  const s = String(raw ?? "").trim();
  if (!s) return "";
  const hasPlus = s.startsWith("+");
  const digits = s.replace(/\D+/g, "");
  return hasPlus ? `+${digits}` : digits;
}

// Returns true if another user already owns this phone number. The
// optional `excludeUserId` lets the profile-update path ignore the
// user's own row so re-saving an unchanged number is a no-op success.
export async function isPhoneTaken(
  normalized: string,
  excludeUserId?: string,
): Promise<boolean> {
  if (!normalized) return false;
  const where = excludeUserId
    ? and(eq(usersTable.phone, normalized), ne(usersTable.id, excludeUserId))
    : eq(usersTable.phone, normalized);
  const rows = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(where)
    .limit(1);
  return rows.length > 0;
}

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
  const normalizedPhone = normalizePhone(phone);
  const existing = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.email, lowerEmail))
    .limit(1);
  if (existing.length) {
    return res.status(409).json({ error: "Email already registered" });
  }
  // Phone uniqueness — same number cannot back two accounts because the
  // forgot-password OTP flow keys on phone. We compare on a normalized
  // form (digits + leading "+"), so "+20 100 123 4567" collides with
  // "+201001234567". The user is asked to change the number to proceed.
  if (await isPhoneTaken(normalizedPhone)) {
    return res.status(409).json({ error: "Phone number already registered" });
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
      phone: normalizedPhone,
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
  // If the user is changing their phone number, enforce the same
  // uniqueness rule we apply at registration. Excluding their own row
  // means re-saving the unchanged value is always a no-op success.
  let phoneUpdate: { phone: string | null } | undefined;
  if (phone !== undefined) {
    const trimmed = phone ? String(phone).trim() : "";
    if (!trimmed) {
      return res.status(400).json({ error: "Phone number is required" });
    }
    const normalized = normalizePhone(trimmed);
    if (await isPhoneTaken(normalized, id)) {
      return res.status(409).json({ error: "Phone number already registered" });
    }
    phoneUpdate = { phone: normalized };
  }
  const updated = await db
    .update(usersTable)
    .set({
      ...(name !== undefined ? { name: String(name) } : {}),
      ...(phoneUpdate ?? {}),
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

router.post("/forgot-password/request", async (req, res) => {
  pruneResetStore();
  const { email } = req.body || {};
  if (!email || typeof email !== "string") {
    return res.status(400).json({ error: "Email address required" });
  }
  const normalizedEmail = email.trim().toLowerCase();

  // Throttle on both IP and email — either dimension blocks, so a single
  // attacker IP can't enumerate many emails, and a single email can't be
  // bombarded from many IPs.
  const ip = (req.ip || req.socket.remoteAddress || "unknown").toString();
  if (isRateLimited(`ip:${ip}`) || isRateLimited(`email:${normalizedEmail}`)) {
    return res.status(429).json({ error: "Too many requests. Please wait a minute." });
  }

  // Look up user by email (case-insensitive).
  const all = await db.select().from(usersTable);
  const matched = all.find(
    (u) => u.email && u.email.trim().toLowerCase() === normalizedEmail,
  );

  // Always return the SAME response shape regardless of whether a user
  // matched, to prevent account enumeration. In demo mode we always
  // surface a 6-digit code; if no user matched it's a decoy that simply
  // won't verify (the requestId has no entry in resetStore).
  const requestId = randomId("rst");
  const code = String(Math.floor(100000 + Math.random() * 900000));
  if (matched) {
    resetStore.set(requestId, {
      userId: matched.id,
      phone: matched.email,
      code,
      expiresAt: Date.now() + RESET_TTL_MS,
      attempts: 0,
      verified: false,
    });
    req.log.info({ requestId, userId: matched.id }, "[forgot-password] code issued (demo)");
  } else {
    req.log.info({ requestId, email: normalizedEmail }, "[forgot-password] decoy code issued (no match)");
  }
  res.json({
    requestId,
    // DEMO ONLY — remove when wiring real email delivery. Returned
    // unconditionally so the response shape doesn't reveal whether the
    // email is registered.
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
