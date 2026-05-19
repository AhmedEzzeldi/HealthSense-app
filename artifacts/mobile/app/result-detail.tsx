import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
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
import { useSettings } from "@/context/SettingsContext";
import { HeaderReadButton } from "@/components/HeaderReadButton";
import { ConfidenceBadge } from "@/components/ConfidenceBadge";
import { UrgencyBanner } from "@/components/UrgencyBanner";
import { AppButton } from "@/components/AppButton";
import { ScansList } from "@/components/ScansList";
import colors from "@/constants/colors";
import type { PredictionResult } from "@/context/HistoryContext";

export default function ResultDetailScreen() {
  const c = colors.light;
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { settings } = useSettings();
  const { recordId } = useLocalSearchParams<{ recordId: string }>();
  const { records } = useHistory();
  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;

  const record = records.find((r) => r.id === recordId);

  if (!record) {
    return (
      <View style={[styles.center, { backgroundColor: c.background }]}>
        <Text style={[styles.notFound, { color: c.foreground }]}>{t("results.recordNotFound")}</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={[styles.backLink, { color: c.primary }]}>{t("results.goBack")}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const highestUrgency = record.results.reduce<"monitor" | "advice" | "urgent">(
    (acc, r) => {
      const order = { monitor: 0, advice: 1, urgent: 2 };
      return order[r.urgencyLevel] > order[acc] ? r.urgencyLevel : acc;
    },
    "monitor"
  );

  const dateLabel = new Date(record.createdAt).toLocaleDateString(
    settings.language === "ar" ? "ar-EG" : "en-US",
    { weekday: "long", month: "long", day: "numeric", year: "numeric" }
  );

  // Strip legacy transcript dumps from older records (English + Arabic + any
  // raw bullet that looks like a chat transcript with " | " separators).
  const noteBullets = (record.notes || "")
    .split(/\s•\s|\n/)
    .map((s) => s.trim())
    .filter((s) => {
      if (!s) return false;
      const lower = s.toLowerCase();
      if (lower.startsWith("patient said")) return false;
      if (s.startsWith("قال المريض")) return false;
      if (s.includes(" | ") && s.length > 80) return false;
      return true;
    });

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
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <Feather name="arrow-left" size={22} color={c.foreground} />
        </TouchableOpacity>
        <View style={styles.headerTitleWrap}>
          <Text
            style={[styles.headerTitle, { color: c.foreground }]}
            numberOfLines={1}
          >
            {t("results.pastAnalysis")}
          </Text>
          <Text
            style={[styles.headerSub, { color: c.mutedForeground }]}
            numberOfLines={1}
          >
            {dateLabel}
          </Text>
        </View>
        <HeaderReadButton
          getText={() => {
            const lines: string[] = [];
            lines.push(
              t("results.ttsAnalysisBasedOn", {
                count: record.symptoms.length,
                list: record.symptoms.join(", "),
              }),
            );
            lines.push(t("results.ttsUrgencyLevel", { level: highestUrgency }));
            record.results.slice(0, 3).forEach((r, i) => {
              lines.push(
                t("results.ttsPossibleCondition", {
                  num: i + 1,
                  disease: r.disease,
                  percent: Math.round(r.confidence * 100),
                }),
              );
              if (r.description) lines.push(r.description);
            });
            if (noteBullets.length > 0) {
              lines.push(noteBullets.join(". "));
            }
            return lines.join(". ");
          }}
        />
      </View>

      <ScrollView
        contentContainerStyle={[styles.container, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.disclaimerCard,
            { borderColor: c.warning, backgroundColor: c.warning + "12" },
          ]}
        >
          <Feather name="alert-triangle" size={18} color={c.warning} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.disclaimerTitle, { color: c.warning }]}>
              {t("results.aiGeneratedTag")}
            </Text>
            <Text style={[styles.disclaimerBody, { color: c.foreground }]}>
              {t("results.disclaimer")}
            </Text>
          </View>
        </View>

        <View
          style={[
            styles.symptomsBox,
            { backgroundColor: c.muted, borderColor: c.border },
          ]}
        >
          <Text style={[styles.symptomsLabel, { color: c.mutedForeground }]}>
            {t("results.basedOn", { count: record.symptoms.length })}
          </Text>
          <View style={styles.symptomsChips}>
            {record.symptoms.map((s, i) => (
              <View
                key={i}
                style={[styles.symptomChip, { backgroundColor: c.card, borderColor: c.border }]}
              >
                <Text style={[styles.symptomChipText, { color: c.foreground }]}>{s}</Text>
              </View>
            ))}
          </View>
        </View>

        <UrgencyBanner level={highestUrgency} />

        <Text style={[styles.sectionTitle, { color: c.foreground }]}>
          {t("results.possibleConditions")}
        </Text>
        {record.results.map((r, i) => (
          <ResultCard key={i} result={r} rank={i + 1} />
        ))}

        <ScansList recordId={record.id} />

        {noteBullets.length > 0 && (
          <View style={[styles.notesBox, { backgroundColor: c.card, borderColor: c.border }]}>
            <View style={styles.notesHeader}>
              <Feather name="clipboard" size={14} color={c.primary} />
              <Text style={[styles.notesLabel, { color: c.foreground }]}>
                {t("results.notes")}
              </Text>
            </View>
            {noteBullets.map((b, i) => (
              <View key={i} style={styles.bulletRow}>
                <View style={[styles.bulletDot, { backgroundColor: c.primary }]} />
                <Text style={[styles.bulletText, { color: c.mutedForeground }]}>{b}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={[styles.howBox, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={styles.howHeader}>
            <Feather name="info" size={16} color={c.primary} />
            <Text style={[styles.howTitle, { color: c.foreground }]}>
              {t("results.howGenerated")}
            </Text>
          </View>
          <Text style={[styles.howText, { color: c.mutedForeground }]}>
            {t("results.howGeneratedBody")}
          </Text>
        </View>

        <View style={styles.actions}>
          <AppButton
            title={t("results.findNearbyHospitals")}
            onPress={() => router.push("/hospitals")}
            fullWidth
          />
          <AppButton
            title={t("results.newCheck")}
            onPress={() => router.replace("/symptom-wizard")}
            variant="outline"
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
  const [expanded, setExpanded] = useState(rank === 1);

  const rankColors = ["#0077CC", "#00A8A8", "#8B5CF6"];
  const rankColor = rankColors[rank - 1] || c.primary;

  return (
    <TouchableOpacity
      style={[
        styles.resultCard,
        { backgroundColor: c.card, borderColor: rank === 1 ? rankColor : c.border },
      ]}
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
          {result.description ? (
            <Text style={[styles.resultDesc, { color: c.mutedForeground }]}>
              {result.description}
            </Text>
          ) : null}

          {(result.keySymptoms?.length ?? 0) > 0 && (
            <View>
              <Text style={[styles.keyLabel, { color: c.foreground }]}>
                {t("results.matchingSymptoms")}
              </Text>
              <View style={styles.keyChips}>
                {(result.keySymptoms || []).map((s, i) => (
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
                { width: `${Math.round(result.confidence * 100)}%`, backgroundColor: rankColor },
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
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  notFound: { fontSize: 16, fontFamily: "Inter_500Medium" },
  backLink: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  backBtn: { width: 32, height: 32, alignItems: "center", justifyContent: "center" },
  headerTitleWrap: { flex: 1, alignItems: "center" },
  headerTitle: { fontSize: 17, fontFamily: "Inter_700Bold" },
  headerSub: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  container: { padding: 20, gap: 16 },
  disclaimerCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  disclaimerTitle: { fontSize: 13, fontFamily: "Inter_700Bold", marginBottom: 2 },
  disclaimerBody: { fontSize: 12, lineHeight: 17, fontFamily: "Inter_400Regular" },
  symptomsBox: { borderRadius: 14, padding: 14, gap: 10, borderWidth: 1 },
  symptomsLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  symptomsChips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  symptomChip: { borderRadius: 20, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 5 },
  symptomChipText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  sectionTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  resultCard: { borderRadius: 14, borderWidth: 1.5, padding: 14 },
  resultHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  rankBadge: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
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
  notesBox: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 8 },
  notesHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  notesLabel: { fontSize: 14, fontFamily: "Inter_700Bold" },
  bulletRow: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  bulletDot: { width: 5, height: 5, borderRadius: 3, marginTop: 7 },
  bulletText: { flex: 1, fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
  howBox: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 10 },
  howHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  howTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold", flex: 1 },
  howText: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
  actions: { gap: 10 },
});
