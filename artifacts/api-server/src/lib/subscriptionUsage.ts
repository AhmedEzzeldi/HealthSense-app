import { and, eq, sql } from "drizzle-orm";
import { db, userSubscriptionsTable } from "@workspace/db";
import { PLANS, type PlanId } from "./subscriptionPlans";

const PERIOD_DAYS = 30;

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

/**
 * Returns the user's current subscription row, lazily creating a free one
 * on first access and rolling the period over (resetting counters) once
 * the previous period has ended.
 */
export async function getOrCreateSubscription(userId: string) {
  const existing = (
    await db
      .select()
      .from(userSubscriptionsTable)
      .where(eq(userSubscriptionsTable.userId, userId))
      .limit(1)
  )[0];

  const now = new Date();

  if (!existing) {
    const inserted = await db
      .insert(userSubscriptionsTable)
      .values({
        userId,
        plan: "free",
        status: "active",
        periodStartsAt: now,
        periodEndsAt: addDays(now, PERIOD_DAYS),
        diagnosesUsed: 0,
        attachmentsUsed: 0,
      })
      .returning();
    return inserted[0]!;
  }

  // Period has ended — roll over.
  if (existing.periodEndsAt.getTime() <= now.getTime()) {
    const updated = await db
      .update(userSubscriptionsTable)
      .set({
        periodStartsAt: now,
        periodEndsAt: addDays(now, PERIOD_DAYS),
        diagnosesUsed: 0,
        attachmentsUsed: 0,
        updatedAt: now,
      })
      .where(eq(userSubscriptionsTable.userId, userId))
      .returning();
    return updated[0]!;
  }

  return existing;
}

export interface QuotaSummary {
  plan: PlanId;
  status: string;
  periodStartsAt: string;
  periodEndsAt: string;
  diagnosesUsed: number;
  diagnosesLimit: number;
  attachmentsUsed: number;
  attachmentsLimit: number;
}

export async function getQuotaSummary(userId: string): Promise<QuotaSummary> {
  const sub = await getOrCreateSubscription(userId);
  const plan = (PLANS[sub.plan as PlanId] ?? PLANS.free);
  return {
    plan: plan.id,
    status: sub.status,
    periodStartsAt: sub.periodStartsAt.toISOString(),
    periodEndsAt: sub.periodEndsAt.toISOString(),
    diagnosesUsed: sub.diagnosesUsed,
    diagnosesLimit: plan.diagnosesPerMonth,
    attachmentsUsed: sub.attachmentsUsed,
    attachmentsLimit: plan.attachmentsPerMonth,
  };
}

/**
 * Strict enforcement: throws a typed error if the user is over their plan
 * limit for the requested resource. Counters are incremented atomically
 * inside the same query so concurrent requests can't both "see room" and
 * then both succeed.
 *
 * Use this from any write path that consumes a diagnosis or attachment.
 */
export class QuotaExceededError extends Error {
  status = 402;
  constructor(
    public resource: "diagnoses" | "attachments",
    public summary: QuotaSummary,
  ) {
    super(`Quota exceeded for ${resource} on plan ${summary.plan}`);
    this.name = "QuotaExceededError";
  }
}

export async function assertAndConsumeQuota(
  userId: string,
  resource: "diagnoses" | "attachments",
): Promise<QuotaSummary> {
  // Ensure the row exists and any expired window has been rolled over.
  const sub = await getOrCreateSubscription(userId);
  const plan = PLANS[sub.plan as PlanId] ?? PLANS.free;
  const limit =
    resource === "diagnoses"
      ? plan.diagnosesPerMonth
      : plan.attachmentsPerMonth;

  // Atomic guarded increment: only update if current usage is still below
  // the limit. Two concurrent callers cannot both succeed because each one
  // races on the same row and the loser sees no rows returned.
  const usedCol =
    resource === "diagnoses"
      ? userSubscriptionsTable.diagnosesUsed
      : userSubscriptionsTable.attachmentsUsed;

  const updated = await db
    .update(userSubscriptionsTable)
    .set({
      ...(resource === "diagnoses"
        ? { diagnosesUsed: sql`${usedCol} + 1` }
        : { attachmentsUsed: sql`${usedCol} + 1` }),
      updatedAt: new Date(),
    })
    .where(
      and(
        eq(userSubscriptionsTable.userId, userId),
        sql`${usedCol} < ${limit}`,
      ),
    )
    .returning();

  if (updated.length === 0) {
    throw new QuotaExceededError(resource, await getQuotaSummary(userId));
  }

  return getQuotaSummary(userId);
}

/**
 * Activate a paid plan: bump the plan, reset counters, start a fresh
 * 30-day period. Called by the admin approve endpoint.
 */
export async function activatePlanForUser(
  userId: string,
  plan: PlanId,
): Promise<QuotaSummary> {
  await getOrCreateSubscription(userId); // ensure row exists
  const now = new Date();
  await db
    .update(userSubscriptionsTable)
    .set({
      plan,
      status: "active",
      periodStartsAt: now,
      periodEndsAt: addDays(now, PERIOD_DAYS),
      diagnosesUsed: 0,
      attachmentsUsed: 0,
      updatedAt: now,
    })
    .where(eq(userSubscriptionsTable.userId, userId));
  return getQuotaSummary(userId);
}
