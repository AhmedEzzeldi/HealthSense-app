import { Feather } from "@expo/vector-icons";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { useReadable } from "@/context/ScreenReaderContext";
import { useColors } from "@/hooks/useColors";
import { useConfirm } from "@/components/ConfirmDialog";
import { useToast } from "@/components/Toast";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/services/api";

type Tab = "dashboard" | "users" | "diseases" | "models" | "audit" | "flags" | "feedback" | "subs";

interface DiagnosisFeedbackItem {
  id: string;
  historyRecordId: string;
  assessment: "correct" | "incorrect" | "partially";
  predictedDisease: string | null;
  correctedDiagnosis: string | null;
  note: string | null;
  adminStatus: "new" | "reviewed" | "actioned";
  adminNote: string | null;
  reviewedByName: string | null;
  reviewedAt: string | null;
  createdAt: string;
  updatedAt: string;
  doctorName: string | null;
  doctorSpecialty: string | null;
  patientName: string | null;
}

interface AdminSubPayment {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  plan: "plus" | "pro";
  amountEgp: number;
  method: string;
  status: "pending" | "approved" | "rejected";
  cardHolderName: string | null;
  cardLast4: string | null;
  senderName: string | null;
  senderPhone: string | null;
  receiptDataUrl: string | null;
  notes: string | null;
  submittedAt: string;
  reviewedAt: string | null;
  reviewedByName: string | null;
  reviewNote: string | null;
}

interface FlagReply {
  id: string;
  authorRole: string;
  authorName: string;
  message: string;
  createdAt: string;
}
interface NsfwViolation {
  id: string;
  source: string;
  content: string;
  createdAt: string;
}
interface ContentFlag {
  id: string;
  userId: string | null;
  userName: string;
  reporterId: string | null;
  reporterName: string | null;
  reporterRole: string | null;
  reason: string;
  kind: string;
  targetType: string | null;
  targetId: string | null;
  targetName: string | null;
  content: string;
  status: string;
  adminNote: string | null;
  violationCount: number;
  resolved: boolean;
  createdAt: string;
  replies?: FlagReply[];
  violations?: NsfwViolation[];
}

interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  status: "active" | "inactive";
  createdAt: string;
}

interface AuditLog {
  id: string;
  userId?: string;
  userName?: string;
  action: string;
  target: string;
  meta?: Record<string, unknown>;
  createdAt: string;
}

interface Disease {
  id: string;
  name: string;
  description?: string | null;
}

interface Symptom {
  id: string;
  name: string;
  category?: string | null;
}

interface MlModel {
  id: string;
  version: string;
  accuracy: string | number;
  datasetSize: number | string;
  status: "active" | "inactive";
  releasedAt: string;
}

interface DashboardStats {
  totalUsers: number;
  activeUsers: number;
  totalAnalyses: number;
  diseaseCount: number;
  symptomCount: number;
  activeModel: MlModel | null;
}

function fmtDate(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toISOString().slice(0, 10);
}
function fmtDateTime(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toISOString().replace("T", " ").slice(0, 16);
}

export default function AdminScreen() {
  const { t: tt } = useTranslation();
  useReadable(tt("a11y.adminSummary"));
  const { user } = useAuth();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;
  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const [userSearch, setUserSearch] = useState("");
  const [auditFilter, setAuditFilter] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [diseases, setDiseases] = useState<Disease[]>([]);
  const [symptoms, setSymptoms] = useState<Symptom[]>([]);
  const [models, setModels] = useState<MlModel[]>([]);
  const [flags, setFlags] = useState<ContentFlag[]>([]);
  const [feedback, setFeedback] = useState<DiagnosisFeedbackItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [s, u, l, d, sy, m, f, fb] = await Promise.all([
        api.get<{ stats: DashboardStats }>("/admin/dashboard-stats"),
        api.get<{ users: AdminUser[] }>("/admin/users"),
        api.get<{ logs: AuditLog[] }>("/admin/audit-logs"),
        api.get<{ diseases: Disease[] }>("/admin/diseases"),
        api.get<{ symptoms: Symptom[] }>("/admin/symptoms"),
        api.get<{ models: MlModel[] }>("/admin/models"),
        api.get<{ flags: ContentFlag[] }>("/chat/flags").catch(() => ({ flags: [] })),
        api
          .get<{ feedback: DiagnosisFeedbackItem[] }>("/feedback/admin")
          .catch(() => ({ feedback: [] })),
      ]);
      setStats(s.stats);
      setUsers(u.users);
      setLogs(l.logs);
      setDiseases(d.diseases);
      setSymptoms(sy.symptoms);
      setModels(m.models);
      setFlags(f.flags ?? []);
      setFeedback(fb.feedback ?? []);
    } catch (e) {
      console.warn("[admin] load failed", (e as Error).message);
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadAll();
    setRefreshing(false);
  }, [loadAll]);

  const unresolvedFlagCount = flags.filter((f) => !f.resolved).length;
  const newFeedbackCount = feedback.filter((f) => f.adminStatus === "new").length;

  const tabs: { key: Tab; label: string; icon: keyof typeof Feather.glyphMap }[] = [
    { key: "dashboard", label: tt("admin.tabDashboard"), icon: "grid" },
    { key: "users", label: tt("admin.tabUsers"), icon: "users" },
    { key: "diseases", label: tt("admin.tabTaxonomy"), icon: "book" },
    { key: "models", label: tt("admin.tabModels"), icon: "cpu" },
    { key: "audit", label: tt("admin.tabAudit"), icon: "shield" },
    {
      key: "flags",
      label:
        unresolvedFlagCount > 0
          ? tt("admin.tabFlagsCount", { count: unresolvedFlagCount })
          : tt("admin.tabFlags"),
      icon: "alert-octagon",
    },
    {
      key: "feedback",
      label:
        newFeedbackCount > 0
          ? tt("adminFeedback.tabCount", { count: newFeedbackCount })
          : tt("adminFeedback.tab"),
      icon: "message-square",
    },
    { key: "subs", label: tt("adminSubs.tab"), icon: "credit-card" },
  ];

  async function flagAction(
    flagId: string,
    action: "warn" | "ban" | "unban" | "resolve" | "dismiss" | "reply",
    message?: string,
  ) {
    try {
      const r = await api.post<{ flag: ContentFlag }>(
        `/chat/flags/${flagId}/action`,
        {
          action,
          message,
          adminId: user?.id,
          adminName: user?.name,
        },
      );
      // Reload to get fresh replies/violations
      await loadAll();
      return r.flag;
    } catch (e) {
      console.warn("[admin] flag action failed", (e as Error).message);
    }
  }
  async function resolveFlag(flagId: string) {
    await flagAction(flagId, "resolve");
  }

  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase())
  );
  const filteredAudit = logs.filter(
    (a) =>
      auditFilter === "" ||
      a.action.toLowerCase().includes(auditFilter.toLowerCase()) ||
      (a.userName ?? "").toLowerCase().includes(auditFilter.toLowerCase()) ||
      (a.target ?? "").toLowerCase().includes(auditFilter.toLowerCase())
  );

  return (
    <View style={[styles.flex, { backgroundColor: c.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + topPaddingWeb + 16,
            backgroundColor: c.background,
            borderBottomColor: c.border,
          },
        ]}
      >
        <Text style={[styles.headerTitle, { color: c.foreground }]}>{tt("admin.panelTitle")}</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.tabScroll}
          contentContainerStyle={styles.tabContainer}
        >
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab.key}
              style={[
                styles.tab,
                activeTab === tab.key && { backgroundColor: c.primary, borderColor: c.primary },
                activeTab !== tab.key && { borderColor: c.border },
              ]}
              onPress={() => setActiveTab(tab.key)}
            >
              <Feather
                name={tab.icon}
                size={14}
                color={activeTab === tab.key ? "#fff" : c.mutedForeground}
              />
              <Text
                style={[
                  styles.tabLabel,
                  { color: activeTab === tab.key ? "#fff" : c.mutedForeground },
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 90 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {!loaded && (
          <View style={{ paddingVertical: 60, alignItems: "center" }}>
            <ActivityIndicator color={c.primary} />
          </View>
        )}
        {loaded && activeTab === "dashboard" && (
          <DashboardTab stats={stats} recent={logs.slice(0, 5)} />
        )}
        {loaded && activeTab === "users" && (
          <UsersTab
            users={filteredUsers}
            search={userSearch}
            onSearch={setUserSearch}
            onChanged={loadAll}
          />
        )}
        {loaded && activeTab === "diseases" && (
          <TaxonomyTab
            diseases={diseases}
            symptoms={symptoms}
            onChanged={loadAll}
          />
        )}
        {loaded && activeTab === "models" && <ModelsTab models={models} onChanged={loadAll} />}
        {loaded && activeTab === "audit" && (
          <AuditTab logs={filteredAudit} filter={auditFilter} onFilter={setAuditFilter} />
        )}
        {loaded && activeTab === "flags" && (
          <FlagsTab flags={flags} onAction={flagAction} />
        )}
        {loaded && activeTab === "feedback" && (
          <FeedbackTab
            feedback={feedback}
            adminName={user?.name}
            onChanged={loadAll}
          />
        )}
        {activeTab === "subs" && <SubsTab adminId={user?.id} adminName={user?.name} />}
      </ScrollView>
    </View>
  );
}

