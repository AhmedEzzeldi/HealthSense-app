import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useHistory, type HistoryRecord } from "@/context/HistoryContext";
import { ConfidenceBadge } from "@/components/ConfidenceBadge";
import colors from "@/constants/colors";
import { confirm } from "@/utils/confirm";

export default function HistoryScreen() {
  const c = colors.light;
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { records, deleteRecord, clearHistory } = useHistory();
  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;

  const myRecords = records.filter((r) => r.userId === user?.id);

  async function confirmDelete(id: string) {
    const ok = await confirm({
      title: "Delete Record",
      message: "Are you sure you want to delete this record?",
      confirmText: "Delete",
      destructive: true,
    });
    if (ok) deleteRecord(id);
  }

  async function confirmClearAll() {
    const ok = await confirm({
      title: "Clear History",
      message: "This will delete all your history. This cannot be undone.",
      confirmText: "Clear All",
      destructive: true,
    });
    if (ok) clearHistory();
  }

  const urgencyColors: Record<string, string> = {
    monitor: c.success,
    advice: c.warning,
    urgent: c.destructive,
  };

  const urgencyLabels: Record<string, string> = {
    monitor: "Monitor",
    advice: "Seek Advice",
    urgent: "Urgent",
  };

  function renderItem({ item }: { item: HistoryRecord }) {
    const topResult = item.results[0];
    const urgencyColor = urgencyColors[topResult?.urgencyLevel || "monitor"];
    return (
      <TouchableOpacity
        style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}
        onPress={() => router.push({ pathname: "/result-detail", params: { recordId: item.id } })}
        activeOpacity={0.8}
      >
        <View style={styles.cardHeader}>
          <View style={[styles.urgencyDot, { backgroundColor: urgencyColor }]} />
          <Text style={[styles.diseaseText, { color: c.foreground }]}>
            {topResult?.disease || "Unknown"}
          </Text>
          <TouchableOpacity
            onPress={() => confirmDelete(item.id)}
            hitSlop={{ top: 8, right: 8, bottom: 8, left: 8 }}
          >
            <Feather name="trash-2" size={16} color={c.mutedForeground} />
          </TouchableOpacity>
        </View>

        <View style={styles.cardBody}>
          <View style={styles.cardRow}>
            <Feather name="calendar" size={13} color={c.mutedForeground} />
            <Text style={[styles.cardMeta, { color: c.mutedForeground }]}>
              {new Date(item.createdAt).toLocaleDateString("en-US", {
                weekday: "short",
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </Text>
          </View>
          <View style={styles.cardRow}>
            <Feather name="list" size={13} color={c.mutedForeground} />
            <Text style={[styles.cardMeta, { color: c.mutedForeground }]}>
              {item.symptoms.length} symptom{item.symptoms.length !== 1 ? "s" : ""} reported
            </Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          {topResult && <ConfidenceBadge confidence={topResult.confidence} size="sm" />}
          <View style={[styles.urgencyTag, { backgroundColor: urgencyColor + "20", borderColor: urgencyColor }]}>
            <Text style={[styles.urgencyTagText, { color: urgencyColor }]}>
              {urgencyLabels[topResult?.urgencyLevel || "monitor"]}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <View style={[styles.flex, { backgroundColor: c.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + topPaddingWeb + 16,
            paddingHorizontal: 20,
            backgroundColor: c.background,
            borderBottomColor: c.border,
          },
        ]}
      >
        <Text style={[styles.headerTitle, { color: c.foreground }]}>History</Text>
        {myRecords.length > 0 && (
          <TouchableOpacity onPress={confirmClearAll}>
            <Text style={[styles.clearText, { color: c.destructive }]}>Clear All</Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={myRecords}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + 90 },
        ]}
        showsVerticalScrollIndicator={false}
        scrollEnabled={myRecords.length > 0}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Feather name="clock" size={48} color={c.border} />
            <Text style={[styles.emptyTitle, { color: c.foreground }]}>No History Yet</Text>
            <Text style={[styles.emptySub, { color: c.mutedForeground }]}>
              Your symptom analyses will appear here after your first check.
            </Text>
            <TouchableOpacity
              style={[styles.emptyBtn, { backgroundColor: c.primary }]}
              onPress={() => router.push("/symptom-wizard")}
            >
              <Text style={styles.emptyBtnText}>Start Symptom Check</Text>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 26, fontFamily: "Inter_700Bold" },
  clearText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  list: { padding: 20, gap: 12 },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  urgencyDot: { width: 10, height: 10, borderRadius: 5 },
  diseaseText: { fontSize: 16, fontFamily: "Inter_600SemiBold", flex: 1 },
  cardBody: { gap: 6 },
  cardRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  cardMeta: { fontSize: 12, fontFamily: "Inter_400Regular" },
  cardFooter: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  urgencyTag: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  urgencyTagText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  emptyState: { alignItems: "center", paddingTop: 80, gap: 12 },
  emptyTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  emptySub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", maxWidth: 260 },
  emptyBtn: {
    marginTop: 8,
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  emptyBtnText: { color: "#fff", fontFamily: "Inter_600SemiBold", fontSize: 15 },
});
