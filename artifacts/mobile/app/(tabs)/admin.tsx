import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import {
  Alert,
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import colors from "@/constants/colors";

type Tab = "dashboard" | "users" | "diseases" | "models" | "audit";

interface MockUser {
  id: string;
  name: string;
  email: string;
  role: string;
  status: "active" | "inactive";
  createdAt: string;
}

interface AuditLog {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
}

const MOCK_USERS: MockUser[] = [
  { id: "1", name: "Sara Ahmed", email: "sara@example.com", role: "patient", status: "active", createdAt: "2025-03-10" },
  { id: "2", name: "Ahmed Khaled", email: "ahmed@example.com", role: "patient", status: "active", createdAt: "2025-03-15" },
  { id: "3", name: "Nour Hassan", email: "nour@example.com", role: "patient", status: "inactive", createdAt: "2025-02-20" },
  { id: "4", name: "Dr. Admin", email: "admin@healthsense.ai", role: "admin", status: "active", createdAt: "2025-01-01" },
];

const MOCK_AUDIT: AuditLog[] = [
  { id: "1", actor: "admin", action: "USER_DEACTIVATED", target: "user#3", timestamp: "2025-04-15 14:30" },
  { id: "2", actor: "system", action: "MODEL_ACTIVATED", target: "model v2.3.1", timestamp: "2025-04-12 09:00" },
  { id: "3", actor: "admin", action: "DISEASE_ADDED", target: "Malaria", timestamp: "2025-04-10 11:15" },
  { id: "4", actor: "system", action: "PREDICTION_COMPLETED", target: "case#1024", timestamp: "2025-04-09 16:45" },
  { id: "5", actor: "admin", action: "SYMPTOM_EDITED", target: "Fever", timestamp: "2025-04-08 10:20" },
];

const MOCK_MODELS = [
  { id: "m1", tag: "v2.3.1", trainedOn: "SymptomDB v4.2", accuracy: 94.2, status: "active", createdAt: "2025-04-01" },
  { id: "m2", tag: "v2.2.0", trainedOn: "SymptomDB v4.0", accuracy: 91.5, status: "inactive", createdAt: "2025-01-10" },
  { id: "m3", tag: "v2.1.0", trainedOn: "SymptomDB v3.8", accuracy: 89.0, status: "inactive", createdAt: "2024-10-05" },
];

export default function AdminScreen() {
  const c = colors.light;
  const insets = useSafeAreaInsets();
  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;
  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const [userSearch, setUserSearch] = useState("");
  const [users, setUsers] = useState<MockUser[]>(MOCK_USERS);
  const [auditFilter, setAuditFilter] = useState("");

  const tabs: { key: Tab; label: string; icon: keyof typeof Feather.glyphMap }[] = [
    { key: "dashboard", label: "Dashboard", icon: "grid" },
    { key: "users", label: "Users", icon: "users" },
    { key: "diseases", label: "Taxonomy", icon: "book" },
    { key: "models", label: "Models", icon: "cpu" },
    { key: "audit", label: "Audit", icon: "shield" },
  ];

  function toggleUserStatus(id: string) {
    Alert.alert("Confirm", "Change user status?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Confirm",
        onPress: () => {
          setUsers((prev) =>
            prev.map((u) =>
              u.id === id ? { ...u, status: u.status === "active" ? "inactive" : "active" } : u
            )
          );
        },
      },
    ]);
  }

  const filteredUsers = users.filter(
    (u) =>
      u.name.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.email.toLowerCase().includes(userSearch.toLowerCase())
  );

  const filteredAudit = MOCK_AUDIT.filter(
    (a) =>
      auditFilter === "" ||
      a.action.toLowerCase().includes(auditFilter.toLowerCase()) ||
      a.actor.toLowerCase().includes(auditFilter.toLowerCase())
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
        <Text style={[styles.headerTitle, { color: c.foreground }]}>Admin Panel</Text>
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
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 90 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {activeTab === "dashboard" && (
          <DashboardTab users={users} />
        )}
        {activeTab === "users" && (
          <UsersTab
            users={filteredUsers}
            search={userSearch}
            onSearch={setUserSearch}
            onToggleStatus={toggleUserStatus}
          />
        )}
        {activeTab === "diseases" && <TaxonomyTab />}
        {activeTab === "models" && <ModelsTab models={MOCK_MODELS} />}
        {activeTab === "audit" && (
          <AuditTab
            logs={filteredAudit}
            filter={auditFilter}
            onFilter={setAuditFilter}
          />
        )}
      </ScrollView>
    </View>
  );
}

