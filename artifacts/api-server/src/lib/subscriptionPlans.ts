/**
 * Subscription plan catalogue. Server is the single source of truth — the
 * mobile UI mirrors these values but only the server's check is binding,
 * which is why every diagnosis / attachment write call goes through the
 * `assertAndConsumeQuota` helper before doing any work.
 *
 * Limits are per 30-day billing period and the counters reset on each new
 * period start (see `getOrCreateSubscription` in subscriptionUsage.ts).
 */
export type PlanId = "free" | "plus" | "pro";
export type PaymentMethod =
  | "google_play"
  | "visa"
  | "etisalat_cash"
  | "vodafone_cash"
  | "orange_cash"
  | "we_cash";

export const CARD_METHODS: PaymentMethod[] = ["google_play", "visa"];
export const WALLET_METHODS: PaymentMethod[] = [
  "etisalat_cash",
  "vodafone_cash",
  "orange_cash",
  "we_cash",
];

export interface PlanDefinition {
  id: PlanId;
  diagnosesPerMonth: number;
  attachmentsPerMonth: number;
  priceEgp: number;
}

export const PLANS: Record<PlanId, PlanDefinition> = {
  free: { id: "free", diagnosesPerMonth: 5, attachmentsPerMonth: 5, priceEgp: 0 },
  plus: { id: "plus", diagnosesPerMonth: 10, attachmentsPerMonth: 10, priceEgp: 150 },
  pro: { id: "pro", diagnosesPerMonth: 20, attachmentsPerMonth: 12, priceEgp: 250 },
};

/** Wallet transfer target shown to the patient on wallet-flow checkout. */
export const WALLET_TRANSFER_TARGET = {
  phone: "01142771558",
  walletName: "AHMED EZZ ELDIN",
};

export function isPlanId(v: unknown): v is PlanId {
  return v === "free" || v === "plus" || v === "pro";
}

export function isPaymentMethod(v: unknown): v is PaymentMethod {
  return (
    v === "google_play" ||
    v === "visa" ||
    v === "etisalat_cash" ||
    v === "vodafone_cash" ||
    v === "orange_cash" ||
    v === "we_cash"
  );
}
