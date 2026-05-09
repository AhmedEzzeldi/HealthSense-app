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

export function ScansList({ recordId }: { recordId: string }) {
  const c = useColors();
  const { t } = useTranslation();
  const [items, setItems] = useState<ScanItem[] | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get<{ recommendation: { items: ScanItem[] } }>(
          `/scans/by-record/${encodeURIComponent(recordId)}`,
        );
        if (!cancelled) setItems(res.recommendation.items);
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
    </View>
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
});
