import { Feather } from "@expo/vector-icons";
import React, { useMemo, useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useTranslation } from "react-i18next";
import { useColors } from "@/hooks/useColors";

interface Props {
  label?: string;
  value: string; // YYYY-MM-DD or ""
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  maxDate?: Date;
  minDate?: Date;
}

function pad(n: number) {
  return n < 10 ? `0${n}` : `${n}`;
}
function toStr(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function parse(s: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const d = new Date(year, month - 1, day);
  // Reject overflow dates that JS silently normalizes (e.g. 2003-25-03).
  if (
    d.getFullYear() !== year ||
    d.getMonth() !== month - 1 ||
    d.getDate() !== day
  ) {
    return null;
  }
  return d;
}
function sameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function DateField({
  label,
  value,
  onChange,
  placeholder,
  error,
  maxDate,
  minDate,
}: Props) {
  const c = useColors();
  const { i18n } = useTranslation();
  const locale = i18n.language === "ar" ? "ar-EG" : "en-US";

  const max = maxDate ?? new Date();
  const min = minDate ?? new Date(max.getFullYear() - 120, 0, 1);
  const selected = parse(value);
  const defaultView = useMemo(
    () => selected ?? new Date(max.getFullYear() - 18, max.getMonth(), 1),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [value],
  );

  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"day" | "year">("day");
  const [view, setView] = useState<Date>(defaultView);

  function openPicker() {
    setView(selected ?? new Date(max.getFullYear() - 18, max.getMonth(), 1));
    setMode("day");
    setOpen(true);
  }

  const grid = useMemo(() => {
    const year = view.getFullYear();
    const month = view.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (Date | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
    return cells;
  }, [view]);

  const weekdays = useMemo(() => {
    const base = new Date(2023, 0, 1); // a Sunday
    const fmt = new Intl.DateTimeFormat(locale, { weekday: "narrow" });
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      return fmt.format(d);
    });
  }, [locale]);

  const monthLabel = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
  }).format(view);

  const years = useMemo(() => {
    const arr: number[] = [];
    for (let y = max.getFullYear(); y >= min.getFullYear(); y--) arr.push(y);
    return arr;
  }, [max, min]);

  function isDisabled(d: Date) {
    return d.getTime() > max.getTime() || d.getTime() < min.getTime();
  }

  function pick(d: Date) {
    if (isDisabled(d)) return;
    onChange(toStr(d));
    setOpen(false);
  }

  function changeMonth(delta: number) {
    setView((v) => new Date(v.getFullYear(), v.getMonth() + delta, 1));
  }

  return (
    <View style={styles.wrapper}>
      {label && <Text style={[styles.label, { color: c.foreground }]}>{label}</Text>}
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={openPicker}
        style={[
          styles.field,
          { borderColor: error ? c.destructive : c.border, backgroundColor: c.card },
        ]}
      >
        <Feather
          name="calendar"
          size={18}
          color={c.mutedForeground}
          style={{ marginRight: 10 }}
        />
        <Text
          style={[
            styles.value,
            { color: value ? c.foreground : c.mutedForeground },
          ]}
        >
          {value || placeholder || "YYYY-MM-DD"}
        </Text>
        <Feather name="chevron-down" size={18} color={c.mutedForeground} />
      </TouchableOpacity>
      {error && <Text style={[styles.errorText, { color: c.destructive }]}>{error}</Text>}

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.overlay} onPress={() => setOpen(false)}>
          <Pressable
            style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}
            onPress={(e) => e.stopPropagation()}
          >
            <View style={styles.head}>
              <TouchableOpacity
                onPress={() => setMode(mode === "day" ? "year" : "day")}
                hitSlop={8}
                style={styles.headTitleBtn}
              >
                <Text style={[styles.headTitle, { color: c.foreground }]}>
                  {monthLabel}
                </Text>
                <Feather
                  name={mode === "day" ? "chevron-down" : "chevron-up"}
                  size={16}
                  color={c.mutedForeground}
                />
              </TouchableOpacity>
              {mode === "day" && (
                <View style={styles.navRow}>
                  <TouchableOpacity onPress={() => changeMonth(-1)} hitSlop={8} style={styles.navBtn}>
                    <Feather name="chevron-left" size={20} color={c.foreground} />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => changeMonth(1)} hitSlop={8} style={styles.navBtn}>
                    <Feather name="chevron-right" size={20} color={c.foreground} />
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {mode === "day" ? (
              <>
                <View style={styles.weekRow}>
                  {weekdays.map((w, i) => (
                    <Text key={i} style={[styles.weekday, { color: c.mutedForeground }]}>
                      {w}
                    </Text>
                  ))}
                </View>
                <View style={styles.grid}>
                  {grid.map((d, i) => {
                    if (!d) return <View key={i} style={styles.cell} />;
                    const disabled = isDisabled(d);
                    const isSel = selected != null && sameDay(d, selected);
                    return (
                      <TouchableOpacity
                        key={i}
                        style={styles.cell}
                        disabled={disabled}
                        onPress={() => pick(d)}
                      >
                        <View
                          style={[styles.dayInner, isSel && { backgroundColor: c.primary }]}
                        >
                          <Text
                            style={[
                              styles.dayText,
                              {
                                color: disabled
                                  ? c.border
                                  : isSel
                                    ? c.primaryForeground
                                    : c.foreground,
                              },
                            ]}
                          >
                            {d.getDate()}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            ) : (
              <ScrollView style={{ maxHeight: 300 }}>
                <View style={styles.yearGrid}>
                  {years.map((y) => {
                    const isSel = view.getFullYear() === y;
                    return (
                      <TouchableOpacity
                        key={y}
                        style={[
                          styles.yearCell,
                          {
                            backgroundColor: isSel ? c.primary : c.muted,
                            borderColor: c.border,
                          },
                        ]}
                        onPress={() => {
                          setView((v) => new Date(y, v.getMonth(), 1));
                          setMode("day");
                        }}
                      >
                        <Text
                          style={[
                            styles.yearText,
                            { color: isSel ? c.primaryForeground : c.foreground },
                          ]}
                        >
                          {y}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </ScrollView>
            )}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 16 },
  label: { fontSize: 14, fontFamily: "Inter_500Medium", marginBottom: 6 },
  field: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 50,
  },
  value: { flex: 1, fontSize: 15, fontFamily: "Inter_400Regular" },
  errorText: { fontSize: 12, marginTop: 4, fontFamily: "Inter_400Regular" },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 340,
    borderRadius: 18,
    borderWidth: 1,
    padding: 16,
  },
  head: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  headTitleBtn: { flexDirection: "row", alignItems: "center", gap: 4 },
  headTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  navRow: { flexDirection: "row", gap: 4 },
  navBtn: { padding: 4 },
  weekRow: { flexDirection: "row", marginBottom: 6 },
  weekday: {
    flex: 1,
    textAlign: "center",
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  grid: { flexDirection: "row", flexWrap: "wrap" },
  cell: {
    width: `${100 / 7}%`,
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 2,
  },
  dayInner: {
    width: "100%",
    height: "100%",
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  dayText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  yearGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  yearCell: {
    width: `${(100 - 3 * 2) / 4}%`,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
  },
  yearText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
});
