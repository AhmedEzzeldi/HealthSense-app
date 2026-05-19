import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import * as Speech from "expo-speech";
import { useSettings } from "@/context/SettingsContext";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { useHistory } from "@/context/HistoryContext";
import { useToast } from "@/components/Toast";
import { ConfidenceBadge } from "@/components/ConfidenceBadge";
import { UrgencyBanner } from "@/components/UrgencyBanner";
import { AppButton } from "@/components/AppButton";
import { ScansList } from "@/components/ScansList";
import colors from "@/constants/colors";
import type { PredictionResult } from "@/context/HistoryContext";

export default function ResultsScreen() {
  const c = colors.light;
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { recordId, inline, psych } = useLocalSearchParams<{ recordId?: string; inline?: string; psych?: string }>();
  const { records } = useHistory();
  const { settings } = useSettings();
  const toast = useToast();
  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;
  const [speaking, setSpeaking] = useState(false);
  const isPsych = psych === "1";

  useEffect(() => {
    return () => {
      Speech.stop();
    };
  }, []);

  const { symptoms, results } = useMemo<{ symptoms: string[]; results: PredictionResult[] }>(() => {
    if (recordId) {
      const rec = records.find((r) => r.id === recordId);
      return { symptoms: rec?.symptoms || [], results: rec?.results || [] };
    }
    if (inline) {
      try {
        const parsed = JSON.parse(inline) as { symptoms?: string[]; results?: PredictionResult[] };
        return { symptoms: parsed.symptoms || [], results: parsed.results || [] };
      } catch {
        return { symptoms: [], results: [] };
      }
    }
    return { symptoms: [], results: [] };
  }, [recordId, inline, records]);

  const topResult = results[0];
  const highestUrgency = results.reduce<"monitor" | "advice" | "urgent">(
    (acc, r) => {
      const order = { monitor: 0, advice: 1, urgent: 2 };
      return order[r.urgencyLevel] > order[acc] ? r.urgencyLevel : acc;
    },
    "monitor"
  );

  async function toggleSpeak() {
    try {
      if (speaking) {
        Speech.stop();
        setSpeaking(false);
        return;
      }
      const lang = settings.language === "ar" ? "ar-SA" : "en-US";
      const isArabic = lang.startsWith("ar");
      let voiceURI: string | null = null;
      if (Platform.OS === "web" && typeof window !== "undefined" && window.speechSynthesis) {
        const voices = window.speechSynthesis.getVoices() || [];
        const prefix = lang.split("-")[0]!.toLowerCase();
        const match =
          voices.find((v) => v.lang?.toLowerCase() === lang.toLowerCase()) ||
          voices.find((v) => v.lang?.toLowerCase().startsWith(prefix));
        if (!match) {
          if (isArabic) {
            toast.error(t("a11y.noArabicVoice"));
          } else {
            toast.error(t("a11y.noEnglishVoice"));
          }
          return;
        }
        voiceURI = match.voiceURI;
      }
      const lines: string[] = [];
      lines.push(t("results.ttsAnalysisBasedOn", { count: symptoms.length, list: symptoms.join(", ") }));
      lines.push(t("results.ttsUrgencyLevel", { level: highestUrgency }));
      results.slice(0, 3).forEach((r, i) => {
        lines.push(
          t("results.ttsPossibleCondition", { num: i + 1, disease: r.disease, percent: Math.round(r.confidence * 100) }),
        );
        if (r.description) lines.push(r.description);
      });
      setSpeaking(true);
      Speech.speak(lines.join(". "), {
        language: lang,
        ...(voiceURI ? { voice: voiceURI } : {}),
        onDone: () => setSpeaking(false),
        onStopped: () => setSpeaking(false),
        onError: () => setSpeaking(false),
      });
    } catch {
      setSpeaking(false);
    }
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
        <TouchableOpacity onPress={() => router.replace("/(tabs)")} style={styles.backBtn}>
          <Feather name="x" size={22} color={c.foreground} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: c.foreground }]}>{t("results.title")}</Text>
        <TouchableOpacity
          onPress={toggleSpeak}
          style={styles.backBtn}
          accessibilityLabel={speaking ? t("results.stopReading") : t("results.readAloud")}
          hitSlop={8}
        >
          <Feather
            name={speaking ? "volume-x" : "volume-2"}
            size={22}
            color={speaking ? c.destructive : c.primary}
          />
        </TouchableOpacity>
      </View>

      {isPsych && (
        <View style={[styles.psychBanner, { backgroundColor: c.secondary + "20", borderColor: c.secondary }]}>
          <Feather name="heart" size={14} color={c.secondary} />
          <Text style={[styles.psychBannerText, { color: c.foreground }]}>
            {t("hospitals.psychInfo")}
          </Text>
        </View>
      )}

      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingBottom: insets.bottom + 20 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "flex-start",
            gap: 10,
            padding: 12,
            borderRadius: 12,
            borderWidth: 1,
            borderColor: c.warning,
            backgroundColor: c.warning + "12",
          }}
        >
          <Feather name="alert-triangle" size={18} color={c.warning} />
          <View style={{ flex: 1 }}>
            <Text
              style={{
                color: c.warning,
                fontFamily: "Inter_700Bold",
                fontSize: 12,
                textTransform: "uppercase",
                letterSpacing: 0.3,
                marginBottom: 2,
              }}
            >
              {t("results.aiGeneratedTag")}
            </Text>
            <Text style={{ color: c.foreground, fontSize: 12, lineHeight: 17 }}>
              {t("results.disclaimer")}
            </Text>
          </View>
        </View>

        <View style={[styles.symptomsBox, { backgroundColor: c.muted, borderColor: c.border }]}>
          <Text style={[styles.symptomsLabel, { color: c.mutedForeground }]}>
            {t("results.basedOn", { count: symptoms.length })}
          </Text>
          <Text style={[styles.symptomsText, { color: c.foreground }]}>
            {symptoms.slice(0, 5).join(" · ")}
            {symptoms.length > 5 && ` · +${symptoms.length - 5} ${t("common.more")}`}
          </Text>
        </View>

        <UrgencyBanner level={highestUrgency} />

        <Text style={[styles.sectionTitle, { color: c.foreground }]}>
          {t("results.possibleConditions")}
        </Text>

        {results.map((result, index) => (
          <ResultCard key={index} result={result} rank={index + 1} />
        ))}

        {recordId && <ScansList recordId={recordId} />}

        <View style={[styles.howBox, { backgroundColor: c.card, borderColor: c.border }]}>
          <TouchableOpacity style={styles.howHeader}>
            <Feather name="info" size={16} color={c.primary} />
            <Text style={[styles.howTitle, { color: c.foreground }]}>{t("results.howGenerated")}</Text>
          </TouchableOpacity>
          <Text style={[styles.howText, { color: c.mutedForeground }]}>
            {t("results.howGeneratedBody")}
          </Text>
        </View>

        <View style={styles.actions}>
          <AppButton
            title={isPsych ? t("results.findPsychHospitals") : t("results.findNearbyHospitals")}
            onPress={() =>
              router.push({
                pathname: "/hospitals",
                params: isPsych ? { psych: "1" } : {},
              })
            }
            fullWidth
          />
          <AppButton
            title={t("results.newCheck")}
            onPress={() => router.replace("/symptom-wizard")}
            variant="outline"
            fullWidth
          />
          <AppButton
            title={t("results.viewHistory")}
            onPress={() => router.replace("/(tabs)/history")}
            variant="ghost"
            fullWidth
          />
        </View>

      </ScrollView>
    </View>
  );
}