function DashboardTab({ users }: { users: MockUser[] }) {
  const c = colors.light;
  const activeUsers = users.filter((u) => u.status === "active").length;
  const stats = [
    { label: "Total Users", value: String(users.length), icon: "users" as const, color: c.primary },
    { label: "Active Users", value: String(activeUsers), icon: "user-check" as const, color: c.success },
    { label: "Total Cases", value: "1,248", icon: "file-text" as const, color: c.secondary },
    { label: "Model Accuracy", value: "94.2%", icon: "trending-up" as const, color: "#8B5CF6" },
  ];
  return (
    <View style={{ gap: 16 }}>
      <View style={styles.statGrid}>
        {stats.map((s, i) => (
          <View
            key={i}
            style={[styles.statCard, { backgroundColor: c.card, borderColor: c.border }]}
          >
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
          <Text style={[styles.modelTitle, { color: c.foreground }]}>Active Model: v2.3.1</Text>
        </View>
        <Text style={[styles.modelSub, { color: c.mutedForeground }]}>
          Trained on SymptomDB v4.2 · 94.2% accuracy · Deployed Apr 2025
        </Text>
      </View>
      <Text style={[styles.subSectionTitle, { color: c.foreground }]}>Recent Activity</Text>
      {MOCK_AUDIT.slice(0, 3).map((log) => (
        <View key={log.id} style={[styles.auditCard, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={[styles.auditDot, { backgroundColor: c.primary }]} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.auditAction, { color: c.foreground }]}>{log.action}</Text>
            <Text style={[styles.auditMeta, { color: c.mutedForeground }]}>
              {log.actor} · {log.timestamp}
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
  onToggleStatus,
}: {
  users: MockUser[];
  search: string;
  onSearch: (s: string) => void;
  onToggleStatus: (id: string) => void;
}) {
  const c = colors.light;
  return (
    <View style={{ gap: 12 }}>
      <View style={[styles.searchBar, { backgroundColor: c.card, borderColor: c.border }]}>
        <Feather name="search" size={16} color={c.mutedForeground} />
        <TextInput
          style={[styles.searchInput, { color: c.foreground }]}
          placeholder="Search users..."
          placeholderTextColor={c.mutedForeground}
          value={search}
          onChangeText={onSearch}
        />
      </View>
      {users.map((u) => (
        <View key={u.id} style={[styles.userCard, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={[styles.userAvatar, { backgroundColor: u.role === "admin" ? c.secondary : c.primary }]}>
            <Text style={styles.userAvatarText}>{u.name.charAt(0)}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.userName, { color: c.foreground }]}>{u.name}</Text>
            <Text style={[styles.userEmail, { color: c.mutedForeground }]}>{u.email}</Text>
            <Text style={[styles.userMeta, { color: c.mutedForeground }]}>
              {u.role} · Joined {u.createdAt}
            </Text>
          </View>
          <TouchableOpacity
            style={[
              styles.statusBtn,
              {
                backgroundColor: u.status === "active" ? c.success + "15" : c.destructive + "15",
                borderColor: u.status === "active" ? c.success : c.destructive,
              },
            ]}
            onPress={() => onToggleStatus(u.id)}
          >
            <Text
              style={[
                styles.statusBtnText,
                { color: u.status === "active" ? c.success : c.destructive },
              ]}
            >
              {u.status === "active" ? "Active" : "Inactive"}
            </Text>
          </TouchableOpacity>
        </View>
      ))}
    </View>
  );
}

const DISEASES_LIST = [
  "Common Cold", "Influenza", "Pneumonia", "Gastroenteritis", "Malaria",
  "Dengue Fever", "Hypertension", "Type 2 Diabetes", "Anemia", "Migraine",
];

const SYMPTOMS_LIST = [
  "Fever", "Headache", "Fatigue", "Cough", "Sore Throat", "Nausea",
  "Vomiting", "Diarrhea", "Muscle Aches", "Shortness of Breath",
];

function TaxonomyTab() {
  const c = colors.light;
  const [tab, setTab] = useState<"diseases" | "symptoms">("diseases");
  const list = tab === "diseases" ? DISEASES_LIST : SYMPTOMS_LIST;

  function handleAdd() {
    Alert.alert("Add Entry", `This would open a form to add a new ${tab === "diseases" ? "disease" : "symptom"} to the taxonomy.`);
  }

  function handleEdit(item: string) {
    Alert.alert("Edit Entry", `Editing: ${item}\n\nIn production, this opens an edit form with confirmation dialog.`);
  }

  function handleDelete(item: string) {
    Alert.alert("Confirm Delete", `Delete "${item}"? This action will be logged in the audit trail.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Delete", style: "destructive", onPress: () => {} },
    ]);
  }

  return (
    <View style={{ gap: 12 }}>
      <View style={[styles.subTabs, { borderColor: c.border }]}>
        {(["diseases", "symptoms"] as const).map((t) => (
          <TouchableOpacity
            key={t}
            style={[
              styles.subTab,
              tab === t && { backgroundColor: c.primary },
            ]}
            onPress={() => setTab(t)}
          >
            <Text style={[styles.subTabText, { color: tab === t ? "#fff" : c.mutedForeground }]}>
              {t === "diseases" ? "Diseases" : "Symptoms"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <TouchableOpacity
        style={[styles.addBtn, { backgroundColor: c.primary }]}
        onPress={handleAdd}
      >
        <Feather name="plus" size={16} color="#fff" />
        <Text style={styles.addBtnText}>Add {tab === "diseases" ? "Disease" : "Symptom"}</Text>
      </TouchableOpacity>
      {list.map((item) => (
        <View key={item} style={[styles.taxonomyCard, { backgroundColor: c.card, borderColor: c.border }]}>
          <Text style={[styles.taxonomyName, { color: c.foreground }]}>{item}</Text>
          <View style={styles.taxonomyActions}>
            <TouchableOpacity onPress={() => handleEdit(item)} style={styles.iconBtn}>
              <Feather name="edit-2" size={15} color={c.primary} />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => handleDelete(item)} style={styles.iconBtn}>
              <Feather name="trash-2" size={15} color={c.destructive} />
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </View>
  );
}

function ModelsTab({ models }: { models: typeof MOCK_MODELS }) {
  const c = colors.light;

  function handleActivate(tag: string) {
    Alert.alert("Activate Model", `Switch to model ${tag}? This will affect all future predictions.`, [
      { text: "Cancel", style: "cancel" },
      { text: "Activate", onPress: () => {} },
    ]);
  }

  return (
    <View style={{ gap: 12 }}>
      <TouchableOpacity
        style={[styles.addBtn, { backgroundColor: c.secondary }]}
        onPress={() => Alert.alert("Upload Model", "In production, this opens a file picker to upload a new model file (.h5 or .pkl format).")}
      >
        <Feather name="upload" size={16} color="#fff" />
        <Text style={styles.addBtnText}>Upload New Model</Text>
      </TouchableOpacity>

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
              <Text style={[styles.modelTag, { color: c.foreground }]}>{m.tag}</Text>
              {m.status === "active" && (
                <View style={[styles.activeBadge, { backgroundColor: c.success + "20" }]}>
                  <Text style={[styles.activeBadgeText, { color: c.success }]}>Active</Text>
                </View>
              )}
            </View>
            {m.status !== "active" && (
              <TouchableOpacity
                style={[styles.activateBtn, { borderColor: c.primary }]}
                onPress={() => handleActivate(m.tag)}
              >
                <Text style={[styles.activateBtnText, { color: c.primary }]}>Activate</Text>
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.modelMeta}>
            <MetaRow icon="database" label="Dataset" value={m.trainedOn} />
            <MetaRow icon="trending-up" label="Accuracy" value={`${m.accuracy}%`} />
            <MetaRow icon="calendar" label="Deployed" value={m.createdAt} />
          </View>
        </View>
      ))}
    </View>
  );
}

function MetaRow({ icon, label, value }: { icon: keyof typeof Feather.glyphMap; label: string; value: string }) {
  const c = colors.light;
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
  const c = colors.light;
  const actionColors: Record<string, string> = {
    USER_DEACTIVATED: c.warning,
    MODEL_ACTIVATED: c.success,
    DISEASE_ADDED: c.primary,
    PREDICTION_COMPLETED: c.secondary,
    SYMPTOM_EDITED: "#8B5CF6",
  };

  return (
    <View style={{ gap: 12 }}>
      <View style={[styles.searchBar, { backgroundColor: c.card, borderColor: c.border }]}>
        <Feather name="filter" size={16} color={c.mutedForeground} />
        <TextInput
          style={[styles.searchInput, { color: c.foreground }]}
          placeholder="Filter by action or actor..."
          placeholderTextColor={c.mutedForeground}
          value={filter}
          onChangeText={onFilter}
        />
      </View>
      {logs.map((log) => (
        <View key={log.id} style={[styles.auditCard, { backgroundColor: c.card, borderColor: c.border }]}>
          <View
            style={[
              styles.auditDot,
              { backgroundColor: actionColors[log.action] || c.primary },
            ]}
          />
          <View style={{ flex: 1 }}>
            <Text style={[styles.auditAction, { color: c.foreground }]}>{log.action}</Text>
            <Text style={[styles.auditTarget, { color: c.mutedForeground }]}>{log.target}</Text>
            <Text style={[styles.auditMeta, { color: c.mutedForeground }]}>
              {log.actor} · {log.timestamp}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

const MOCK_AUDIT_FOR_DASHBOARD = MOCK_AUDIT;

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 0,
    borderBottomWidth: 1,
  },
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
  statGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 4,
  },
  statCard: {
    width: "46%",
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  statIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  statValue: { fontSize: 22, fontFamily: "Inter_700Bold" },
  statLabel: { fontSize: 12, fontFamily: "Inter_400Regular" },
  modelInfo: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 6 },
  modelRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  modelTitle: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  modelSub: { fontSize: 12, fontFamily: "Inter_400Regular" },
  subSectionTitle: { fontSize: 16, fontFamily: "Inter_700Bold", marginTop: 8 },
  auditCard: { flexDirection: "row", alignItems: "flex-start", gap: 10, borderRadius: 12, borderWidth: 1, padding: 12 },
  auditDot: { width: 8, height: 8, borderRadius: 4, marginTop: 5 },
  auditAction: { fontSize: 13, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  auditTarget: { fontSize: 12, fontFamily: "Inter_400Regular", marginBottom: 2 },
  auditMeta: { fontSize: 11, fontFamily: "Inter_400Regular" },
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
  userCard: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 14, borderWidth: 1, padding: 12 },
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
  addBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: 12, paddingVertical: 12 },
  addBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  taxonomyCard: { flexDirection: "row", alignItems: "center", borderRadius: 12, borderWidth: 1, padding: 12 },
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
