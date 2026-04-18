import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "@/services/api";
import { useAuth } from "@/context/AuthContext";

export interface PredictionResult {
  disease: string;
  confidence: number;
  description: string;
  urgencyLevel: "monitor" | "advice" | "urgent";
  keySymptoms?: string[];
  recommendations?: string[];
}

export interface HistoryRecord {
  id: string;
  userId: string;
  symptoms: string[];
  results: PredictionResult[];
  createdAt: string;
  notes?: string | null;
}

interface HistoryContextType {
  records: HistoryRecord[];
  isLoading: boolean;
  refresh: () => Promise<void>;
  addRecord: (
    record: Omit<HistoryRecord, "id" | "createdAt">
  ) => Promise<HistoryRecord>;
  deleteRecord: (id: string) => Promise<void>;
  clearHistory: () => Promise<void>;
}

const HistoryContext = createContext<HistoryContextType | null>(null);

export function HistoryProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setRecords([]);
      return;
    }
    setIsLoading(true);
    try {
      const data = await api.get<{ records: HistoryRecord[] }>(
        `/history?userId=${encodeURIComponent(user.id)}`
      );
      setRecords(data.records);
    } catch (e) {
      console.warn("[history] refresh failed", (e as Error).message);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function addRecord(data: Omit<HistoryRecord, "id" | "createdAt">) {
    const res = await api.post<{ record: HistoryRecord }>("/history", {
      userId: data.userId,
      userName: user?.name,
      symptoms: data.symptoms,
      results: data.results,
      notes: data.notes,
    });
    const created = res.record;
    setRecords((prev) => [created, ...prev]);
    return created;
  }

  async function deleteRecord(id: string) {
    await api.delete(`/history/${id}`, {
      userId: user?.id,
      userName: user?.name,
    });
    setRecords((prev) => prev.filter((r) => r.id !== id));
  }

  async function clearHistory() {
    if (!user) return;
    await api.delete("/history", {
      userId: user.id,
      userName: user.name,
    });
    setRecords([]);
  }

  return (
    <HistoryContext.Provider
      value={{ records, isLoading, refresh, addRecord, deleteRecord, clearHistory }}
    >
      {children}
    </HistoryContext.Provider>
  );
}

export function useHistory() {
  const ctx = useContext(HistoryContext);
  if (!ctx) throw new Error("useHistory must be used within HistoryProvider");
  return ctx;
}
