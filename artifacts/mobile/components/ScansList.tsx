import { Feather } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { api } from "@/services/api";
import { useColors } from "@/hooks/useColors";

interface ScanItem {
  name: string;
  reason: string;
  urgency: "routine" | "soon" | "urgent";
}

interface DiseaseDetail {
  disease: string;
  category: string | null;
  icdCategoryCode: string | null;
  icdSpecificCode: string | null;
  doctor: string | null;
  bodyPart: string | null;
}

export function ScansList({ recordId }: { recordId: string }) {
  const c = useColors();
  const { t } = useTranslation();
  const [items, setItems] = useState<ScanItem[] | null>(null);
  const [details, setDetails] = useState<DiseaseDetail[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get<{
          recommendation: { items: ScanItem[] };
          diseaseDetails?: DiseaseDetail[];
        }>(`/scans/by-record/${encodeURIComponent(recordId)}`);
        if (!cancelled) {
          setItems(res.recommendation.items);
          setDetails(res.diseaseDetails ?? []);
        }
      } catch {
        if (!cancelled) setItems([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [recordId]);

  if (loading) {
    return (
      <View style={[styles.box, { backgroundColor: c.card, borderColor: c.border }]}>
        <ActivityIndicator color={c.primary} />
      </View>
    );
  }
  if (!items || items.length === 0) return null;

  return (
    <View style={[styles.box, { backgroundColor: c.card, borderColor: c.border }]}>
      <View style={styles.head}>
        <Feather name="clipboard" size={16} color={c.secondary} />
        <Text style={[styles.title, { color: c.foreground }]}>
          {t("scans.title")}
        </Text>
      </View>
      <Text style={[styles.desc, { color: c.mutedForeground }]}>
        {t("scans.description")}
      </Text>
      {items.map((it) => {
        const tag =
          it.urgency === "urgent"
            ? { label: t("scans.urgent"), color: c.destructive }
            : it.urgency === "soon"
              ? { label: t("scans.soon"), color: c.warning }
              : { label: t("scans.routine"), color: c.success };
        return (
          <View key={it.name} style={[styles.row, { borderColor: c.border }]}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, { color: c.foreground }]}>{it.name}</Text>
              <Text style={[styles.reason, { color: c.mutedForeground }]}>
                {it.reason}
              </Text>
            </View>
            <View style={[styles.pill, { backgroundColor: tag.color + "20" }]}>
              <Text style={[styles.pillText, { color: tag.color }]}>
                {tag.label}
              </Text>
            </View>
          </View>
        );
      })}

      {details.length > 0 && (
        <View style={[styles.about, { borderColor: c.border }]}>
          <View style={styles.head}>
            <Feather name="info" size={14} color={c.secondary} />
            <Text style={[styles.aboutTitle, { color: c.foreground }]}>
              {t("scans.aboutTitle")}
            </Text>
          </View>
          {details.map((d) => (
            <View key={d.disease} style={styles.aboutBlock}>
              <Text style={[styles.aboutName, { color: c.foreground }]}>
                {d.disease}
              </Text>
              {!!d.doctor && (
                <DetailLine
                  label={t("scans.specialist")}
                  value={d.doctor}
                  color={c.mutedForeground}
                  strong={c.foreground}
                />
              )}
              {!!d.bodyPart && (
                <DetailLine
                  label={t("scans.bodyArea")}
                  value={d.bodyPart}
                  color={c.mutedForeground}
                  strong={c.foreground}
                />
              )}
              {!!d.category && (
                <DetailLine
                  label={t("scans.category")}
                  value={d.category}
                  color={c.mutedForeground}
                  strong={c.foreground}
                />
              )}
              {!!(d.icdSpecificCode || d.icdCategoryCode) && (
                <DetailLine
                  label={t("scans.icdCode")}
                  value={
                    d.icdSpecificCode && d.icdCategoryCode
                      ? `${d.icdSpecificCode} (${d.icdCategoryCode})`
                      : (d.icdSpecificCode ?? d.icdCategoryCode ?? "")
                  }
                  color={c.mutedForeground}
                  strong={c.foreground}
                />
              )}
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function DetailLine({
  label,
  value,
  color,
  strong,
}: {
  label: string;
  value: string;
  color: string;
  strong: string;
}) {
  return (
    <Text style={[styles.detailLine, { color }]}>
      {label}: <Text style={{ color: strong, fontFamily: "Inter_600SemiBold" }}>{value}</Text>
    </Text>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 10 },
  head: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontSize: 15, fontFamily: "Inter_700Bold", flex: 1 },
  desc: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: 1,
  },
  name: { fontSize: 14, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  reason: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 16 },
  pill: { paddingHorizontal: 9, paddingVertical: 4, borderRadius: 12 },
  pillText: { fontSize: 11, fontFamily: "Inter_700Bold" },
  about: { borderTopWidth: 1, paddingTop: 12, marginTop: 2, gap: 10 },
  aboutTitle: { fontSize: 13, fontFamily: "Inter_700Bold" },
  aboutBlock: { gap: 3 },
  aboutName: { fontSize: 13, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  detailLine: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 18 },
});
