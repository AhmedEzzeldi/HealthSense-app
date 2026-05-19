import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { api } from "@/services/api";
import { useAuth } from "@/context/AuthContext";

export type PlanId = "free" | "plus" | "pro";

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

interface SubscriptionContextType {
  quota: QuotaSummary | null;
  isLoading: boolean;
  refresh: () => Promise<void>;
  /**
   * Optimistically apply a fresh quota snapshot returned by the server
   * (e.g. after a quota-exceeded response). Avoids a round trip.
   */
  applyQuota: (q: QuotaSummary) => void;
}

const SubscriptionContext = createContext<SubscriptionContextType | null>(null);

export function SubscriptionProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [quota, setQuota] = useState<QuotaSummary | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const inflight = useRef(false);

  const refresh = useCallback(async () => {
    if (!user || user.role !== "patient") {
      setQuota(null);
      return;
    }
    if (inflight.current) return;
    inflight.current = true;
    setIsLoading(true);
    try {
      const res = await api.get<{ subscription: QuotaSummary }>(
        `/subscriptions/me?userId=${encodeURIComponent(user.id)}`,
      );
      setQuota(res.subscription);
    } catch (e) {
      console.warn("[subscription] refresh failed", (e as Error).message);
    } finally {
      setIsLoading(false);
      inflight.current = false;
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const applyQuota = useCallback((q: QuotaSummary) => setQuota(q), []);

  return (
    <SubscriptionContext.Provider value={{ quota, isLoading, refresh, applyQuota }}>
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscription() {
  const ctx = useContext(SubscriptionContext);
  if (!ctx) throw new Error("useSubscription must be used within SubscriptionProvider");
  return ctx;
}

/**
 * Parse a quota-exceeded error returned by the API. Returns the snapshot
 * so callers can update the SubscriptionContext without a refetch and
 * decide what to show the user.
 */
export function parseQuotaError(
  e: unknown,
): { resource: "diagnoses" | "attachments"; quota: QuotaSummary } | null {
  if (!e || typeof e !== "object") return null;
  const status = (e as { status?: number }).status;
  if (status !== 402) return null;
  // The api.ts wrapper only surfaces err.message + err.status — we use a
  // shape sniff on the response body it preserved on err.body if present,
  // otherwise we can't recover the quota and just signal "blocked".
  const body = (e as { body?: unknown }).body;
  if (body && typeof body === "object") {
    const b = body as { quota?: QuotaSummary; resource?: "diagnoses" | "attachments" };
    if (b.quota && b.resource) return { resource: b.resource, quota: b.quota };
  }
  return null;
}
