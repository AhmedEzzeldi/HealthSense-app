import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useHistory, type HistoryRecord } from "@/context/HistoryContext";
import { ConfidenceBadge } from "@/components/ConfidenceBadge";
import { useColors } from "@/hooks/useColors";
import { confirm } from "@/utils/confirm";

const RANGES = [
  { id: "all", label: "All" },
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "90d", label: "Last 90 days" },
  { id: "custom", label: "Custom range" },
] as const;

type RangeId = typeof RANGES[number]["id"];

export default function HistoryScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { records, deleteRecord, clearHistory } = useHistory();
  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;
  const [range, setRange] = useState<RangeId>("all");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");

  const myRecords = useMemo(
    () => records.filter((r) => r.userId === user?.id),
    [records, user?.id],
  );

  const filteredRecords = useMemo(() => {
    if (range === "all") return myRecords;
    const now = Date.now();
    if (range === "7d") {
      const from = now - 7 * 86400_000;
      return myRecords.filter((r) => new Date(r.createdAt).getTime() >= from);
    }
    if (range === "30d") {
      const from = now - 30 * 86400_000;
      return myRecords.filter((r) => new Date(r.createdAt).getTime() >= from);
    }
    if (range === "90d") {
      const from = now - 90 * 86400_000;
      return myRecords.filter((r) => new Date(r.createdAt).getTime() >= from);
    }
    if (range === "custom") {
      const from = customFrom ? new Date(customFrom).getTime() : -Infinity;
      const toRaw = customTo ? new Date(customTo).getTime() : Infinity;
      // Include the end day fully
      const to = customTo ? toRaw + 86400_000 - 1 : Infinity;
      return myRecords.filter((r) => {
        const t = new Date(r.createdAt).getTime();
        return t >= from && t <= to;
      });
    }
    return myRecords;
  }, [myRecords, range, customFrom, customTo]);

  async function confirmDelete(id: string) {
    const ok = await confirm({
      title: "Delete Record",
      message: "Are you sure you want to delete this record?",
      confirmText: "Delete",
      destructive: true,
      icon: "trash-2",
    });
    if (ok) deleteRecord(id);
  }

  async function confirmClearAll() {
    const ok = await confirm({
      title: "Clear History",
      message: "This will delete all your history. This cannot be undone.",
      confirmText: "Clear All",
      destructive: true,
      icon: "trash-2",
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
        style={[
          styles.card,
          { backgroundColor: c.card, borderColor: c.border },
        ]}
        onPress={() =>
          router.push({
            pathname: "/result-detail",
            params: { recordId: item.id },
          })
        }
        activeOpacity={0.8}
      >
        <View style={styles.cardHeader}>
          <View style={[styles.urgencyDot, { backgroundColor: urgencyColor }]} />
          <Text
            style={[styles.diseaseText, { color: c.foreground }]}
            numberOfLines={1}
          >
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
            <Text
              style={[styles.cardMeta, { color: c.mutedForeground }]}
              numberOfLines={1}
            >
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
            <Text
              style={[styles.cardMeta, { color: c.mutedForeground }]}
              numberOfLines={1}
            >
              {item.symptoms.length} symptom
              {item.symptoms.length !== 1 ? "s" : ""} reported
            </Text>
          </View>
        </View>

        <View style={styles.cardFooter}>
          {topResult && (
            <ConfidenceBadge confidence={topResult.confidence} size="sm" />
          )}
          <View
            style={[
              styles.urgencyTag,
              {
                backgroundColor: urgencyColor + "20",
                borderColor: urgencyColor,
              },
            ]}
          >
            <Text style={[styles.urgencyTagText, { color: urgencyColor }]}>
              {urgencyLabels[topResult?.urgencyLevel || "monitor"]}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  }

  const activeRangeLabel =
    range === "custom"
      ? customFrom || customTo
        ? `${customFrom || "…"} → ${customTo || "…"}`
        : "Custom range"
      : RANGES.find((r) => r.id === range)?.label || "All";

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
        <Text style={[styles.headerTitle, { color: c.foreground }]}>
          History
        </Text>
        {myRecords.length > 0 && (
          <TouchableOpacity onPress={confirmClearAll}>
            <Text style={[styles.clearText, { color: c.destructive }]}>
              Clear All
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.filterBar}>
        <TouchableOpacity
          style={[
            styles.filterChip,
            { backgroundColor: c.card, borderColor: c.border },
          ]}
          onPress={() => setPickerOpen(true)}
        >
          <Feather name="calendar" size={13} color={c.primary} />
          <Text
            style={[styles.filterChipText, { color: c.foreground }]}
            numberOfLines={1}
          >
            {activeRangeLabel}
          </Text>
          <Feather name="chevron-down" size={14} color={c.mutedForeground} />
        </TouchableOpacity>
        <Text style={[styles.countLabel, { color: c.mutedForeground }]}>
          {filteredRecords.length} of {myRecords.length}
        </Text>
      </View>

      <FlatList
        data={filteredRecords}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: insets.bottom + 90 },
        ]}
        showsVerticalScrollIndicator={false}
        scrollEnabled={filteredRecords.length > 0}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Feather name="clock" size={48} color={c.border} />
            <Text style={[styles.emptyTitle, { color: c.foreground }]}>
              {myRecords.length === 0 ? "No History Yet" : "No Records in Range"}
            </Text>
            <Text style={[styles.emptySub, { color: c.mutedForeground }]}>
              {myRecords.length === 0
                ? "Your symptom analyses will appear here after your first check."
                : "Try widening your date filter to see more records."}
            </Text>
            {myRecords.length === 0 && (
              <TouchableOpacity
                style={[styles.emptyBtn, { backgroundColor: c.primary }]}
                onPress={() => router.push("/symptom-wizard")}
              >
                <Text
                  style={[styles.emptyBtnText, { color: c.primaryForeground }]}
                >
                  Start Symptom Check
                </Text>
              </TouchableOpacity>
            )}
          </View>
        }
      />

      <Modal
        visible={pickerOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPickerOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setPickerOpen(false)}
        >
          <Pressable
            style={[
              styles.modalCard,
              { backgroundColor: c.card, borderColor: c.border },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
            <Text style={[styles.modalTitle, { color: c.foreground }]}>
              Filter by Date
            </Text>
            {RANGES.map((r) => {
              const active = range === r.id;
              return (
                <TouchableOpacity
                  key={r.id}
                  style={[
                    styles.modalRow,
                    {
                      backgroundColor: active ? c.primary + "15" : "transparent",
                    },
                  ]}
                  onPress={() => {
                    setRange(r.id);
                    if (r.id !== "custom") setPickerOpen(false);
                  }}
                >
                  <Text
                    style={[
                      styles.modalRowText,
                      { color: active ? c.primary : c.foreground },
                    ]}
                  >
                    {r.label}
                  </Text>
                  {active && <Feather name="check" size={16} color={c.primary} />}
                </TouchableOpacity>
              );
            })}
            {range === "custom" && (
              <View style={styles.customRangeBox}>
                <Text
                  style={[styles.customLabel, { color: c.mutedForeground }]}
                >
                  From (YYYY-MM-DD)
                </Text>
                <TextInput
                  style={[
                    styles.dateInput,
                    {
                      borderColor: c.border,
                      color: c.foreground,
                      backgroundColor: c.background,
                    },
                  ]}
                  placeholder="2026-01-01"
                  placeholderTextColor={c.mutedForeground}
                  value={customFrom}
                  onChangeText={setCustomFrom}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <Text
                  style={[
                    styles.customLabel,
                    { color: c.mutedForeground, marginTop: 8 },
                  ]}
                >
                  To (YYYY-MM-DD)
                </Text>
                <TextInput
                  style={[
                    styles.dateInput,
                    {
                      borderColor: c.border,
                      color: c.foreground,
                      backgroundColor: c.background,
                    },
                  ]}
                  placeholder="2026-12-31"
                  placeholderTextColor={c.mutedForeground}
                  value={customTo}
                  onChangeText={setCustomTo}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity
                  style={[styles.applyBtn, { backgroundColor: c.primary }]}
                  onPress={() => setPickerOpen(false)}
                >
                  <Text
                    style={[
                      styles.applyBtnText,
                      { color: c.primaryForeground },
                    ]}
                  >
                    Apply
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </Pressable>
        </Pressable>
      </Modal>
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
  filterBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingTop: 12,
    paddingBottom: 4,
    gap: 10,
  },
  filterChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderRadius: 20,
    flex: 1,
    maxWidth: 240,
  },
  filterChipText: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
    flexShrink: 1,
  },
  countLabel: {
    marginLeft: "auto",
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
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
  cardMeta: { fontSize: 12, fontFamily: "Inter_400Regular", flex: 1 },
  cardFooter: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  urgencyTag: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  urgencyTagText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  emptyState: { alignItems: "center", paddingTop: 80, gap: 12, paddingHorizontal: 24 },
  emptyTitle: { fontSize: 20, fontFamily: "Inter_700Bold" },
  emptySub: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    maxWidth: 280,
  },
  emptyBtn: {
    marginTop: 8,
    borderRadius: 12,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  emptyBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  modalCard: {
    width: "100%",
    maxWidth: 380,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 4,
  },
  modalTitle: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    marginBottom: 8,
  },
  modalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 10,
  },
  modalRowText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  customRangeBox: { paddingHorizontal: 4, paddingTop: 8 },
  customLabel: { fontSize: 11, fontFamily: "Inter_500Medium", marginBottom: 4 },
  dateInput: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  applyBtn: {
    marginTop: 12,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
  },
  applyBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
});
