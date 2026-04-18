import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useContext, useEffect, useState } from "react";

export interface PredictionResult {
  disease: string;
  confidence: number;
  description: string;
  urgencyLevel: "monitor" | "advice" | "urgent";
  keySymptoms: string[];
}

export interface HistoryRecord {
  id: string;
  userId: string;
  symptoms: string[];
  results: PredictionResult[];
  createdAt: string;
  notes?: string;
}

interface HistoryContextType {
  records: HistoryRecord[];
  addRecord: (record: Omit<HistoryRecord, "id" | "createdAt">) => Promise<HistoryRecord>;
  deleteRecord: (id: string) => Promise<void>;
  clearHistory: () => Promise<void>;
}

const HistoryContext = createContext<HistoryContextType | null>(null);

export function HistoryProvider({ children }: { children: React.ReactNode }) {
  const [records, setRecords] = useState<HistoryRecord[]>([]);

  useEffect(() => {
    loadRecords();
  }, []);

  async function loadRecords() {
    try {
      const stored = await AsyncStorage.getItem("@healthsense:history");
      if (stored) {
        setRecords(JSON.parse(stored));
      }
    } catch {}
  }

  async function saveRecords(recs: HistoryRecord[]) {
    await AsyncStorage.setItem("@healthsense:history", JSON.stringify(recs));
    setRecords(recs);
  }

  async function addRecord(data: Omit<HistoryRecord, "id" | "createdAt">) {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 9);
    const newRecord: HistoryRecord = {
      ...data,
      id,
      createdAt: new Date().toISOString(),
    };
    const updated = [newRecord, ...records];
    await saveRecords(updated);
    return newRecord;
  }

  async function deleteRecord(id: string) {
    const updated = records.filter((r) => r.id !== id);
    await saveRecords(updated);
  }

  async function clearHistory() {
    await saveRecords([]);
  }

  return (
    <HistoryContext.Provider value={{ records, addRecord, deleteRecord, clearHistory }}>
      {children}
    </HistoryContext.Provider>
  );
}

export function useHistory() {
  const ctx = useContext(HistoryContext);
  if (!ctx) throw new Error("useHistory must be used within HistoryProvider");
  return ctx;
}