function FlagsTab({
  flags,
  onAction,
}: {
  flags: ContentFlag[];
  onAction: (
    id: string,
    action: "warn" | "ban" | "unban" | "resolve" | "dismiss" | "reply",
    message?: string,
  ) => Promise<unknown>;
}) {
  const c = useColors();
  const { t } = useTranslation();
  const confirm = useConfirm();
  const [filter, setFilter] = useState<
    "all" | "safety" | "nsfw_threshold" | "patient_report" | "doctor_report"
  >("all");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const KIND_FILTERS: { key: typeof filter; label: string }[] = [
    { key: "all", label: t("admin.flagFilterAll") },
    { key: "safety", label: t("admin.flagFilterSafety") },
    { key: "nsfw_threshold", label: t("admin.flagKindNsfw") },
    { key: "patient_report", label: t("admin.flagKindPatientReport") },
    { key: "doctor_report", label: t("admin.flagKindDoctorReport") },
  ];

  const visible =
    filter === "all" ? flags : flags.filter((f) => f.kind === filter);

  if (flags.length === 0) {
    return (
      <View style={{ paddingVertical: 30, alignItems: "center" }}>
        <Feather name="shield" size={32} color={c.mutedForeground} />
        <Text style={{ color: c.mutedForeground, marginTop: 8 }}>
          {t("admin.noFlaggedContent")}
        </Text>
      </View>
    );
  }

  function kindIcon(kind: string): React.ComponentProps<typeof Feather>["name"] {
    if (kind === "nsfw_threshold") return "alert-octagon";
    if (kind === "patient_report" || kind === "doctor_report") return "flag";
    return "alert-triangle";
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
        return c.destructive;
    }
  }

  async function doBan(f: ContentFlag) {
    const ok = await confirm({
      title: t("admin.confirmBanTitle"),
      message: t("admin.confirmBanMsg", { name: f.userName }),
      confirmText: t("admin.banUser"),
      destructive: true,
    });
    if (ok) await onAction(f.id, "ban");
  }

  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {KIND_FILTERS.map((kf) => {
          const active = filter === kf.key;
          return (
            <TouchableOpacity
              key={kf.key}
              onPress={() => setFilter(kf.key)}
              style={{
                paddingHorizontal: 10,
                paddingVertical: 6,
                borderRadius: 999,
                borderWidth: 1,
                backgroundColor: active ? c.primary : c.muted,
                borderColor: active ? c.primary : c.border,
              }}
            >
              <Text
                style={{
                  color: active ? c.primaryForeground : c.foreground,
                  fontSize: 11,
                  fontWeight: "600",
                }}
              >
                {kf.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {visible.length === 0 && (
        <Text style={{ color: c.mutedForeground, padding: 12, textAlign: "center" }}>
          {t("admin.noFlaggedContent")}
        </Text>
      )}

      {visible.map((f) => {
        const isBanned = f.status === "banned";
        // Keep the moderation actions (warn / ban / resolve / dismiss)
        // available for any flag that hasn't reached a terminal state.
        // Previously this only matched "open", which meant once an admin
        // issued a warning the row collapsed and there was no way to
        // escalate to a ban from the same flag — admins had to find
        // another flag against the user. Now warned flags still show
        // the full action set so escalation is one tap away.
        const isActionable =
          !isBanned && f.status !== "resolved" && f.status !== "dismissed";
        const isOpen = isActionable;
        const isReport = f.kind === "patient_report" || f.kind === "doctor_report";
        const isNsfw = f.kind === "nsfw_threshold";
        const showAll = expanded[f.id];
        const violations = f.violations ?? [];
        return (
          <View
            key={f.id}
            style={{
              backgroundColor: c.card,
              borderColor: isOpen ? c.destructive : c.border,
              borderWidth: 1,
              borderRadius: 12,
              padding: 12,
              opacity: isOpen ? 1 : 0.85,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 6,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Feather name={kindIcon(f.kind)} size={14} color={statusColor(f.status)} />
                <Text
                  style={{
                    color: statusColor(f.status),
                    fontWeight: "700",
                    fontSize: 12,
                    textTransform: "uppercase",
                  }}
                >
                  {t(`admin.flagKind.${f.kind}`, f.kind)}
                </Text>
                <View
                  style={{
                    backgroundColor: statusColor(f.status) + "20",
                    paddingHorizontal: 6,
                    paddingVertical: 2,
                    borderRadius: 6,
                  }}
                >
                  <Text style={{ fontSize: 10, color: statusColor(f.status), fontWeight: "700" }}>
                    {t(`admin.flagStatus.${f.status}`, f.status)}
                  </Text>
                </View>
              </View>
              <Text style={{ color: c.mutedForeground, fontSize: 11 }}>
                {fmtDateTime(f.createdAt)}
              </Text>
            </View>

            {isReport ? (
              <View style={{ marginBottom: 6 }}>
                <Text style={{ color: c.mutedForeground, fontSize: 11 }}>
                  {t("admin.flagReporter", {
                    name: f.reporterName ?? "—",
                    role: f.reporterRole ?? "",
                  })}
                </Text>
                <Text style={{ color: c.foreground, fontSize: 13, marginTop: 2 }}>
                  {t("admin.flagAbout", {
                    targetType: t(`report.target.${f.targetType ?? "patient"}`, f.targetType ?? ""),
                    targetName: f.targetName ?? "—",
                  })}
                </Text>
              </View>
            ) : (
              <Text style={{ color: c.mutedForeground, fontSize: 11, marginBottom: 4 }}>
                {f.userName} {f.userId ? `(${f.userId})` : ""}
              </Text>
            )}

            <Text style={{ color: c.foreground, fontSize: 13 }}>{f.content}</Text>

            {isNsfw && (
              <View style={{ marginTop: 8 }}>
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <Text style={{ color: c.foreground, fontWeight: "600", fontSize: 12 }}>
                    {t("admin.violationsHeading", { count: f.violationCount || violations.length })}
                  </Text>
                  {violations.length > 5 && (
                    <TouchableOpacity
                      onPress={() => setExpanded((p) => ({ ...p, [f.id]: !showAll }))}
                    >
                      <Text style={{ color: c.primary, fontSize: 11, fontWeight: "600" }}>
                        {showAll ? t("common.collapse") : t("common.showAll")}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
                <View style={{ marginTop: 6, gap: 4 }}>
                  {(showAll ? violations : violations.slice(0, 5)).map((v) => (
                    <View
                      key={v.id}
                      style={{
                        backgroundColor: c.muted,
                        borderRadius: 8,
                        padding: 6,
                        flexDirection: "row",
                        gap: 8,
                      }}
                    >
                      <Text style={{ color: c.mutedForeground, fontSize: 10, width: 110 }}>
                        {fmtDateTime(v.createdAt)}
                      </Text>
                      <Text style={{ color: c.secondary, fontSize: 10, fontWeight: "700", width: 60 }}>
                        {t(`admin.nsfwSource.${v.source}`, v.source)}
                      </Text>
                      <Text
                        style={{ color: c.foreground, fontSize: 11, flex: 1 }}
                        numberOfLines={1}
                      >
                        {v.content}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {(f.replies ?? []).length > 0 && (
              <View style={{ marginTop: 10, gap: 6 }}>
                {(f.replies ?? []).map((rep) => (
                  <View
                    key={rep.id}
                    style={{
                      backgroundColor:
                        rep.authorRole === "admin" ? c.secondary + "12" : c.muted,
                      borderRadius: 8,
                      padding: 8,
                    }}
                  >
                    <Text
                      style={{
                        color: rep.authorRole === "admin" ? c.secondary : c.foreground,
                        fontSize: 10,
                        fontWeight: "700",
                      }}
                    >
                      {rep.authorName} ({rep.authorRole}) · {fmtDateTime(rep.createdAt)}
                    </Text>
                    <Text style={{ color: c.foreground, fontSize: 12, marginTop: 2 }}>
                      {rep.message}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {isBanned && f.userId && (
              <View style={{ flexDirection: "row", marginTop: 10, gap: 6 }}>
                <TextInput
                  value={drafts[f.id] || ""}
                  onChangeText={(v) => setDrafts((p) => ({ ...p, [f.id]: v }))}
                  placeholder={t("admin.unbanReasonPlaceholder")}
                  placeholderTextColor={c.mutedForeground}
                  style={{
                    flex: 1,
                    borderWidth: 1,
                    borderColor: c.border,
                    backgroundColor: c.background,
                    color: c.foreground,
                    borderRadius: 8,
                    paddingHorizontal: 10,
                    paddingVertical: 8,
                    fontSize: 13,
                  }}
                />
                <TouchableOpacity
                  onPress={async () => {
                    const msg = (drafts[f.id] || "").trim() || undefined;
                    await onAction(f.id, "unban", msg);
                    setDrafts((p) => ({ ...p, [f.id]: "" }));
                  }}
                  style={{
                    backgroundColor: c.success,
                    paddingHorizontal: 12,
                    borderRadius: 8,
                    justifyContent: "center",
                  }}
                >
                  <Text style={{ color: "#fff", fontSize: 12, fontWeight: "700" }}>
                    {t("admin.unbanUser")}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
            {isOpen && (
              <>
                <View style={{ flexDirection: "row", marginTop: 10, gap: 6 }}>
                  <TextInput
                    value={drafts[f.id] || ""}
                    onChangeText={(v) => setDrafts((p) => ({ ...p, [f.id]: v }))}
                    placeholder={t("admin.flagReplyPlaceholder")}
                    placeholderTextColor={c.mutedForeground}
                    style={{
                      flex: 1,
                      borderWidth: 1,
                      borderColor: c.border,
                      backgroundColor: c.background,
                      color: c.foreground,
                      borderRadius: 8,
                      paddingHorizontal: 10,
                      paddingVertical: 8,
                      fontSize: 13,
                    }}
                  />
                  <TouchableOpacity
                    onPress={async () => {
                      const msg = (drafts[f.id] || "").trim();
                      if (!msg) return;
                      await onAction(f.id, "reply", msg);
                      setDrafts((p) => ({ ...p, [f.id]: "" }));
                    }}
                    style={{
                      backgroundColor: c.primary,
                      paddingHorizontal: 12,
                      borderRadius: 8,
                      justifyContent: "center",
                    }}
                  >
                    <Feather name="send" size={14} color="#fff" />
                  </TouchableOpacity>
                </View>
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                  {f.userId && (
                    <TouchableOpacity
                      onPress={async () => {
                        const msg = (drafts[f.id] || "").trim() || undefined;
                        await onAction(f.id, "warn", msg);
                        setDrafts((p) => ({ ...p, [f.id]: "" }));
                      }}
                      style={{
                        backgroundColor: c.warning,
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: 8,
                      }}
                    >
                      <Text style={{ color: "#fff", fontSize: 11, fontWeight: "700" }}>
                        {t("admin.warnUser")}
                      </Text>
                    </TouchableOpacity>
                  )}
                  {f.userId && (
                    <TouchableOpacity
                      onPress={() => doBan(f)}
                      style={{
                        backgroundColor: c.destructive,
                        paddingHorizontal: 10,
                        paddingVertical: 6,
                        borderRadius: 8,
                      }}
                    >
                      <Text style={{ color: "#fff", fontSize: 11, fontWeight: "700" }}>
                        {t("admin.banUser")}
                      </Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    onPress={() => onAction(f.id, "resolve")}
                    style={{
                      backgroundColor: c.primary,
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 8,
                    }}
                  >
                    <Text style={{ color: "#fff", fontSize: 11, fontWeight: "700" }}>
                      {t("admin.markResolved")}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => onAction(f.id, "dismiss")}
                    style={{
                      backgroundColor: c.muted,
                      paddingHorizontal: 10,
                      paddingVertical: 6,
                      borderRadius: 8,
                      borderWidth: 1,
                      borderColor: c.border,
                    }}
                  >
                    <Text style={{ color: c.foreground, fontSize: 11, fontWeight: "700" }}>
                      {t("admin.dismissFlag")}
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        );
      })}
    </View>
  );
}

function DashboardTab({
  stats,
  recent,
}: {
  stats: DashboardStats | null;
  recent: AuditLog[];
}) {
  const c = useColors();
  const { t } = useTranslation();
  if (!stats) {
    return (
      <View style={{ paddingVertical: 30, alignItems: "center" }}>
        <Text style={{ color: c.mutedForeground }}>{t("admin.noData")}</Text>
      </View>
    );
  }
  const acc = stats.activeModel ? Number(stats.activeModel.accuracy) : 0;
  const cards = [
    { label: t("admin.totalUsers"), value: String(stats.totalUsers), icon: "users" as const, color: c.primary },
    { label: t("admin.activeUsers"), value: String(stats.activeUsers), icon: "user-check" as const, color: c.success },
    { label: t("admin.totalAnalyses"), value: String(stats.totalAnalyses), icon: "file-text" as const, color: c.secondary },
    {
      label: t("admin.modelAccuracy"),
      value: acc ? `${acc.toFixed(1)}%` : "—",
      icon: "trending-up" as const,
      color: "#8B5CF6",
    },
  ];
  return (
    <View style={{ gap: 16 }}>
      <View style={styles.statGrid}>
        {cards.map((s, i) => (
          <View key={i} style={[styles.statCard, { backgroundColor: c.card, borderColor: c.border }]}>
            <View style={[styles.statIcon, { backgroundColor: s.color + "15" }]}>
              <Feather name={s.icon} size={18} color={s.color} />
            </View>
            <Text style={[styles.statValue, { color: c.foreground }]}>{s.value}</Text>
            <Text style={[styles.statLabel, { color: c.mutedForeground }]}>{s.label}</Text>
          </View>
        ))}
      </View>
      <View style={[styles.modelInfo, { backgroundColor: c.card, borderColor: c.border }]}>
        <View style={styles.modelRow}>
          <Feather name="cpu" size={18} color={c.primary} />
          <Text style={[styles.modelTitle, { color: c.foreground }]}>
            {t("admin.activeModelLabel", { version: stats.activeModel?.version ?? t("admin.modelNone") })}
          </Text>
        </View>
        <Text style={[styles.modelSub, { color: c.mutedForeground }]}>
          {stats.activeModel?.datasetSize
            ? t("admin.modelSamples", { count: Number(stats.activeModel.datasetSize).toLocaleString() })
            : "—"}{" "}
          · {acc ? t("admin.modelAccuracyValue", { value: acc.toFixed(1) }) : "—"} ·{" "}
          {t("admin.diseasesCount", { count: stats.diseaseCount })} · {t("admin.symptomsCount", { count: stats.symptomCount })}
        </Text>
      </View>
      <Text style={[styles.subSectionTitle, { color: c.foreground }]}>{t("admin.recentActivity")}</Text>
      {recent.length === 0 && (
        <Text style={{ color: c.mutedForeground, textAlign: "center", paddingVertical: 12 }}>
          {t("admin.noRecentActivity")}
        </Text>
      )}
      {recent.map((log) => (
        <View key={log.id} style={[styles.auditCard, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={[styles.auditDot, { backgroundColor: c.primary }]} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.auditAction, { color: c.foreground }]}>{log.action}</Text>
            <Text style={[styles.auditMeta, { color: c.mutedForeground }]}>
              {log.userName ?? t("admin.systemActor")} · {fmtDateTime(log.createdAt)}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function UsersTab({
  users,
  search,
  onSearch,
  onChanged,
}: {
  users: AdminUser[];
  search: string;
  onSearch: (s: string) => void;
  onChanged: () => Promise<void>;
}) {
  const c = useColors();
  const { t } = useTranslation();
  const confirm = useConfirm();
  const toast = useToast();
  const { user: currentUser } = useAuth();
  // Per-row "Manage" panel state: which user's action panel is open,
  // which action is currently picked in that panel's dropdown, the
  // reason text, whether the dropdown menu itself is showing, and
  // whether a submit is in flight. Single-row-at-a-time keeps the UI
  // calm and avoids tracking parallel drafts across many cards.
  type ModAction = "warn" | "ban" | "unban" | "delete";
  const [openUserId, setOpenUserId] = useState<string | null>(null);
  const [pickedAction, setPickedAction] = useState<ModAction | null>(null);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [submittingMod, setSubmittingMod] = useState(false);

  function actionLabel(a: ModAction): string {
    switch (a) {
      case "warn":
        return t("admin.warnUser");
      case "ban":
        return t("admin.banUser");
      case "unban":
        return t("admin.unbanUser");
      case "delete":
        return t("common.delete");
    }
  }
  function actionColor(a: ModAction | null): string {
    switch (a) {
      case "warn":
        return c.warning;
      case "ban":
      case "delete":
        return c.destructive;
      case "unban":
        return c.success;
      default:
        return c.primary;
    }
  }
  function actionIcon(a: ModAction): keyof typeof Feather.glyphMap {
    switch (a) {
      case "warn":
        return "alert-triangle";
      case "ban":
        return "slash";
      case "unban":
        return "check-circle";
      case "delete":
        return "trash-2";
    }
  }
  function availableActions(u: AdminUser): ModAction[] {
    return u.status === "active" ? ["warn", "ban", "delete"] : ["unban", "delete"];
  }
  function openPanel(u: AdminUser) {
    setOpenUserId(u.id);
    setPickedAction(null);
    setReason("");
    setDropdownOpen(false);
  }
  function closePanel() {
    setOpenUserId(null);
    setPickedAction(null);
    setReason("");
    setDropdownOpen(false);
  }

  async function confirmAction(u: AdminUser) {
    if (!pickedAction) {
      toast.show(t("admin.pickActionFirst"), "warning");
      return;
    }
    const action = pickedAction;
    if (action === "delete") {
      if (u.id === currentUser?.id) {
        toast.show(t("admin.cantDeleteSelf"), "warning");
        return;
      }
      if (u.role === "admin") {
        toast.show(t("admin.cantDeleteAdmin"), "warning");
        return;
      }
      const ok = await confirm({
        title: t("admin.deleteUserTitle"),
        message: t("admin.deleteUserMsg", { name: u.name, email: u.email }),
        confirmText: t("common.delete"),
        destructive: true,
      });
      if (!ok) return;
      setSubmittingMod(true);
      try {
        await api.delete(`/admin/users/${u.id}`, {
          actorId: currentUser?.id,
          actorName: currentUser?.name,
        });
        toast.show(t("admin.userDeleted"), "success");
        closePanel();
        await onChanged();
      } catch (e) {
        toast.show((e as Error).message, "error");
      } finally {
        setSubmittingMod(false);
      }
      return;
    }
    if (action === "unban") {
      const ok = await confirm({
        title: t("admin.unbanTitle"),
        message: t("admin.unbanMsg", { name: u.name }),
        confirmText: t("admin.unbanUser"),
      });
      if (!ok) return;
      setSubmittingMod(true);
      try {
        await api.post(`/admin/users/${u.id}/moderate`, {
          action: "unban",
          actorId: currentUser?.id,
          actorName: currentUser?.name,
        });
        toast.show(t("admin.userReactivated"), "success");
        closePanel();
        await onChanged();
      } catch (e) {
        toast.show((e as Error).message, "error");
      } finally {
        setSubmittingMod(false);
      }
      return;
    }
    // warn or ban — require reason
    const trimmed = reason.trim();
    if (trimmed.length < 5) {
      toast.show(t("admin.moderateReasonRequired"), "warning");
      return;
    }
    const proceed = await confirm({
      title:
        action === "ban"
          ? t("admin.banUserTitle", { name: u.name })
          : t("admin.warnUserTitle", { name: u.name }),
      message: t("admin.confirmActionMsg"),
      confirmText: actionLabel(action),
      destructive: action === "ban",
    });
    if (!proceed) return;
    setSubmittingMod(true);
    try {
      await api.post(`/admin/users/${u.id}/moderate`, {
        action,
        reason: trimmed,
        actorId: currentUser?.id,
        actorName: currentUser?.name,
      });
      toast.show(
        action === "warn"
          ? t("admin.userWarned", { name: u.name })
          : t("admin.userBanned", { name: u.name }),
        "success",
      );
      closePanel();
      await onChanged();
    } catch (e) {
      toast.show((e as Error).message, "error");
    } finally {
      setSubmittingMod(false);
    }
  }

  const [addDoctorOpen, setAddDoctorOpen] = useState(false);

  return (
    <View style={{ gap: 12 }}>
      <View style={[styles.searchBar, { backgroundColor: c.card, borderColor: c.border }]}>
        <Feather name="search" size={16} color={c.mutedForeground} />
        <TextInput
          style={[styles.searchInput, { color: c.foreground }]}
          placeholder={t("admin.searchUsers")}
          placeholderTextColor={c.mutedForeground}
          value={search}
          onChangeText={onSearch}
        />
      </View>
      <TouchableOpacity
        onPress={() => setAddDoctorOpen(true)}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
          backgroundColor: c.secondary,
          paddingVertical: 10,
          borderRadius: 10,
        }}
      >
        <Feather name="user-plus" size={16} color="#fff" />
        <Text style={{ color: "#fff", fontWeight: "700" }}>
          {t("admin.addDoctor")}
        </Text>
      </TouchableOpacity>
      <AddDoctorModal
        visible={addDoctorOpen}
        onClose={() => setAddDoctorOpen(false)}
        onCreated={async () => {
          setAddDoctorOpen(false);
          await onChanged();
        }}
      />
      {users.length === 0 && (
        <Text style={{ color: c.mutedForeground, textAlign: "center", paddingVertical: 20 }}>
          {t("admin.noUsersMatch")}
        </Text>
      )}
      {users.map((u) => (
        <View key={u.id} style={[styles.userCard, { backgroundColor: c.card, borderColor: c.border }]}>
          <View
            style={[
              styles.userAvatar,
              { backgroundColor: u.role === "admin" ? c.secondary : c.primary },
            ]}
          >
            <Text style={styles.userAvatarText}>{u.name.charAt(0)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.userName, { color: c.foreground }]}>{u.name}</Text>
            <Text style={[styles.userEmail, { color: c.mutedForeground }]}>{u.email}</Text>
            <Text style={[styles.userMeta, { color: c.mutedForeground }]}>
              {u.role} · {t("admin.joined", { date: fmtDate(u.createdAt) })}
            </Text>
          </View>
          <View style={{ alignItems: "flex-end", gap: 6 }}>
            <View
              style={[
                styles.statusBtn,
                {
                  backgroundColor: u.status === "active" ? c.success + "15" : c.destructive + "15",
                  borderColor: u.status === "active" ? c.success : c.destructive,
                },
              ]}
            >
              <Text
                style={[
                  styles.statusBtnText,
                  { color: u.status === "active" ? c.success : c.destructive },
                ]}
              >
                {u.status === "active" ? t("admin.statusActive") : t("admin.statusInactive")}
              </Text>
            </View>
            {u.role !== "admin" && u.id !== currentUser?.id && (
              <TouchableOpacity
                onPress={() =>
                  openUserId === u.id ? closePanel() : openPanel(u)
                }
                hitSlop={6}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                  paddingHorizontal: 10,
                  paddingVertical: 6,
                  borderRadius: 8,
                  borderWidth: 1,
                  borderColor: c.border,
                  backgroundColor: c.muted,
                }}
              >
                <Feather
                  name={openUserId === u.id ? "chevron-up" : "settings"}
                  size={12}
                  color={c.foreground}
                />
                <Text
                  style={{
                    fontSize: 11,
                    fontFamily: "Inter_600SemiBold",
                    color: c.foreground,
                  }}
                >
                  {t("admin.manage")}
                </Text>
              </TouchableOpacity>
            )}
          </View>
          {openUserId === u.id && (
            <View
              style={{
                width: "100%",
                marginTop: 12,
                paddingTop: 12,
                borderTopWidth: 1,
                borderTopColor: c.border,
                gap: 10,
              }}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontFamily: "Inter_500Medium",
                  color: c.mutedForeground,
                }}
              >
                {t("admin.chooseAction")}
              </Text>
              {/* Dropdown trigger */}
              <TouchableOpacity
                onPress={() => setDropdownOpen((o) => !o)}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: pickedAction
                    ? actionColor(pickedAction)
                    : c.border,
                  backgroundColor: c.background,
                }}
              >
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
                >
                  {pickedAction && (
                    <Feather
                      name={actionIcon(pickedAction)}
                      size={14}
                      color={actionColor(pickedAction)}
                    />
                  )}
                  <Text
                    style={{
                      color: pickedAction
                        ? actionColor(pickedAction)
                        : c.mutedForeground,
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 13,
                    }}
                  >
                    {pickedAction
                      ? actionLabel(pickedAction)
                      : t("admin.chooseActionPlaceholder")}
                  </Text>
                </View>
                <Feather
                  name={dropdownOpen ? "chevron-up" : "chevron-down"}
                  size={16}
                  color={c.mutedForeground}
                />
              </TouchableOpacity>
              {/* Dropdown menu */}
              {dropdownOpen && (
                <View
                  style={{
                    borderRadius: 10,
                    borderWidth: 1,
                    borderColor: c.border,
                    backgroundColor: c.card,
                    overflow: "hidden",
                  }}
                >
                  {availableActions(u).map((a, idx, arr) => (
                    <TouchableOpacity
                      key={a}
                      onPress={() => {
                        setPickedAction(a);
                        setDropdownOpen(false);
                        if (a === "unban" || a === "delete") setReason("");
                      }}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 8,
                        paddingHorizontal: 12,
                        paddingVertical: 10,
                        borderBottomWidth:
                          idx === arr.length - 1 ? 0 : StyleSheet.hairlineWidth,
                        borderBottomColor: c.border,
                        backgroundColor:
                          pickedAction === a
                            ? actionColor(a) + "10"
                            : "transparent",
                      }}
                    >
                      <Feather
                        name={actionIcon(a)}
                        size={14}
                        color={actionColor(a)}
                      />
                      <Text
                        style={{
                          color: actionColor(a),
                          fontFamily: "Inter_600SemiBold",
                          fontSize: 13,
                        }}
                      >
                        {actionLabel(a)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
              {/* Reason input — only for warn / ban */}
              {(pickedAction === "warn" || pickedAction === "ban") && (
                <>
                  <Text
                    style={{
                      fontSize: 12,
                      color: c.mutedForeground,
                    }}
                  >
                    {t("admin.moderateReasonHint")}
                  </Text>
                  <TextInput
                    value={reason}
                    onChangeText={setReason}
                    placeholder={t("admin.moderateReasonPlaceholder")}
                    placeholderTextColor={c.mutedForeground}
                    multiline
                    numberOfLines={3}
                    style={{
                      borderWidth: 1,
                      borderColor: c.border,
                      backgroundColor: c.background,
                      color: c.foreground,
                      borderRadius: 8,
                      padding: 10,
                      fontSize: 13,
                      minHeight: 70,
                      textAlignVertical: "top",
                    }}
                  />
                </>
              )}
              {/* Action buttons */}
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "flex-end",
                  gap: 8,
                }}
              >
                <TouchableOpacity
                  disabled={submittingMod}
                  onPress={closePanel}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 9,
                    borderRadius: 8,
                    borderWidth: 1,
                    borderColor: c.border,
                  }}
                >
                  <Text
                    style={{
                      color: c.foreground,
                      fontFamily: "Inter_600SemiBold",
                      fontSize: 13,
                    }}
                  >
                    {t("common.cancel")}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  disabled={submittingMod || !pickedAction}
                  onPress={() => confirmAction(u)}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 9,
                    borderRadius: 8,
                    backgroundColor: pickedAction
                      ? actionColor(pickedAction)
                      : c.mutedForeground,
                    opacity: submittingMod || !pickedAction ? 0.6 : 1,
                  }}
                >
                  {submittingMod ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <Text
                      style={{
                        color: "#fff",
                        fontFamily: "Inter_700Bold",
                        fontSize: 13,
                      }}
                    >
                      {t("admin.confirm")}
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      ))}
    </View>
  );
}

function TaxonomyTab({
  diseases,
  symptoms,
  onChanged,
}: {
  diseases: Disease[];
  symptoms: Symptom[];
  onChanged: () => Promise<void>;
}) {
  const c = useColors();
  const { t } = useTranslation();
  const confirm = useConfirm();
  const toast = useToast();
  const { user: currentUser } = useAuth();
  const [tab, setTab] = useState<"diseases" | "symptoms">("diseases");
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");

  const items = tab === "diseases" ? diseases : symptoms;
  const endpoint = tab === "diseases" ? "diseases" : "symptoms";
  const isDiseases = tab === "diseases";

  async function handleAdd() {
    const name = newName.trim();
    if (!name) {
      toast.show(isDiseases ? t("admin.enterDiseaseName") : t("admin.enterSymptomName"), "warning");
      return;
    }
    try {
      await api.post(`/admin/${endpoint}`, {
        name,
        actorId: currentUser?.id,
        actorName: currentUser?.name,
      });
      toast.show(isDiseases ? t("admin.diseaseAdded") : t("admin.symptomAdded"), "success");
      setNewName("");
      setAdding(false);
      await onChanged();
    } catch (e) {
      toast.show((e as Error).message, "error");
    }
  }

  async function handleDelete(item: Disease | Symptom) {
    const ok = await confirm({
      title: t("admin.confirmDeleteTitle"),
      message: t("admin.confirmDeleteMsg", { name: item.name }),
      confirmText: t("common.delete"),
      destructive: true,
    });
    if (!ok) return;
    try {
      await api.delete(`/admin/${endpoint}/${item.id}`, {
        actorId: currentUser?.id,
        actorName: currentUser?.name,
      });
      toast.show(t("admin.deleted"), "success");
      await onChanged();
    } catch (e) {
      toast.show((e as Error).message, "error");
    }
  }

  return (
    <View style={{ gap: 12 }}>
      <View style={[styles.subTabs, { borderColor: c.border }]}>
        {(["diseases", "symptoms"] as const).map((k) => (
          <TouchableOpacity
            key={k}
            style={[styles.subTab, tab === k && { backgroundColor: c.primary }]}
            onPress={() => setTab(k)}
          >
            <Text style={[styles.subTabText, { color: tab === k ? "#fff" : c.mutedForeground }]}>
              {k === "diseases" ? t("admin.diseases") : t("admin.symptoms")}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {adding ? (
        <View style={[styles.addRow, { backgroundColor: c.card, borderColor: c.border }]}>
          <TextInput
            style={[styles.addInput, { color: c.foreground }]}
            placeholder={isDiseases ? t("admin.newDiseasePh") : t("admin.newSymptomPh")}
            placeholderTextColor={c.mutedForeground}
            value={newName}
            onChangeText={setNewName}
            autoFocus
          />
          <TouchableOpacity style={[styles.iconBtn]} onPress={handleAdd}>
            <Feather name="check" size={18} color={c.success} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.iconBtn]}
            onPress={() => {
              setAdding(false);
              setNewName("");
            }}
          >
            <Feather name="x" size={18} color={c.destructive} />
          </TouchableOpacity>
        </View>
      ) : (
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: c.primary }]}
          onPress={() => setAdding(true)}
        >
          <Feather name="plus" size={16} color="#fff" />
          <Text style={styles.addBtnText}>{isDiseases ? t("admin.addDisease") : t("admin.addSymptom")}</Text>
        </TouchableOpacity>
      )}

      {items.length === 0 && (
        <Text style={{ color: c.mutedForeground, textAlign: "center", paddingVertical: 20 }}>
          {t("admin.noEntries")}
        </Text>
      )}
      {items.map((item) => (
        <View
          key={item.id}
          style={[styles.taxonomyCard, { backgroundColor: c.card, borderColor: c.border }]}
        >
          <Text style={[styles.taxonomyName, { color: c.foreground }]}>{item.name}</Text>
          <View style={styles.taxonomyActions}>
            <TouchableOpacity onPress={() => handleDelete(item)} style={styles.iconBtn}>
              <Feather name="trash-2" size={15} color={c.destructive} />
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </View>
  );
}

function ModelsTab({
  models,
  onChanged,
}: {
  models: MlModel[];
  onChanged: () => Promise<void>;
}) {
  const c = useColors();
  const { t } = useTranslation();
  const confirm = useConfirm();
  const toast = useToast();
  const { user: currentUser } = useAuth();

  async function handleActivate(m: MlModel) {
    const ok = await confirm({
      title: t("admin.activateModelTitle"),
      message: t("admin.activateModelMsg", { version: m.version }),
      confirmText: t("admin.activate"),
    });
    if (!ok) return;
    try {
      await api.post(`/admin/models/${m.id}/activate`, {
        actorId: currentUser?.id,
        actorName: currentUser?.name,
      });
      toast.show(t("admin.modelActivated", { version: m.version }), "success");
      await onChanged();
    } catch (e) {
      toast.show((e as Error).message, "error");
    }
  }

  return (
    <View style={{ gap: 12 }}>
      {models.length === 0 && (
        <Text style={{ color: c.mutedForeground, textAlign: "center", paddingVertical: 20 }}>
          {t("admin.noModels")}
        </Text>
      )}
      {models.map((m) => (
        <View
          key={m.id}
          style={[
            styles.modelCard,
            { backgroundColor: c.card, borderColor: m.status === "active" ? c.primary : c.border },
            m.status === "active" && { borderWidth: 2 },
          ]}
        >
          <View style={styles.modelCardHeader}>
            <View>
              <Text style={[styles.modelTag, { color: c.foreground }]}>{m.version}</Text>
              {m.status === "active" && (
                <View style={[styles.activeBadge, { backgroundColor: c.success + "20" }]}>
                  <Text style={[styles.activeBadgeText, { color: c.success }]}>{t("admin.badgeActive")}</Text>
                </View>
              )}
            </View>
            {m.status !== "active" && (
              <TouchableOpacity
                style={[styles.activateBtn, { borderColor: c.primary }]}
                onPress={() => handleActivate(m)}
              >
                <Text style={[styles.activateBtnText, { color: c.primary }]}>{t("admin.activate")}</Text>
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.modelMeta}>
            <MetaRow
              icon="database"
              label={t("admin.metaDataset")}
              value={t("admin.modelSamples", { count: Number(m.datasetSize).toLocaleString() })}
            />
            <MetaRow icon="trending-up" label={t("admin.metaAccuracy")} value={`${Number(m.accuracy).toFixed(1)}%`} />
            <MetaRow icon="calendar" label={t("admin.metaReleased")} value={fmtDate(m.releasedAt)} />
          </View>
        </View>
      ))}
    </View>
  );
}

function MetaRow({
  icon,
  label,
  value,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  value: string;
}) {
  const c = useColors();
  return (
    <View style={styles.metaRow}>
      <Feather name={icon} size={13} color={c.mutedForeground} />
      <Text style={[styles.metaLabel, { color: c.mutedForeground }]}>{label}:</Text>
      <Text style={[styles.metaValue, { color: c.foreground }]}>{value}</Text>
    </View>
  );
}

function AuditTab({
  logs,
  filter,
  onFilter,
}: {
  logs: AuditLog[];
  filter: string;
  onFilter: (s: string) => void;
}) {
  const c = useColors();
  const { t } = useTranslation();
  const dotColor = (action: string) => {
    if (action.includes("USER")) return c.warning;
    if (action.includes("MODEL")) return c.success;
    if (action.includes("DISEASE") || action.includes("SYMPTOM")) return c.primary;
    if (action.includes("PREDICTION") || action.includes("HISTORY")) return c.secondary;
    if (action.includes("LOGIN") || action.includes("REGISTER")) return "#8B5CF6";
    return c.primary;
  };
  return (
    <View style={{ gap: 12 }}>
      <View style={[styles.searchBar, { backgroundColor: c.card, borderColor: c.border }]}>
        <Feather name="filter" size={16} color={c.mutedForeground} />
        <TextInput
          style={[styles.searchInput, { color: c.foreground }]}
          placeholder={t("admin.filterAuditPh")}
          placeholderTextColor={c.mutedForeground}
          value={filter}
          onChangeText={onFilter}
        />
      </View>
      {logs.length === 0 && (
        <Text style={{ color: c.mutedForeground, textAlign: "center", paddingVertical: 20 }}>
          {t("admin.noAuditEntries")}
        </Text>
      )}
      {logs.map((log) => (
        <View key={log.id} style={[styles.auditCard, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={[styles.auditDot, { backgroundColor: dotColor(log.action) }]} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.auditAction, { color: c.foreground }]}>{log.action}</Text>
            <Text style={[styles.auditTarget, { color: c.mutedForeground }]}>{log.target}</Text>
            <Text style={[styles.auditMeta, { color: c.mutedForeground }]}>
              {log.userName ?? t("admin.systemActor")} · {fmtDateTime(log.createdAt)}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

function FeedbackTab({
  feedback,
  adminName,
  onChanged,
}: {
  feedback: DiagnosisFeedbackItem[];
  adminName?: string | null;
  onChanged: () => Promise<void> | void;
}) {
  const c = useColors();
  const { t } = useTranslation();
  const toast = useToast();
  const [filter, setFilter] = useState<"all" | "new" | "incorrect">("new");

  const filtered = feedback.filter((f) => {
    if (filter === "new") return f.adminStatus === "new";
    if (filter === "incorrect") return f.assessment !== "correct";
    return true;
  });

  const filters: { key: "all" | "new" | "incorrect"; label: string }[] = [
    { key: "new", label: t("adminFeedback.filterNew") },
    { key: "incorrect", label: t("adminFeedback.filterIncorrect") },
    { key: "all", label: t("adminFeedback.filterAll") },
  ];

  return (
    <View style={{ gap: 12 }}>
      <Text style={{ color: c.mutedForeground, fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 }}>
        {t("adminFeedback.intro")}
      </Text>
      <View style={{ flexDirection: "row", gap: 8 }}>
        {filters.map((f) => (
          <TouchableOpacity
            key={f.key}
            onPress={() => setFilter(f.key)}
            style={[
              styles.tab,
              filter === f.key
                ? { backgroundColor: c.primary, borderColor: c.primary }
                : { borderColor: c.border },
            ]}
          >
            <Text
              style={[
                styles.tabLabel,
                { color: filter === f.key ? "#fff" : c.mutedForeground },
              ]}
            >
              {f.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {filtered.length === 0 && (
        <Text style={{ color: c.mutedForeground, textAlign: "center", paddingVertical: 20 }}>
          {t("adminFeedback.empty")}
        </Text>
      )}

      {filtered.map((f) => (
        <FeedbackRow key={f.id} item={f} adminName={adminName} onChanged={onChanged} />
      ))}
    </View>
  );
}

function FeedbackRow({
  item: f,
  adminName,
  onChanged,
}: {
  item: DiagnosisFeedbackItem;
  adminName?: string | null;
  onChanged: () => Promise<void> | void;
}) {
  const c = useColors();
  const { t } = useTranslation();
  const toast = useToast();
  const [adminNote, setAdminNote] = useState(f.adminNote ?? "");
  const [busy, setBusy] = useState(false);

  const assessColor =
    f.assessment === "correct"
      ? c.success
      : f.assessment === "partially"
        ? c.warning
        : c.destructive;

  async function review(adminStatus: "reviewed" | "actioned") {
    setBusy(true);
    try {
      await api.patch(`/feedback/${f.id}/review`, {
        adminStatus,
        adminNote: adminNote.trim() || null,
        reviewedByName: adminName ?? null,
      });
      toast.success(t("adminFeedback.updated"));
      await onChanged();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={[styles.auditCard, { backgroundColor: c.card, borderColor: c.border, flexDirection: "column", alignItems: "stretch", gap: 8 }]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <View style={[styles.fbPill, { backgroundColor: assessColor + "20" }]}>
          <Text style={[styles.fbPillText, { color: assessColor }]}>
            {t(`doctorFeedback.${f.assessment}`)}
          </Text>
        </View>
        {f.adminStatus !== "new" && (
          <View style={[styles.fbPill, { backgroundColor: c.secondary + "20" }]}>
            <Text style={[styles.fbPillText, { color: c.secondary }]}>
              {t(`adminFeedback.status_${f.adminStatus}`)}
            </Text>
          </View>
        )}
        <Text style={{ flex: 1, textAlign: "right", color: c.mutedForeground, fontSize: 11, fontFamily: "Inter_400Regular" }}>
          {fmtDateTime(f.updatedAt)}
        </Text>
      </View>

      <Text style={{ color: c.foreground, fontSize: 14, fontFamily: "Inter_600SemiBold" }}>
        {t("adminFeedback.aiPredicted")}: {f.predictedDisease ?? "—"}
      </Text>
      {f.assessment !== "correct" && f.correctedDiagnosis && (
        <Text style={{ color: c.foreground, fontSize: 13, fontFamily: "Inter_400Regular" }}>
          {t("adminFeedback.doctorSays")}: {f.correctedDiagnosis}
        </Text>
      )}
      {f.note ? (
        <Text style={{ color: c.mutedForeground, fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 }}>
          “{f.note}”
        </Text>
      ) : null}
      <Text style={{ color: c.mutedForeground, fontSize: 11, fontFamily: "Inter_400Regular" }}>
        {t("adminFeedback.by", {
          doctor: f.doctorName ?? "—",
          patient: f.patientName ?? "—",
        })}
      </Text>

      <TextInput
        value={adminNote}
        onChangeText={setAdminNote}
        placeholder={t("adminFeedback.adminNotePh")}
        placeholderTextColor={c.mutedForeground}
        multiline
        style={{
          borderWidth: 1,
          borderColor: c.border,
          borderRadius: 10,
          paddingHorizontal: 12,
          paddingVertical: 10,
          minHeight: 52,
          textAlignVertical: "top",
          color: c.foreground,
          backgroundColor: c.background,
          fontSize: 13,
          fontFamily: "Inter_400Regular",
        }}
      />
      {f.reviewedByName ? (
        <Text style={{ color: c.mutedForeground, fontSize: 11, fontFamily: "Inter_400Regular" }}>
          {t("adminFeedback.reviewedBy", { name: f.reviewedByName })}
        </Text>
      ) : null}

      <View style={{ flexDirection: "row", gap: 8, marginTop: 2 }}>
        <TouchableOpacity
          disabled={busy}
          onPress={() => review("reviewed")}
          style={[styles.fbBtn, { borderColor: c.border, opacity: busy ? 0.6 : 1 }]}
        >
          <Feather name="check" size={13} color={c.foreground} />
          <Text style={[styles.fbBtnText, { color: c.foreground }]}>
            {t("adminFeedback.markReviewed")}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          disabled={busy}
          onPress={() => review("actioned")}
          style={[styles.fbBtn, { backgroundColor: c.primary, borderColor: c.primary, opacity: busy ? 0.6 : 1 }]}
        >
          <Feather name="tool" size={13} color="#fff" />
          <Text style={[styles.fbBtnText, { color: "#fff" }]}>
            {t("adminFeedback.markActioned")}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

interface HospitalLite {
  id: string;
  name: string;
  city?: string | null;
  specialties?: string[] | null;
}
interface ClinicLite {
  id: string;
  name: string;
  specialty: string;
  doctorId?: string | null;
  doctorName?: string | null;
}

function AddDoctorModal({
  visible,
  onClose,
  onCreated,
}: {
  visible: boolean;
  onClose: () => void;
  onCreated: () => Promise<void> | void;
}) {
  const c = useColors();
  const { t } = useTranslation();
  const toast = useToast();
  const { user: currentUser } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [bio, setBio] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");

  const [hospitals, setHospitals] = useState<HospitalLite[]>([]);
  const [clinics, setClinics] = useState<ClinicLite[]>([]);
  const [hospitalId, setHospitalId] = useState<string>("");
  const [clinicId, setClinicId] = useState<string>("");
  const [loadingHospitals, setLoadingHospitals] = useState(false);
  const [loadingClinics, setLoadingClinics] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!visible) return;
    setLoadingHospitals(true);
    api
      .get<{ hospitals: HospitalLite[] }>("/hospitals")
      .then((r) => setHospitals(r.hospitals ?? []))
      .catch((e) => toast.show((e as Error).message, "error"))
      .finally(() => setLoadingHospitals(false));
  }, [visible, toast]);

  useEffect(() => {
    if (!hospitalId) {
      setClinics([]);
      setClinicId("");
      setSpecialty("");
      return;
    }
    // New hospital → reset both clinic and specialty (must come from the
    // hospital's offered list).
    setLoadingClinics(true);
    setClinicId("");
    setSpecialty("");
    api
      .get<{ clinics: ClinicLite[] }>(
        `/clinics/by-hospital/${encodeURIComponent(hospitalId)}`,
      )
      .then((r) => setClinics(r.clinics ?? []))
      .catch((e) => toast.show((e as Error).message, "error"))
      .finally(() => setLoadingClinics(false));
  }, [hospitalId, toast]);

  function reset() {
    setName("");
    setEmail("");
    setPassword("");
    setPhone("");
    setSpecialty("");
    setBio("");
    setLicenseNumber("");
    setHospitalId("");
    setClinicId("");
  }

  async function submit() {
    if (!name.trim() || !email.trim() || !password || !specialty.trim() || !hospitalId) {
      toast.show(t("admin.addDoctorMissing"), "warning");
      return;
    }
    if (password.length < 8) {
      toast.show(t("admin.passwordTooShort"), "warning");
      return;
    }
    setSubmitting(true);
    try {
      await api.post("/admin/doctors", {
        name: name.trim(),
        email: email.trim(),
        password,
        phone: phone.trim() || undefined,
        specialty: specialty.trim(),
        bio: bio.trim() || undefined,
        licenseNumber: licenseNumber.trim() || undefined,
        hospitalId,
        clinicId: clinicId || undefined,
        actorId: currentUser?.id,
        actorName: currentUser?.name,
      });
      toast.show(t("admin.doctorCreated"), "success");
      reset();
      await onCreated();
    } catch (e) {
      toast.show((e as Error).message, "error");
    } finally {
      setSubmitting(false);
    }
  }

  const inputStyle = {
    borderWidth: 1,
    borderColor: c.border,
    backgroundColor: c.background,
    color: c.foreground,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  } as const;

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.5)",
          justifyContent: "center",
          padding: 16,
        }}
      >
        <View
          style={{
            backgroundColor: c.card,
            borderRadius: 16,
            maxHeight: "92%",
            overflow: "hidden",
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              padding: 14,
              borderBottomWidth: 1,
              borderBottomColor: c.border,
            }}
          >
            <Text style={{ color: c.foreground, fontSize: 17, fontWeight: "700" }}>
              {t("admin.addDoctorTitle")}
            </Text>
            <TouchableOpacity onPress={onClose} hitSlop={8}>
              <Feather name="x" size={20} color={c.mutedForeground} />
            </TouchableOpacity>
          </View>
          <ScrollView contentContainerStyle={{ padding: 14, gap: 10 }}>
            <Text style={{ color: c.mutedForeground, fontSize: 12 }}>
              {t("admin.addDoctorIntro")}
            </Text>

            <Text style={{ color: c.foreground, fontSize: 12, fontWeight: "600" }}>
              {t("admin.fieldName")} *
            </Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={t("admin.fieldNamePh")}
              placeholderTextColor={c.mutedForeground}
              style={inputStyle}
            />

            <Text style={{ color: c.foreground, fontSize: 12, fontWeight: "600" }}>
              {t("admin.fieldEmail")} *
            </Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="doctor@example.com"
              placeholderTextColor={c.mutedForeground}
              autoCapitalize="none"
              keyboardType="email-address"
              style={inputStyle}
            />

            <Text style={{ color: c.foreground, fontSize: 12, fontWeight: "600" }}>
              {t("admin.fieldPassword")} *
            </Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder={t("admin.fieldPasswordPh")}
              placeholderTextColor={c.mutedForeground}
              secureTextEntry
              style={inputStyle}
            />

            <Text style={{ color: c.foreground, fontSize: 12, fontWeight: "600" }}>
              {t("admin.fieldPhone")}
            </Text>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="+1 555 0100"
              placeholderTextColor={c.mutedForeground}
              keyboardType="phone-pad"
              style={inputStyle}
            />

            <Text style={{ color: c.foreground, fontSize: 12, fontWeight: "600" }}>
              {t("admin.fieldHospital")} *
            </Text>
            {loadingHospitals ? (
              <ActivityIndicator color={c.primary} />
            ) : (
              <View style={{ gap: 6 }}>
                {hospitals.map((h) => {
                  const sel = h.id === hospitalId;
                  return (
                    <TouchableOpacity
                      key={h.id}
                      onPress={() => setHospitalId(h.id)}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 8,
                        borderRadius: 10,
                        borderWidth: 1.5,
                        borderColor: sel ? c.primary : c.border,
                        backgroundColor: sel ? c.primary + "15" : c.background,
                        paddingHorizontal: 12,
                        paddingVertical: 10,
                      }}
                    >
                      <Feather
                        name={sel ? "check-circle" : "circle"}
                        size={16}
                        color={sel ? c.primary : c.mutedForeground}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={{ color: c.foreground, fontSize: 14 }}>{h.name}</Text>
                        {h.city && (
                          <Text style={{ color: c.mutedForeground, fontSize: 11 }}>
                            {h.city}
                          </Text>
                        )}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {hospitalId !== "" && (
              <>
                <Text style={{ color: c.foreground, fontSize: 12, fontWeight: "600" }}>
                  {t("admin.fieldSpecialty")} *
                </Text>
                <Text style={{ color: c.mutedForeground, fontSize: 11 }}>
                  {t("admin.fieldSpecialtyHint")}
                </Text>
                {(() => {
                  const offered =
                    hospitals.find((h) => h.id === hospitalId)?.specialties ?? [];
                  if (offered.length === 0) {
                    return (
                      <Text
                        style={{
                          color: c.mutedForeground,
                          fontSize: 12,
                          fontStyle: "italic",
                        }}
                      >
                        {t("admin.noSpecialties")}
                      </Text>
                    );
                  }
                  return (
                    <View style={{ gap: 6 }}>
                      {offered.map((sp) => {
                        const sel = sp === specialty;
                        return (
                          <TouchableOpacity
                            key={sp}
                            onPress={() => setSpecialty(sp)}
                            style={{
                              flexDirection: "row",
                              alignItems: "center",
                              gap: 8,
                              borderRadius: 10,
                              borderWidth: 1.5,
                              borderColor: sel ? c.primary : c.border,
                              backgroundColor: sel ? c.primary + "15" : c.background,
                              paddingHorizontal: 12,
                              paddingVertical: 10,
                            }}
                          >
                            <Feather
                              name={sel ? "check-circle" : "circle"}
                              size={16}
                              color={sel ? c.primary : c.mutedForeground}
                            />
                            <Text style={{ color: c.foreground, fontSize: 14 }}>
                              {sp}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  );
                })()}

                <Text style={{ color: c.foreground, fontSize: 12, fontWeight: "600" }}>
                  {t("admin.fieldClinic")}
                </Text>
                <Text style={{ color: c.mutedForeground, fontSize: 11 }}>
                  {t("admin.fieldClinicHint")}
                </Text>
                {loadingClinics ? (
                  <ActivityIndicator color={c.primary} />
                ) : clinics.length === 0 ? (
                  <Text style={{ color: c.mutedForeground, fontSize: 12, fontStyle: "italic" }}>
                    {t("admin.noClinics")}
                  </Text>
                ) : (
                  <View style={{ gap: 6 }}>
                    <TouchableOpacity
                      onPress={() => setClinicId("")}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        gap: 8,
                        borderRadius: 10,
                        borderWidth: 1.5,
                        borderColor: clinicId === "" ? c.primary : c.border,
                        backgroundColor: clinicId === "" ? c.primary + "15" : c.background,
                        paddingHorizontal: 12,
                        paddingVertical: 10,
                      }}
                    >
                      <Feather
                        name={clinicId === "" ? "check-circle" : "circle"}
                        size={16}
                        color={clinicId === "" ? c.primary : c.mutedForeground}
                      />
                      <Text style={{ color: c.foreground, fontSize: 13 }}>
                        {t("admin.noClinicAssign")}
                      </Text>
                    </TouchableOpacity>
                    {clinics.map((cl) => {
                      const sel = cl.id === clinicId;
                      const taken = !!cl.doctorId;
                      return (
                        <TouchableOpacity
                          key={cl.id}
                          onPress={() => setClinicId(cl.id)}
                          style={{
                            flexDirection: "row",
                            alignItems: "center",
                            gap: 8,
                            borderRadius: 10,
                            borderWidth: 1.5,
                            borderColor: sel ? c.primary : c.border,
                            backgroundColor: sel ? c.primary + "15" : c.background,
                            paddingHorizontal: 12,
                            paddingVertical: 10,
                          }}
                        >
                          <Feather
                            name={sel ? "check-circle" : "circle"}
                            size={16}
                            color={sel ? c.primary : c.mutedForeground}
                          />
                          <View style={{ flex: 1 }}>
                            <Text style={{ color: c.foreground, fontSize: 14 }}>{cl.name}</Text>
                            <Text style={{ color: c.mutedForeground, fontSize: 11 }}>
                              {cl.specialty}
                              {taken
                                ? ` · ${t("admin.clinicTaken", {
                                    name: cl.doctorName ?? "",
                                  })}`
                                : ""}
                            </Text>
                          </View>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </>
            )}

            <Text style={{ color: c.foreground, fontSize: 12, fontWeight: "600" }}>
              {t("admin.fieldLicense")}
            </Text>
            <TextInput
              value={licenseNumber}
              onChangeText={setLicenseNumber}
              placeholder={t("admin.fieldLicensePh")}
              placeholderTextColor={c.mutedForeground}
              style={inputStyle}
            />

            <Text style={{ color: c.foreground, fontSize: 12, fontWeight: "600" }}>
              {t("admin.fieldBio")}
            </Text>
            <TextInput
              value={bio}
              onChangeText={setBio}
              placeholder={t("admin.fieldBioPh")}
              placeholderTextColor={c.mutedForeground}
              multiline
              numberOfLines={3}
              style={[inputStyle, { minHeight: 70, textAlignVertical: "top" }]}
            />
          </ScrollView>
          <View
            style={{
              flexDirection: "row",
              gap: 8,
              padding: 14,
              borderTopWidth: 1,
              borderTopColor: c.border,
            }}
          >
            <TouchableOpacity
              onPress={onClose}
              disabled={submitting}
              style={{
                flex: 1,
                paddingVertical: 12,
                borderRadius: 10,
                borderWidth: 1,
                borderColor: c.border,
                alignItems: "center",
              }}
            >
              <Text style={{ color: c.foreground, fontWeight: "600" }}>
                {t("common.cancel")}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={submit}
              disabled={submitting}
              style={{
                flex: 1,
                paddingVertical: 12,
                borderRadius: 10,
                backgroundColor: submitting ? c.mutedForeground : c.primary,
                alignItems: "center",
              }}
            >
              {submitting ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={{ color: "#fff", fontWeight: "700" }}>
                  {t("admin.createDoctor")}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function SubsTab({ adminId, adminName }: { adminId?: string; adminName?: string }) {
  const c = useColors();
  const { t } = useTranslation();
  const toast = useToast();
  const confirm = useConfirm();
  const [payments, setPayments] = useState<AdminSubPayment[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState<"pending" | "approved" | "rejected" | "all">("pending");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [viewReceipt, setViewReceipt] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!adminId) return;
    try {
      const res = await api.get<{ payments: AdminSubPayment[] }>(
        `/subscriptions/admin/payments?adminId=${encodeURIComponent(adminId)}&status=${filter}`,
      );
      setPayments(res.payments);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoaded(true);
    }
  }, [adminId, filter, toast]);

  useEffect(() => {
    load();
  }, [load]);

  async function approve(p: AdminSubPayment) {
    if (!adminId) return;
    const ok = await confirm({
      title: t("adminSubs.confirmApproveTitle"),
      message: t("adminSubs.confirmApproveMsg", {
        plan: t(`plans.${p.plan}`),
        user: p.userName,
      }),
      confirmText: t("adminSubs.approve"),
    });
    if (!ok) return;
    setBusyId(p.id);
    try {
      await api.post(`/subscriptions/admin/payments/${p.id}/approve`, {
        adminId,
        adminName: adminName ?? "Admin",
      });
      toast.success(t("adminSubs.approveSuccess"));
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  async function reject(p: AdminSubPayment) {
    if (!adminId) return;
    const ok = await confirm({
      title: t("adminSubs.confirmRejectTitle"),
      message: t("adminSubs.confirmRejectMsg"),
      confirmText: t("adminSubs.reject"),
      destructive: true,
    });
    if (!ok) return;
    setBusyId(p.id);
    try {
      await api.post(`/subscriptions/admin/payments/${p.id}/reject`, {
        adminId,
        adminName: adminName ?? "Admin",
      });
      toast.success(t("adminSubs.rejectSuccess"));
      await load();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusyId(null);
    }
  }

  const filters: typeof filter[] = ["pending", "approved", "rejected", "all"];

  return (
    <View style={{ gap: 12 }}>
      <Text style={[{ color: c.foreground, fontFamily: "Inter_700Bold", fontSize: 18 }]}>
        {t("adminSubs.title")}
      </Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {filters.map((f) => (
          <TouchableOpacity
            key={f}
            onPress={() => setFilter(f)}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: 16,
              borderWidth: 1,
              backgroundColor: filter === f ? c.primary : "transparent",
              borderColor: filter === f ? c.primary : c.border,
            }}
          >
            <Text
              style={{
                color: filter === f ? "#fff" : c.mutedForeground,
                fontSize: 12,
                fontWeight: "600",
              }}
            >
              {t(`adminSubs.${f}`)}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {!loaded && (
        <View style={{ paddingVertical: 30, alignItems: "center" }}>
          <ActivityIndicator color={c.primary} />
        </View>
      )}
      {loaded && payments.length === 0 && (
        <Text style={{ color: c.mutedForeground, textAlign: "center", padding: 20 }}>
          {t("adminSubs.empty")}
        </Text>
      )}

      {payments.map((p) => (
        <View
          key={p.id}
          style={{
            backgroundColor: c.card,
            borderColor: c.border,
            borderWidth: 1,
            borderRadius: 12,
            padding: 14,
            gap: 8,
          }}
        >
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: c.foreground, fontFamily: "Inter_700Bold", fontSize: 15 }}>
                {p.userName}
              </Text>
              <Text style={{ color: c.mutedForeground, fontSize: 11 }}>{p.userEmail}</Text>
            </View>
            <View
              style={{
                paddingHorizontal: 8,
                paddingVertical: 4,
                borderRadius: 6,
                backgroundColor:
                  (p.status === "approved" ? c.success : p.status === "rejected" ? c.destructive : c.warning) +
                  "20",
              }}
            >
              <Text
                style={{
                  color:
                    p.status === "approved" ? c.success : p.status === "rejected" ? c.destructive : c.warning,
                  fontSize: 11,
                  fontWeight: "700",
                }}
              >
                {t(`adminSubs.${p.status}`)}
              </Text>
            </View>
          </View>

          <KV label={t("adminSubs.plan")} value={t(`plans.${p.plan}`)} />
          <KV label={t("adminSubs.amount")} value={`${p.amountEgp} EGP`} />
          <KV label={t("adminSubs.method")} value={p.method.replace(/_/g, " ")} />
          <KV label={t("adminSubs.submitted")} value={fmtDateTimeAdmin(p.submittedAt)} />
          {p.cardHolderName && (
            <KV label={t("adminSubs.cardHolder")} value={p.cardHolderName} />
          )}
          {p.cardLast4 && <KV label={t("adminSubs.cardLast4")} value={`•••• ${p.cardLast4}`} />}
          {p.senderName && <KV label={t("adminSubs.sender")} value={p.senderName} />}
          {p.senderPhone && <KV label={t("adminSubs.senderPhone")} value={p.senderPhone} />}
          {p.notes && <KV label={t("adminSubs.notes")} value={p.notes} />}
          {p.reviewedByName && (
            <Text style={{ color: c.mutedForeground, fontSize: 11, fontStyle: "italic" }}>
              {t("adminSubs.reviewedBy", { name: p.reviewedByName })}
            </Text>
          )}

          {p.receiptDataUrl && (
            <TouchableOpacity
              onPress={() => setViewReceipt(p.receiptDataUrl)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                alignSelf: "flex-start",
                paddingVertical: 6,
              }}
            >
              <Feather name="image" size={14} color={c.primary} />
              <Text style={{ color: c.primary, fontSize: 12, fontWeight: "600" }}>
                {t("adminSubs.viewReceipt")}
              </Text>
            </TouchableOpacity>
          )}

          {p.status === "pending" && (
            <View style={{ flexDirection: "row", gap: 8, marginTop: 4 }}>
              <TouchableOpacity
                onPress={() => approve(p)}
                disabled={busyId === p.id}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  backgroundColor: c.success,
                  borderRadius: 8,
                  alignItems: "center",
                  opacity: busyId === p.id ? 0.6 : 1,
                }}
              >
                <Text style={{ color: "#fff", fontSize: 12, fontWeight: "700" }}>
                  {t("adminSubs.approve")}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => reject(p)}
                disabled={busyId === p.id}
                style={{
                  flex: 1,
                  paddingVertical: 10,
                  backgroundColor: c.destructive,
                  borderRadius: 8,
                  alignItems: "center",
                  opacity: busyId === p.id ? 0.6 : 1,
                }}
              >
                <Text style={{ color: "#fff", fontSize: 12, fontWeight: "700" }}>
                  {t("adminSubs.reject")}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      ))}

      <Modal
        visible={!!viewReceipt}
        transparent
        animationType="fade"
        onRequestClose={() => setViewReceipt(null)}
      >
        <TouchableOpacity
          onPress={() => setViewReceipt(null)}
          activeOpacity={1}
          style={{
            flex: 1,
            backgroundColor: "rgba(0,0,0,0.85)",
            alignItems: "center",
            justifyContent: "center",
            padding: 20,
          }}
        >
          {viewReceipt && (
            // eslint-disable-next-line @typescript-eslint/no-require-imports
            <View style={{ width: "100%", height: "80%" }}>
              {/* react-native Image */}
              {React.createElement(require("react-native").Image, {
                source: { uri: viewReceipt },
                style: { width: "100%", height: "100%" },
                resizeMode: "contain",
              })}
            </View>
          )}
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

function KV({ label, value }: { label: string; value: string }) {
  const c = useColors();
  return (
    <View style={{ flexDirection: "row", gap: 6 }}>
      <Text style={{ color: c.mutedForeground, fontSize: 12, minWidth: 90 }}>{label}</Text>
      <Text style={{ color: c.foreground, fontSize: 12, flex: 1, fontWeight: "500" }}>{value}</Text>
    </View>
  );
}

function fmtDateTimeAdmin(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toLocaleString();
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { paddingHorizontal: 20, paddingBottom: 0, borderBottomWidth: 1 },
  headerTitle: { fontSize: 26, fontFamily: "Inter_700Bold", marginBottom: 12 },
  tabScroll: { marginHorizontal: -20 },
  tabContainer: { paddingHorizontal: 20, gap: 8, paddingBottom: 14 },
  tab: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  tabLabel: { fontSize: 12, fontFamily: "Inter_500Medium" },
  content: { padding: 20, gap: 0 },
  statGrid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 4 },
  statCard: { width: "46%", borderRadius: 14, borderWidth: 1, padding: 14, gap: 6 },
  statIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  statValue: { fontSize: 22, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  modelInfo: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 6 },
  modelRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  modelTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  modelSub: { fontSize: 12, fontFamily: "Inter_400Regular" },
  subSectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold", marginTop: 8 },
  auditCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  auditDot: { width: 8, height: 8, borderRadius: 4, marginTop: 5 },
  auditAction: { fontSize: 13, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  auditTarget: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 2 },
  auditMeta: { fontSize: 11, fontFamily: "Inter_400Regular" },
  fbPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  fbPillText: { fontSize: 10, fontFamily: "Inter_700Bold", textTransform: "uppercase" },
  fbBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  fbBtnText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    gap: 8,
    height: 46,
  },
  searchInput: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
  },
  userAvatar: { width: 40, height: 40, borderRadius: 20, alignItems: "center", justifyContent: "center" },
  userAvatarText: { color: "#fff", fontSize: 16, fontFamily: "Inter_700Bold" },
  userName: { fontSize: 14, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  userEmail: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 2 },
  userMeta: { fontSize: 11, fontFamily: "Inter_400Regular" },
  statusBtn: { borderRadius: 20, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 5 },
  statusBtnText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  subTabs: { flexDirection: "row", borderWidth: 1, borderRadius: 12, overflow: "hidden" },
  subTab: { flex: 1, alignItems: "center", paddingVertical: 10 },
  subTabText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 12,
    paddingVertical: 12,
  },
  addBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  addRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    height: 46,
    gap: 8,
  },
  addInput: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  taxonomyCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
  taxonomyName: { fontSize: 14, fontFamily: "Inter_500Medium", flex: 1 },
  taxonomyActions: { flexDirection: "row", gap: 12 },
  iconBtn: { padding: 4 },
  modelCard: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 10 },
  modelCardHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  modelTag: { fontSize: 18, fontFamily: "Inter_700Bold" },
  activeBadge: { borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3, marginTop: 4 },
  activeBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  activateBtn: { borderRadius: 20, borderWidth: 1.5, paddingHorizontal: 14, paddingVertical: 6 },
  activateBtnText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  modelMeta: { gap: 6 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  metaLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  metaValue: { fontSize: 12, fontFamily: "Inter_500Medium" },
});
