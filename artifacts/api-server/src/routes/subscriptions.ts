import { Router, type IRouter } from "express";
import { and, desc, eq, ne } from "drizzle-orm";
import {
  db,
  subscriptionPaymentsTable,
  auditLogsTable,
  usersTable,
} from "@workspace/db";
import { randomId } from "../lib/id";
import {
  CARD_METHODS,
  WALLET_METHODS,
  PLANS,
  WALLET_TRANSFER_TARGET,
  isPaymentMethod,
  isPlanId,
} from "../lib/subscriptionPlans";
import {
  activatePlanForUser,
  getQuotaSummary,
} from "../lib/subscriptionUsage";

const router: IRouter = Router();

/**
 * Verify that the supplied adminId belongs to a user with the admin role.
 * Returns the admin row or null. Used to gate all `/admin/*` endpoints so
 * a patient cannot self-approve their own payment.
 */
async function assertAdmin(adminId: unknown) {
  const id = adminId ? String(adminId) : "";
  if (!id) return null;
  const row = (
    await db.select().from(usersTable).where(eq(usersTable.id, id)).limit(1)
  )[0];
  if (!row || row.role !== "admin") return null;
  return row;
}

// Public catalogue — used by the mobile Plans tab.
router.get("/plans", (_req, res) => {
  res.json({
    plans: Object.values(PLANS),
    cardMethods: CARD_METHODS,
    walletMethods: WALLET_METHODS,
    walletTarget: WALLET_TRANSFER_TARGET,
  });
});

// Current user's subscription + usage counters.
router.get("/me", async (req, res) => {
  const userId = String(req.query.userId || "");
  if (!userId) return res.status(400).json({ error: "userId required" });
  try {
    const summary = await getQuotaSummary(userId);
    return res.json({ subscription: summary });
  } catch (e) {
    return res.status(500).json({ error: (e as Error).message });
  }
});

// Submit a payment for admin review. Subscriptions are NOT activated here —
// they go to pending and only the admin approve endpoint flips the plan.
router.post("/payments", async (req, res) => {
  const {
    userId,
    plan,
    method,
    cardHolderName,
    cardLast4,
    senderName,
    senderPhone,
    receiptDataUrl,
    notes,
  } = req.body || {};

  if (!userId || !isPlanId(plan) || !isPaymentMethod(method)) {
    return res.status(400).json({ error: "userId, plan, method required" });
  }
  if (plan === "free") {
    return res.status(400).json({ error: "Free plan does not require payment" });
  }

  const userRow = (
    await db.select().from(usersTable).where(eq(usersTable.id, userId)).limit(1)
  )[0];
  if (!userRow) return res.status(404).json({ error: "User not found" });

  // Per-flow validation. Card methods need a holder name; wallet methods
  // need sender name + phone + receipt screenshot so the admin can verify.
  const isCard = (CARD_METHODS as string[]).includes(method);
  const isWallet = (WALLET_METHODS as string[]).includes(method);
  if (isCard) {
    if (!cardHolderName || !cardLast4 || String(cardLast4).length !== 4) {
      return res
        .status(400)
        .json({ error: "Card holder name and last 4 digits required" });
    }
  }
  if (isWallet) {
    if (!senderName || !senderPhone || !receiptDataUrl) {
      return res.status(400).json({
        error: "Sender name, phone and transfer receipt screenshot required",
      });
    }
    if (
      typeof receiptDataUrl !== "string" ||
      receiptDataUrl.length > 4_500_000
    ) {
      return res
        .status(413)
        .json({ error: "Receipt screenshot too large (max ~3 MB)" });
    }
  }

  const planDef = PLANS[plan];
  const id = randomId("pay");
  const inserted = await db
    .insert(subscriptionPaymentsTable)
    .values({
      id,
      userId,
      userName: userRow.name,
      userEmail: userRow.email,
      plan,
      amountEgp: planDef.priceEgp,
      method,
      cardHolderName: isCard ? String(cardHolderName) : null,
      cardLast4: isCard ? String(cardLast4) : null,
      senderName: isWallet ? String(senderName) : null,
      senderPhone: isWallet ? String(senderPhone) : null,
      receiptDataUrl: isWallet ? String(receiptDataUrl) : null,
      notes: notes ? String(notes) : null,
      status: "pending",
    })
    .returning();

  await db.insert(auditLogsTable).values({
    id: randomId("aud"),
    userId,
    userName: userRow.name,
    action: "subscription.payment.submit",
    target: id,
    meta: { plan, method, amountEgp: planDef.priceEgp },
  });

  return res.status(201).json({ payment: inserted[0] });
});

// Patient's own payment history (lets them see pending/approved/rejected).
router.get("/payments/me", async (req, res) => {
  const userId = String(req.query.userId || "");
  if (!userId) return res.status(400).json({ error: "userId required" });
  const rows = await db
    .select()
    .from(subscriptionPaymentsTable)
    .where(eq(subscriptionPaymentsTable.userId, userId))
    .orderBy(desc(subscriptionPaymentsTable.submittedAt));
  return res.json({ payments: rows });
});

