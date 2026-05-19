import { Feather } from "@expo/vector-icons";
import { router, Stack } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { useToast } from "@/components/Toast";
import { api } from "@/services/api";

type TargetType = "hospital" | "clinic" | "doctor" | "patient";
interface PickerItem {
  id: string;
  name: string;
  subtitle?: string;
}
interface FlagReply {
  id: string;
  authorRole: string;
  authorName: string;
  message: string;
  createdAt: string;
}
interface Report {
  id: string;
  kind?: string;
  targetType: string | null;
  targetName: string | null;
  content: string;
  status: string;
  createdAt: string;
  adminNote?: string | null;
  replies?: FlagReply[];
}

function fmt(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString();
}

export default function ReportScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  const { user } = useAuth();
  const toast = useToast();
  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;
  const isDoctor = user?.role === "doctor";

  const TARGETS: TargetType[] = isDoctor
    ? ["patient"]
    : ["hospital", "clinic", "doctor"];
  const [targetType, setTargetType] = useState<TargetType>(TARGETS[0]!);
  const [items, setItems] = useState<PickerItem[]>([]);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<PickerItem | null>(null);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [reports, setReports] = useState<Report[]>([]);
  const [notifications, setNotifications] = useState<Report[]>([]);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  // Three-tab layout: a new report, the user's past reports (with admin
  // replies inline), and admin-originated notices (warnings/bans). We
  // default to "mine" because the most common entry path is "what
  // happened to my old reports?" — but if the user has unread admin
  // notices, those win.
  type ReportTab = "new" | "mine" | "admin";
  const [activeTab, setActiveTab] = useState<ReportTab>("mine");
  // Badge bookkeeping: we show the unread count on the "Notices from
  // admin" tab and clear it the moment the user opens that tab. We
  // track the count the user has already acknowledged so that if new
  // notices arrive after they've looked, the badge re-appears with
  // only the *new* count instead of the total.
  const [seenAdminCount, setSeenAdminCount] = useState(0);
  const unreadAdmin = Math.max(0, notifications.length - seenAdminCount);
  useEffect(() => {
    if (notifications.length > 0 && seenAdminCount === 0) {
      setActiveTab("admin");
    }
  }, [notifications.length, seenAdminCount]);
  useEffect(() => {
    if (activeTab === "admin" && seenAdminCount !== notifications.length) {
      setSeenAdminCount(notifications.length);
    }
  }, [activeTab, notifications.length, seenAdminCount]);

  const loadReports = useCallback(async () => {
    if (!user) return;
    try {
      const [r, n] = await Promise.all([
        api.get<{ reports: Report[] }>(
          `/reports/mine?userId=${encodeURIComponent(user.id)}`,
        ),
        api.get<{ notifications: Report[] }>(
          `/reports/notifications?userId=${encodeURIComponent(user.id)}`,
        ),
      ]);
      setReports(r.reports ?? []);
      setNotifications(n.notifications ?? []);
    } catch (e) {
      console.warn("[report] load reports failed", (e as Error).message);
    } finally {
      setReportsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const loadItems = useCallback(async () => {
    setItemsLoading(true);
    setSelected(null);
    try {
      if (targetType === "hospital") {
        const r = await api.get<{ hospitals: { id: string; name: string; city?: string }[] }>(
          "/hospitals",
        );
        setItems(
          (r.hospitals ?? []).map((h) => ({ id: h.id, name: h.name, subtitle: h.city })),
        );
      } else if (targetType === "clinic" || targetType === "doctor") {
        // Walk hospitals → clinics; doctors are clinics' associated user
        const r = await api.get<{ hospitals: { id: string; name: string }[] }>("/hospitals");
        const allClinics: PickerItem[] = [];
        const allDoctors: PickerItem[] = [];
        await Promise.all(
          (r.hospitals ?? []).map(async (h) => {
            try {
              const cl = await api.get<{
                clinics: {
                  id: string;
                  name: string;
                  doctorId?: string;
                  doctorName?: string | null;
                  doctorSpecialty?: string | null;
                }[];
              }>(`/clinics/by-hospital/${h.id}`);
              for (const c of cl.clinics ?? []) {
                allClinics.push({ id: c.id, name: c.name, subtitle: h.name });
                if (c.doctorId && c.doctorName) {
                  allDoctors.push({
                    id: c.doctorId,
                    name: c.doctorName,
                    subtitle: c.doctorSpecialty
                      ? `${c.doctorSpecialty} · ${h.name}`
                      : h.name,
                  });
                }
              }
            } catch {
              // ignore per-hospital failures
            }
          }),
        );
        setItems(targetType === "clinic" ? allClinics : allDoctors);
      } else if (targetType === "patient") {
        const r = await api.get<{
          users: { id: string; name: string; email: string; role: string }[];
        }>("/users/list?role=patient");
        setItems(
          (r.users ?? []).map((u) => ({ id: u.id, name: u.name, subtitle: u.email })),
        );
      }
    } catch (e) {
      console.warn("[report] load items failed", (e as Error).message);
      setItems([]);
    } finally {
      setItemsLoading(false);
    }
  }, [targetType]);

  useEffect(() => {
    loadItems();
  }, [loadItems]);

  const filtered = useMemo(
    () =>
      items.filter(
        (it) =>
          it.name.toLowerCase().includes(search.toLowerCase()) ||
          (it.subtitle ?? "").toLowerCase().includes(search.toLowerCase()),
      ),
    [items, search],
  );

  async function submit() {
    if (!user) return;
    if (!selected) {
      toast.show(t("report.pickTargetFirst"), "warning");
      return;
    }
    if (!message.trim()) {
      toast.show(t("report.describeFirst"), "warning");
      return;
    }
    setSubmitting(true);
    try {
      await api.post("/reports", {
        reporterId: user.id,
        reporterName: user.name,
        reporterRole: user.role,
        targetType,
        targetId: selected.id,
        targetName: selected.name,
        message: message.trim(),
      });
      toast.show(t("report.submitted"), "success");
      setMessage("");
      setSelected(null);
      await loadReports();
    } catch (e) {
      toast.show((e as Error).message || t("report.failed"), "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function sendReply(reportId: string) {
    if (!user) return;
    const text = (replyDrafts[reportId] || "").trim();
    if (!text) return;
    try {
      await api.post(`/reports/${reportId}/reply`, {
        authorId: user.id,
        authorName: user.name,
        message: text,
      });
      setReplyDrafts((prev) => ({ ...prev, [reportId]: "" }));
      await loadReports();
    } catch (e) {
      toast.show((e as Error).message || t("report.failed"), "error");
    }
  }

  function statusColor(s: string) {
    switch (s) {
      case "resolved":
        return c.success;
      case "warned":
        return c.warning;
      case "banned":
        return c.destructive;
      case "dismissed":
        return c.mutedForeground;
      default:
        return c.primary;
    }
  }

  return (
    <View style={[styles.flex, { backgroundColor: c.background }]}>
      <Stack.Screen options={{ headerShown: false }} />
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
          <Feather name="chevron-left" size={22} color={c.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: c.foreground }]}>{t("report.title")}</Text>
      </View>
      {/* Tab bar — three categories so the page never feels like one
          long undifferentiated dump. */}
      <View
        style={{
          flexDirection: "row",
          paddingHorizontal: 16,
          paddingTop: 12,
          gap: 8,
          backgroundColor: c.background,
        }}
      >
        {(
          [
            { key: "mine", icon: "file-text" as const, label: t("report.tab.mine") },
            { key: "admin", icon: "bell" as const, label: t("report.tab.admin") },
            { key: "new", icon: "edit-3" as const, label: t("report.tab.new") },
          ] satisfies { key: ReportTab; icon: keyof typeof Feather.glyphMap; label: string }[]
        ).map((tab) => {
          const active = activeTab === tab.key;
          const showBadge = tab.key === "admin" && unreadAdmin > 0;
          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              style={{
                flex: 1,
                paddingVertical: 10,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: active ? c.primary : c.border,
                backgroundColor: active ? c.primary : c.card,
                flexDirection: "row",
                justifyContent: "center",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Feather
                name={tab.icon}
                size={14}
                color={active ? c.primaryForeground : c.foreground}
              />
              <Text
                style={{
                  color: active ? c.primaryForeground : c.foreground,
                  fontSize: 12,
                  fontFamily: "Inter_600SemiBold",
                }}
                numberOfLines={1}
              >
                {tab.label}
              </Text>
              {showBadge && (
                <View
                  style={{
                    minWidth: 16,
                    height: 16,
                    borderRadius: 8,
                    paddingHorizontal: 4,
                    backgroundColor: active ? c.primaryForeground : c.destructive,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Text
                    style={{
                      color: active ? c.primary : "#fff",
                      fontSize: 10,
                      fontFamily: "Inter_700Bold",
                    }}
                  >
                    {unreadAdmin}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
      <ScrollView
        contentContainerStyle={{
          padding: 16,
          gap: 14,
          paddingBottom: insets.bottom + 90,
        }}
      >
        {activeTab === "new" && (
        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={styles.rowGap}>
            <Feather name="alert-triangle" size={18} color={c.warning} />
            <Text style={[styles.sectionTitle, { color: c.foreground }]}>
              {t("report.fileNew")}
            </Text>
          </View>
          <Text style={[styles.muted, { color: c.mutedForeground }]}>
            {t("report.intro")}
          </Text>

          {TARGETS.length > 1 && (
            <>
              <Text style={[styles.label, { color: c.mutedForeground }]}>
                {t("report.targetType")}
              </Text>
              <View style={styles.segGroup}>
                {TARGETS.map((tt) => {
                  const active = targetType === tt;
                  return (
                    <TouchableOpacity
                      key={tt}
                      style={[
                        styles.segItem,
                        {
                          backgroundColor: active ? c.primary : c.muted,
                          borderColor: active ? c.primary : c.border,
                        },
                      ]}
                      onPress={() => {
                        setTargetType(tt);
                        setSearch("");
                      }}
                    >
                      <Text
                        style={[
                          styles.segLabel,
                          { color: active ? c.primaryForeground : c.foreground },
                        ]}
                      >
                        {t(`report.target.${tt}`)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          )}

          <Text style={[styles.label, { color: c.mutedForeground }]}>
            {t(`report.pick.${targetType}`)}
          </Text>
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t("report.searchPlaceholder")}
            placeholderTextColor={c.mutedForeground}
            style={[
              styles.input,
              { backgroundColor: c.background, color: c.foreground, borderColor: c.border },
            ]}
          />
          <View style={[styles.list, { borderColor: c.border }]}>
            {itemsLoading ? (
              <View style={{ padding: 20 }}>
                <ActivityIndicator color={c.primary} />
              </View>
            ) : filtered.length === 0 ? (
              <Text style={{ color: c.mutedForeground, padding: 12 }}>
                {t("report.noResults")}
              </Text>
            ) : (
              filtered.slice(0, 25).map((it) => {
                const isSel = selected?.id === it.id;
                return (
                  <TouchableOpacity
                    key={it.id}
                    onPress={() => setSelected(it)}
                    style={[
                      styles.listItem,
                      {
                        borderBottomColor: c.border,
                        backgroundColor: isSel ? c.primary + "15" : "transparent",
                      },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.itemName, { color: c.foreground }]}>{it.name}</Text>
                      {it.subtitle && (
                        <Text style={[styles.itemSub, { color: c.mutedForeground }]}>
                          {it.subtitle}
                        </Text>
                      )}
                    </View>
                    {isSel && <Feather name="check" size={16} color={c.primary} />}
                  </TouchableOpacity>
                );
              })
            )}
          </View>

          <Text style={[styles.label, { color: c.mutedForeground }]}>
            {t("report.describeLabel")}
          </Text>
          <TextInput
            value={message}
            onChangeText={setMessage}
            placeholder={t("report.describePlaceholder")}
            placeholderTextColor={c.mutedForeground}
            multiline
            numberOfLines={4}
            style={[
              styles.input,
              styles.multiline,
              { backgroundColor: c.background, color: c.foreground, borderColor: c.border },
            ]}
          />
          <TouchableOpacity
            onPress={submit}
            disabled={submitting}
            style={[
              styles.submit,
              { backgroundColor: submitting ? c.mutedForeground : c.primary },
            ]}
          >
            {submitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitText}>{t("report.submit")}</Text>
            )}
          </TouchableOpacity>
        </View>
        )}

        {activeTab === "admin" && (
          <>
            {notifications.length === 0 ? (
              <View
                style={[
                  styles.card,
                  {
                    backgroundColor: c.card,
                    borderColor: c.border,
                    alignItems: "center",
                    paddingVertical: 28,
                  },
                ]}
              >
                <Feather name="bell-off" size={28} color={c.mutedForeground} />
                <Text
                  style={{
                    color: c.mutedForeground,
                    marginTop: 8,
                    textAlign: "center",
                  }}
                >
                  {t("report.noAdminNotices")}
                </Text>
              </View>
            ) : (
              <>
                <Text style={[styles.sectionTitle, { color: c.foreground }]}>
                  {t("report.fromAdmin")}
                </Text>
                {notifications.map((n) => {
              const isBan = n.status === "banned";
              const isWarn = n.status === "warned";
              const isResolved = n.status === "resolved";
              const accent = isBan
                ? c.destructive
                : isWarn
                  ? c.warning
                  : isResolved
                    ? c.success
                    : c.primary;
              const heading = isBan
                ? t("report.youAreBanned")
                : isWarn
                  ? t("report.youHaveWarning")
                  : isResolved
                    ? t("report.resolvedUpdate")
                    : t("report.adminUpdate");
              return (
                <View
                  key={n.id}
                  style={[
                    styles.card,
                    {
                      backgroundColor: c.card,
                      borderColor: accent,
                      borderWidth: 1.5,
                    },
                  ]}
                >
                  <View style={styles.rowGap}>
                    <Feather
                      name={
                        isBan
                          ? "slash"
                          : isWarn
                            ? "alert-triangle"
                            : isResolved
                              ? "check-circle"
                              : "info"
                      }
                      size={18}
                      color={accent}
                    />
                    <Text style={[styles.sectionTitle, { color: accent, fontSize: 14 }]}>
                      {heading}
                    </Text>
                  </View>
                  <Text style={[styles.itemSub, { color: c.mutedForeground }]}>
                    {fmt(n.createdAt)}
                  </Text>
                  {n.adminNote ? (
                    <View
                      style={{
                        marginTop: 8,
                        backgroundColor: accent + "10",
                        borderLeftWidth: 3,
                        borderLeftColor: accent,
                        borderRadius: 8,
                        paddingVertical: 8,
                        paddingHorizontal: 10,
                      }}
                    >
                      <Text
                        style={{
                          color: accent,
                          fontSize: 11,
                          fontFamily: "Inter_700Bold",
                          marginBottom: 4,
                          textTransform: "uppercase",
                          letterSpacing: 0.3,
                        }}
                      >
                        {t("report.reasonFromAdmin")}
                      </Text>
                      <Text
                        style={{
                          color: c.foreground,
                          fontSize: 14,
                          lineHeight: 20,
                          fontFamily: "Inter_500Medium",
                        }}
                      >
                        {n.adminNote}
                      </Text>
                    </View>
                  ) : null}
                  {(n.replies ?? [])
                    .filter((rep) => rep.authorRole === "admin")
                    .map((rep) => (
                      <View
                        key={rep.id}
                        style={{
                          backgroundColor: accent + "12",
                          borderRadius: 10,
                          padding: 10,
                          marginTop: 6,
                        }}
                      >
                        <Text
                          style={{
                            color: accent,
                            fontSize: 11,
                            fontWeight: "700",
                            marginBottom: 2,
                          }}
                        >
                          {t("report.adminReply")} · {fmt(rep.createdAt)}
                        </Text>
                        <Text style={{ color: c.foreground, fontSize: 13 }}>
                          {rep.message}
                        </Text>
                      </View>
                    ))}
                  {isWarn && (
                    <View
                      style={{
                        marginTop: 8,
                        backgroundColor: c.warning + "18",
                        borderRadius: 10,
                        padding: 10,
                      }}
                    >
                      <Text style={{ color: c.warning, fontSize: 12, fontWeight: "700", marginBottom: 4 }}>
                        {t("report.warningConsequencesTitle")}
                      </Text>
                      <Text style={{ color: c.foreground, fontSize: 12, lineHeight: 18 }}>
                        {t("report.warningConsequencesBody", {
                          reason: t(`report.flagKind.${n.kind ?? "safety"}`, {
                            defaultValue: t("report.flagKind.safety"),
                          }),
                        })}
                      </Text>
                      <Text style={{ color: c.mutedForeground, fontSize: 12, marginTop: 4, fontStyle: "italic" }}>
                        {t("report.warningThanks")}
                      </Text>
                    </View>
                  )}
                  {isBan && (
                    <View
                      style={{
                        marginTop: 8,
                        backgroundColor: c.destructive + "12",
                        borderRadius: 10,
                        padding: 10,
                      }}
                    >
                      <Text style={{ color: c.destructive, fontSize: 12 }}>
                        {t("report.bannedHelp")}
                      </Text>
                    </View>
                  )}
                </View>
              );
            })}
              </>
            )}
          </>
        )}

        {activeTab === "mine" && (
          <>
            <Text style={[styles.sectionTitle, { color: c.foreground }]}>
              {t("report.myReports")}
            </Text>
            {reportsLoading ? (
              <ActivityIndicator color={c.primary} />
            ) : reports.length === 0 ? (
              <View
                style={[
                  styles.card,
                  {
                    backgroundColor: c.card,
                    borderColor: c.border,
                    alignItems: "center",
                    paddingVertical: 28,
                  },
                ]}
              >
                <Feather name="inbox" size={28} color={c.mutedForeground} />
                <Text
                  style={{
                    color: c.mutedForeground,
                    marginTop: 8,
                    textAlign: "center",
                  }}
                >
                  {t("report.noneYet")}
                </Text>
                <TouchableOpacity
                  onPress={() => setActiveTab("new")}
                  style={{
                    marginTop: 12,
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 8,
                    backgroundColor: c.primary,
                  }}
                >
                  <Text style={{ color: c.primaryForeground, fontWeight: "700" }}>
                    {t("report.tab.new")}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              reports.map((r) => (
            <View
              key={r.id}
              style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}
            >
              <View style={styles.rowSpread}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.itemName, { color: c.foreground }]}>
                    {r.targetName ||
                      t(`report.target.${(r.targetType || "patient") as TargetType}`)}
                  </Text>
                  <Text style={[styles.itemSub, { color: c.mutedForeground }]}>
                    {fmt(r.createdAt)}
                  </Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: statusColor(r.status) + "20" },
                  ]}
                >
                  <Text style={{ color: statusColor(r.status), fontSize: 11, fontWeight: "700" }}>
                    {t(`report.status.${r.status}`)}
                  </Text>
                </View>
              </View>
              <Text style={{ color: c.foreground, fontSize: 13, marginTop: 6 }}>
                {r.content}
              </Text>
              {(r.replies ?? []).length > 0 && (
                <View style={{ marginTop: 10, gap: 6 }}>
                  {(r.replies ?? []).map((rep) => (
                    <View
                      key={rep.id}
                      style={{
                        backgroundColor: rep.authorRole === "admin" ? c.secondary + "12" : c.muted,
                        borderRadius: 10,
                        padding: 10,
                      }}
                    >
                      <Text
                        style={{
                          color: rep.authorRole === "admin" ? c.secondary : c.foreground,
                          fontSize: 11,
                          fontWeight: "700",
                          marginBottom: 2,
                        }}
                      >
                        {rep.authorRole === "admin" ? t("report.adminReply") : rep.authorName}{" "}
                        · {fmt(rep.createdAt)}
                      </Text>
                      <Text style={{ color: c.foreground, fontSize: 13 }}>{rep.message}</Text>
                    </View>
                  ))}
                </View>
              )}
              <View style={{ flexDirection: "row", marginTop: 8, gap: 6 }}>
                <TextInput
                  value={replyDrafts[r.id] || ""}
                  onChangeText={(v) => setReplyDrafts((p) => ({ ...p, [r.id]: v }))}
                  placeholder={t("report.replyPlaceholder")}
                  placeholderTextColor={c.mutedForeground}
                  style={[
                    styles.input,
                    {
                      flex: 1,
                      backgroundColor: c.background,
                      color: c.foreground,
                      borderColor: c.border,
                    },
                  ]}
                />
                <TouchableOpacity
                  onPress={() => sendReply(r.id)}
                  style={{
                    backgroundColor: c.primary,
                    paddingHorizontal: 14,
                    borderRadius: 10,
                    justifyContent: "center",
                  }}
                >
                  <Feather name="send" size={16} color="#fff" />
                </TouchableOpacity>
              </View>
            </View>
              ))
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 10,
  },
  backBtn: { padding: 4 },
  title: { fontSize: 20, fontFamily: "Inter_600SemiBold" },
  card: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 10 },
  rowGap: { flexDirection: "row", alignItems: "center", gap: 8 },
  rowSpread: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  sectionTitle: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  muted: { fontSize: 13 },
  label: { fontSize: 12, fontFamily: "Inter_500Medium", marginTop: 4 },
  segGroup: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  segItem: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  segLabel: { fontSize: 13, fontFamily: "Inter_500Medium" },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  multiline: { minHeight: 90, textAlignVertical: "top" },
  list: { borderWidth: 1, borderRadius: 10, maxHeight: 240, overflow: "hidden" },
  listItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  itemName: { fontSize: 14, fontFamily: "Inter_500Medium" },
  itemSub: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  submit: {
    marginTop: 6,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: "center",
  },
  submitText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
});