function ResultCard({ result, rank }: { result: PredictionResult; rank: number }) {
  const c = colors.light;
  const { t } = useTranslation();
  const [expanded, setExpanded] = React.useState(rank === 1);

  const rankColors = ["#0077CC", "#00A8A8", "#8B5CF6"];
  const rankColor = rankColors[rank - 1] || c.primary;

  return (
    <TouchableOpacity
      style={[styles.resultCard, { backgroundColor: c.card, borderColor: rank === 1 ? rankColor : c.border }]}
      onPress={() => setExpanded(!expanded)}
      activeOpacity={0.9}
    >
      <View style={styles.resultHeader}>
        <View style={[styles.rankBadge, { backgroundColor: rankColor }]}>
          <Text style={styles.rankText}>#{rank}</Text>
        </View>
        <Text style={[styles.diseaseName, { color: c.foreground }]}>{result.disease}</Text>
        <ConfidenceBadge confidence={result.confidence} size="sm" />
        <Feather name={expanded ? "chevron-up" : "chevron-down"} size={18} color={c.mutedForeground} />
      </View>

      {expanded && (
        <View style={styles.resultDetails}>
          <View style={[styles.divider, { backgroundColor: c.border }]} />
          <Text style={[styles.resultDesc, { color: c.mutedForeground }]}>{result.description}</Text>

          {(result.keySymptoms?.length ?? 0) > 0 && (
            <View>
              <Text style={[styles.keyLabel, { color: c.foreground }]}>{t("results.matchingSymptoms")}</Text>
              <View style={styles.keyChips}>
                {(result.keySymptoms || []).map((s: string, i: number) => (
                  <View key={i} style={[styles.keyChip, { backgroundColor: c.primary + "15" }]}>
                    <Text style={[styles.keyChipText, { color: c.primary }]}>{s}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          <View style={[styles.confidenceBar, { backgroundColor: c.border }]}>
            <View
              style={[
                styles.confidenceFill,
                {
                  width: `${Math.round(result.confidence * 100)}%`,
                  backgroundColor: rankColor,
                },
              ]}
            />
          </View>
          <Text style={[styles.confidenceLabel, { color: c.mutedForeground }]}>
            {t("results.confidence")}: {Math.round(result.confidence * 100)}%
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  container: { padding: 20, gap: 16 },
  symptomsBox: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 6,
  },
  symptomsLabel: { fontSize: 11, fontFamily: "Inter_500Medium" },
  symptomsText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  sectionTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  resultCard: {
    borderRadius: 14,
    borderWidth: 1.5,
    padding: 14,
    gap: 0,
  },
  resultHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  rankBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  rankText: { color: "#fff", fontSize: 12, fontFamily: "Inter_700Bold" },
  diseaseName: { fontSize: 15, fontFamily: "Inter_700Bold", flex: 1 },
  resultDetails: { gap: 10, marginTop: 4 },
  divider: { height: 1, marginVertical: 4 },
  resultDesc: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
  keyLabel: { fontSize: 13, fontFamily: "Inter_600SemiBold", marginBottom: 6 },
  keyChips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  keyChip: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 4 },
  keyChipText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  confidenceBar: { height: 6, borderRadius: 3, overflow: "hidden" },
  confidenceFill: { height: "100%", borderRadius: 3 },
  confidenceLabel: { fontSize: 11, fontFamily: "Inter_400Regular" },
  howBox: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 10 },
  howHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  howTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", flex: 1 },
  howText: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
  actions: { gap: 10 },
  disclaimer: {
    flexDirection: "row",
    gap: 8,
    padding: 12,
    borderRadius: 10,
  },
  disclaimerText: { fontSize: 12, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 18 },
  psychBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    margin: 16,
    marginBottom: 0,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  psychBannerText: { fontSize: 12, fontFamily: "Inter_500Medium", flex: 1, lineHeight: 17 },
});