// ---- Admin endpoints ------------------------------------------------------

router.get("/admin/payments", async (req, res) => {
  if (!(await assertAdmin(req.query.adminId))) {
    return res.status(403).json({ error: "Admin role required" });
  }
  const rawStatus = req.query.status ? String(req.query.status) : null;
  const status =
    rawStatus && ["pending", "approved", "rejected"].includes(rawStatus)
      ? rawStatus
      : null;
  const rows = await db
    .select()
    .from(subscriptionPaymentsTable)
    .where(
      status
        ? eq(subscriptionPaymentsTable.status, status)
        : ne(subscriptionPaymentsTable.status, "__never__"),
    )
    .orderBy(desc(subscriptionPaymentsTable.submittedAt));
  return res.json({ payments: rows });
});

router.post("/admin/payments/:id/approve", async (req, res) => {
  const { id } = req.params;
  const { adminId, adminName, note } = req.body || {};
  if (!(await assertAdmin(adminId))) {
    return res.status(403).json({ error: "Admin role required" });
  }
  const row = (
    await db
      .select()
      .from(subscriptionPaymentsTable)
      .where(eq(subscriptionPaymentsTable.id, id))
      .limit(1)
  )[0];
  if (!row) return res.status(404).json({ error: "Payment not found" });
  if (row.status !== "pending") {
    return res
      .status(409)
      .json({ error: `Payment already ${row.status}` });
  }
  if (!isPlanId(row.plan)) {
    return res.status(500).json({ error: "Invalid plan on payment row" });
  }

  const summary = await activatePlanForUser(row.userId, row.plan);

  const now = new Date();
  const updated = await db
    .update(subscriptionPaymentsTable)
    .set({
      status: "approved",
      reviewedBy: adminId ? String(adminId) : null,
      reviewedByName: adminName ? String(adminName) : null,
      reviewedAt: now,
      reviewNote: note ? String(note) : null,
    })
    .where(eq(subscriptionPaymentsTable.id, id))
    .returning();

  await db.insert(auditLogsTable).values({
    id: randomId("aud"),
    userId: adminId ? String(adminId) : null,
    userName: adminName ? String(adminName) : null,
    action: "subscription.payment.approve",
    target: id,
    meta: { userId: row.userId, plan: row.plan },
  });

  return res.json({ payment: updated[0], subscription: summary });
});

router.post("/admin/payments/:id/reject", async (req, res) => {
  const { id } = req.params;
  const { adminId, adminName, note } = req.body || {};
  if (!(await assertAdmin(adminId))) {
    return res.status(403).json({ error: "Admin role required" });
  }
  const row = (
    await db
      .select()
      .from(subscriptionPaymentsTable)
      .where(eq(subscriptionPaymentsTable.id, id))
      .limit(1)
  )[0];
  if (!row) return res.status(404).json({ error: "Payment not found" });
  if (row.status !== "pending") {
    return res
      .status(409)
      .json({ error: `Payment already ${row.status}` });
  }
  const updated = await db
    .update(subscriptionPaymentsTable)
    .set({
      status: "rejected",
      reviewedBy: adminId ? String(adminId) : null,
      reviewedByName: adminName ? String(adminName) : null,
      reviewedAt: new Date(),
      reviewNote: note ? String(note) : null,
    })
    .where(eq(subscriptionPaymentsTable.id, id))
    .returning();

  await db.insert(auditLogsTable).values({
    id: randomId("aud"),
    userId: adminId ? String(adminId) : null,
    userName: adminName ? String(adminName) : null,
    action: "subscription.payment.reject",
    target: id,
    meta: { userId: row.userId, plan: row.plan, note: note || null },
  });

  return res.json({ payment: updated[0] });
});

// Force-set a user's plan (admin escape hatch — useful for refunds or
// comping a friend). Not exposed from the patient app.
router.post("/admin/set-plan", async (req, res) => {
  const { userId, plan, adminId, adminName } = req.body || {};
  if (!(await assertAdmin(adminId))) {
    return res.status(403).json({ error: "Admin role required" });
  }
  if (!userId || !isPlanId(plan)) {
    return res.status(400).json({ error: "userId and valid plan required" });
  }
  const summary = await activatePlanForUser(String(userId), plan);
  await db.insert(auditLogsTable).values({
    id: randomId("aud"),
    userId: adminId ? String(adminId) : null,
    userName: adminName ? String(adminName) : null,
    action: "subscription.set_plan",
    target: String(userId),
    meta: { plan },
  });
  return res.json({ subscription: summary });
});

// Silence unused-import warning (and keep tree-shaker happy).
void and;

export default router;
