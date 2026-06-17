import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import i18n from "@/i18n";
import { useTranslation } from "react-i18next";
import { api } from "@/services/api";
import { useColors } from "@/hooks/useColors";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/context/AuthContext";
import {
  DiagnosisFeedbackCard,
  type DiagnosisFeedback,
} from "@/components/DiagnosisFeedbackCard";

interface PatientUser {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  dateOfBirth: string | null;
  gender: string | null;
}

interface PredictionResult {
  disease: string;
  confidence: number;
  urgencyLevel: "monitor" | "advice" | "urgent";
  description: string;
  keySymptoms: string[];
}

interface HistoryRecord {
  id: string;
  symptoms: string[];
  results: PredictionResult[];
  createdAt: string;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

type TFn = (key: string, opts?: Record<string, unknown>) => string;

function buildHtml(patient: PatientUser, records: HistoryRecord[], t: TFn, isRTL: boolean): string {
  const rows = records
    .map((r) => {
      const top = r.results[0];
      const symptomList = r.symptoms.map(escapeHtml).join(", ");
      const resultRows = r.results
        .map(
          (x) =>
            `<tr><td>${escapeHtml(x.disease)}</td><td>${Math.round(x.confidence * 100)}%</td><td>${escapeHtml(x.urgencyLevel)}</td></tr>`,
        )
        .join("");
      return `
        <div class="rec">
          <div class="recHead">
            <div><strong>${new Date(r.createdAt).toLocaleString()}</strong></div>
            <div class="urg ${top?.urgencyLevel || ""}">${escapeHtml(top?.urgencyLevel || "")}</div>
          </div>
          <div class="sym"><em>${escapeHtml(t("doctor.reportSymptomsLabel"))}</em> ${symptomList}</div>
          <table>
            <thead><tr><th>${escapeHtml(t("doctor.reportColDisease"))}</th><th>${escapeHtml(t("doctor.reportColConfidence"))}</th><th>${escapeHtml(t("doctor.reportColUrgency"))}</th></tr></thead>
            <tbody>${resultRows}</tbody>
          </table>
        </div>`;
    })
    .join("");
  const dob = patient.dateOfBirth
    ? new Date(patient.dateOfBirth).toLocaleDateString()
    : "—";
  const dir = isRTL ? "rtl" : "ltr";
  return `<!doctype html><html dir="${dir}"><head><meta charset="utf-8"><title>${escapeHtml(t("doctor.reportTitle", { name: patient.name }))}</title>
  <style>
    body { font-family: -apple-system, Segoe UI, Roboto, sans-serif; padding: 24px; color: #0f172a; }
    h1 { color: #0077CC; margin: 0 0 4px; }
    .sub { color: #64748b; margin-bottom: 16px; font-size: 13px; }
    .card { border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px; margin-bottom: 14px; }
    .rec { border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px; margin-bottom: 12px; page-break-inside: avoid; }
    .recHead { display:flex; justify-content:space-between; margin-bottom:8px; font-size: 13px; }
    .urg { padding: 2px 10px; border-radius: 12px; font-size: 11px; font-weight: bold; text-transform: uppercase; }
    .urg.monitor { background: #dcfce7; color: #166534; }
    .urg.advice { background: #fef3c7; color: #92400e; }
    .urg.urgent { background: #fee2e2; color: #991b1b; }
    .sym { font-size: 12px; color: #475569; margin-bottom: 8px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border-bottom: 1px solid #e2e8f0; padding: 6px 8px; text-align: ${isRTL ? "right" : "left"}; }
  </style>
  </head><body>
    <h1>${escapeHtml(t("doctor.reportHeading"))}</h1>
    <div class="sub">${escapeHtml(t("doctor.reportGenerated", { when: new Date().toLocaleString() }))}</div>
    <div class="card">
      <div><strong>${escapeHtml(t("doctor.reportName"))}</strong> ${escapeHtml(patient.name)}</div>
      <div><strong>${escapeHtml(t("doctor.reportEmail"))}</strong> ${escapeHtml(patient.email)}</div>
      <div><strong>${escapeHtml(t("doctor.reportPhone"))}</strong> ${escapeHtml(patient.phone || "—")}</div>
      <div><strong>${escapeHtml(t("doctor.reportDob"))}</strong> ${dob}</div>
      <div><strong>${escapeHtml(t("doctor.reportGender"))}</strong> ${escapeHtml(patient.gender || "—")}</div>
    </div>
    <h2>${escapeHtml(t("doctor.reportHistory", { count: records.length }))}</h2>
    ${records.length === 0 ? `<div>${escapeHtml(t("doctor.reportNoDiagnoses"))}</div>` : rows}
  </body></html>`;
}

export default function PatientDetailScreen() {
  const c = useColors();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const params = useLocalSearchParams<{ patientId: string }>();
  const { user } = useAuth();
  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;

  const [patient, setPatient] = useState<PatientUser | null>(null);
  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const [feedback, setFeedback] = useState<Record<string, DiagnosisFeedback>>({});
  const [loading, setLoading] = useState(true);
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    if (!params.patientId) {
      setLoading(false);
      return;
    }
    (async () => {
      try {
        const res = await api.get<{ patient: PatientUser; records: HistoryRecord[] }>(
          `/appointments/doctor/patient/${encodeURIComponent(params.patientId)}/history`,
        );
        setPatient(res.patient);
        setRecords(res.records);
        if (user?.id) {
          const fb = await api
            .get<{ feedback: Record<string, DiagnosisFeedback> }>(
              `/feedback/doctor/${encodeURIComponent(user.id)}/patient/${encodeURIComponent(params.patientId)}`,
            )
            .catch(() => ({ feedback: {} }));
          setFeedback(fb.feedback ?? {});
        }
      } catch (e) {
        toast.error(t("doctor.couldNotLoadPatient"));
      } finally {
        setLoading(false);
      }
    })();
  }, [params.patientId, toast, t, user?.id]);

  async function exportPdf() {
    if (!patient) return;
    setPrinting(true);
    try {
      const html = buildHtml(patient, records, t, i18n.dir() === "rtl");
      if (Platform.OS === "web") {
        const w = window.open("", "_blank");
        if (w) {
          w.document.write(html);
          w.document.close();
          setTimeout(() => w.print(), 300);
        }
      } else {
        const { uri } = await Print.printToFileAsync({ html });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, { mimeType: "application/pdf" });
        } else {
          toast.success(t("doctor.pdfSaved", { uri }));
        }
      }
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setPrinting(false);
    }
  }

  if (loading) {
    return (
      <View
        style={[styles.flex, { alignItems: "center", justifyContent: "center", backgroundColor: c.background }]}
      >
        <ActivityIndicator color={c.secondary} />
      </View>
    );
  }

  if (!patient) {
    return (
      <View style={[styles.flex, { backgroundColor: c.background }]}>
        <View
          style={[
            styles.header,
            {
              paddingTop: insets.top + topPaddingWeb + 12,
              backgroundColor: c.background,
              borderBottomColor: c.border,
            },
          ]}
        >
          <TouchableOpacity onPress={() => router.back()} hitSlop={8} style={{ width: 30 }}>
            <Feather name="arrow-left" size={22} color={c.foreground} />
          </TouchableOpacity>
          <Text style={[styles.title, { color: c.foreground }]} numberOfLines={1}>
            {t("doctor.patientHistory")}
          </Text>
          <View style={{ width: 30 }} />
        </View>
        <View style={[styles.center, { paddingHorizontal: 24 }]}>
          <Feather name="user-x" size={48} color={c.border} />
          <Text style={[styles.empty, { color: c.mutedForeground, paddingTop: 12 }]}>
            {t("doctor.noPatientSelected")}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.flex, { backgroundColor: c.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + topPaddingWeb + 12,
            backgroundColor: c.background,
            borderBottomColor: c.border,
          },
        ]}
      >
        <TouchableOpacity onPress={() => router.back()} hitSlop={8} style={{ width: 30 }}>
          <Feather name="arrow-left" size={22} color={c.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: c.foreground }]} numberOfLines={1}>
          {t("doctor.patientHistory")}
        </Text>
        <View style={{ width: 30 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: insets.bottom + 32 }}>
        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          <Text style={[styles.name, { color: c.foreground }]}>{patient.name}</Text>
          <Text style={[styles.meta, { color: c.mutedForeground }]}>{patient.email}</Text>
          {patient.phone && (
            <Text style={[styles.meta, { color: c.mutedForeground }]}>{patient.phone}</Text>
          )}
          {patient.dateOfBirth && (
            <Text style={[styles.meta, { color: c.mutedForeground }]}>
              {t("doctor.dobLabel", { date: new Date(patient.dateOfBirth).toLocaleDateString() })}
            </Text>
          )}
        </View>
        <TouchableOpacity
          onPress={exportPdf}
          disabled={printing}
          style={[styles.exportBtn, { backgroundColor: c.secondary }]}
        >
          <Feather name="download" size={16} color={c.primaryForeground} />
          <Text style={[styles.exportText, { color: c.primaryForeground }]}>
            {printing ? t("common.loading") : t("doctor.downloadPdf")}
          </Text>
        </TouchableOpacity>

        {records.length === 0 ? (
          <Text style={[styles.empty, { color: c.mutedForeground }]}>
            {t("doctor.noDiagnoses")}
          </Text>
        ) : (
          records.map((r) => {
            const top = r.results[0];
            return (
              <View key={r.id} style={[styles.rec, { backgroundColor: c.card, borderColor: c.border }]}>
                <View style={styles.recHead}>
                  <Text style={[styles.recDate, { color: c.foreground }]}>
                    {new Date(r.createdAt).toLocaleString()}
                  </Text>
                  {top && (
                    <View
                      style={[
                        styles.urgPill,
                        {
                          backgroundColor:
                            top.urgencyLevel === "urgent"
                              ? c.destructive + "20"
                              : top.urgencyLevel === "advice"
                                ? c.warning + "20"
                                : c.success + "20",
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.urgText,
                          {
                            color:
                              top.urgencyLevel === "urgent"
                                ? c.destructive
                                : top.urgencyLevel === "advice"
                                  ? c.warning
                                  : c.success,
                          },
                        ]}
                      >
                        {t(
                          top.urgencyLevel === "urgent"
                            ? "history.urgent"
                            : top.urgencyLevel === "advice"
                              ? "history.seekAdvice"
                              : "history.monitor",
                        )}
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.recSym, { color: c.mutedForeground }]}>
                  {r.symptoms.join(" · ")}
                </Text>
                {r.results.slice(0, 3).map((x, i) => (
                  <View key={i} style={styles.resultRow}>
                    <Text style={[styles.resultName, { color: c.foreground }]} numberOfLines={1}>
                      {x.disease}
                    </Text>
                    <Text style={[styles.resultConf, { color: c.mutedForeground }]}>
                      {Math.round(x.confidence * 100)}%
                    </Text>
                  </View>
                ))}
                {user?.id && (
                  <DiagnosisFeedbackCard
                    historyRecordId={r.id}
                    doctorUserId={user.id}
                    existing={feedback[r.id]}
                    onSaved={(fb) =>
                      setFeedback((prev) => ({ ...prev, [r.id]: fb }))
                    }
                  />
                )}
              </View>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 8,
  },
  title: { flex: 1, textAlign: "center", fontSize: 16, fontFamily: "Inter_700Bold" },
  card: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 4 },
  name: { fontSize: 18, fontFamily: "Inter_700Bold" },
  meta: { fontSize: 12, fontFamily: "Inter_400Regular" },
  exportBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
  },
  exportText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  rec: { borderRadius: 14, borderWidth: 1, padding: 12, gap: 6 },
  recHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  recDate: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  urgPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 10 },
  urgText: { fontSize: 11, fontFamily: "Inter_700Bold", textTransform: "uppercase" },
  recSym: { fontSize: 12, fontFamily: "Inter_400Regular" },
  resultRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 4 },
  resultName: { fontSize: 13, fontFamily: "Inter_500Medium", flex: 1 },
  resultConf: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  empty: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center", paddingTop: 40 },
});
