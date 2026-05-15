import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React from "react";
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
import { ConfidenceBadge } from "@/components/ConfidenceBadge";
import { UrgencyBanner } from "@/components/UrgencyBanner";
import colors from "@/constants/colors";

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
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={c.foreground} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={[styles.headerTitle, { color: c.foreground }]}>{t("results.pastAnalysis")}</Text>
          <Text style={[styles.headerSub, { color: c.mutedForeground }]}>
            {new Date(record.createdAt).toLocaleDateString(settings.language === "ar" ? "ar-EG" : "en-US", {
              weekday: "long",
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.container, { paddingBottom: insets.bottom + 20 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.symptomsBox, { backgroundColor: c.muted }]}>
          <Text style={[styles.symptomsLabel, { color: c.mutedForeground }]}>{t("results.symptomsReported")}</Text>
          <View style={styles.symptomsChips}>
            {record.symptoms.map((s, i) => (
              <View key={i} style={[styles.symptomChip, { backgroundColor: c.card, borderColor: c.border }]}>
                <Text style={[styles.symptomChipText, { color: c.foreground }]}>{s}</Text>
              </View>
            ))}
          </View>
        </View>

        <UrgencyBanner level={highestUrgency} />

        <Text style={[styles.sectionTitle, { color: c.foreground }]}>{t("results.title")}</Text>
        {record.results.map((r, i) => (
          <View key={i} style={[styles.resultCard, { backgroundColor: c.card, borderColor: c.border }]}>
            <View style={styles.resultHeader}>
              <Text style={[styles.diseaseName, { color: c.foreground }]}>{r.disease}</Text>
              <ConfidenceBadge confidence={r.confidence} size="sm" />
            </View>
            <Text style={[styles.resultDesc, { color: c.mutedForeground }]}>{r.description}</Text>
          </View>
        ))}

        {record.notes ? (
          <View style={[styles.notesBox, { backgroundColor: c.card, borderColor: c.border }]}>
            <Text style={[styles.notesLabel, { color: c.foreground }]}>{t("results.notes")}</Text>
            <Text style={[styles.notesText, { color: c.mutedForeground }]}>{record.notes}</Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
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
    gap: 12,
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  headerSub: { fontSize: 12, fontFamily: "Inter_400Regular" },
  container: { padding: 20, gap: 16 },
  symptomsBox: { borderRadius: 14, padding: 14, gap: 10 },
  symptomsLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  symptomsChips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  symptomChip: { borderRadius: 20, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 5 },
  symptomChipText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  sectionTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  resultCard: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 8 },
  resultHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  diseaseName: { fontSize: 16, fontFamily: "Inter_700Bold", flex: 1 },
  resultDesc: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
  notesBox: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 6 },
  notesLabel: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  notesText: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
});
