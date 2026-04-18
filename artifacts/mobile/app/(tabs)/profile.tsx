import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import colors from "@/constants/colors";

export default function ProfileScreen() {
  const c = colors.light;
  const insets = useSafeAreaInsets();
  const { user, logout, updateProfile } = useAuth();
  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [saving, setSaving] = useState(false);

  if (!user) {
    return (
      <View style={[styles.center, { backgroundColor: c.background }]}>
        <Text style={[styles.notAuthText, { color: c.foreground }]}>
          Please log in to view your profile.
        </Text>
        <TouchableOpacity onPress={() => router.replace("/(auth)/login")}>
          <Text style={[styles.loginLink, { color: c.primary }]}>Sign In</Text>
        </TouchableOpacity>
      </View>
    );
  }

  async function saveChanges() {
    setSaving(true);
    await updateProfile({ name, phone });
    setSaving(false);
    setEditing(false);
  }

  function cancelEdit() {
    setName(user?.name || "");
    setPhone(user?.phone || "");
    setEditing(false);
  }

  function handleLogout() {
    Alert.alert("Sign Out", "Are you sure you want to sign out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Sign Out",
        style: "destructive",
        onPress: () => {
          logout().then(() => {
            router.replace("/(auth)/login");
          });
        },
      },
    ]);
  }

  async function toggleConsent(
    field: "consentForHistory" | "consentForResearch",
    val: boolean
  ) {
    await updateProfile({ [field]: val });
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        styles.container,
        {
          paddingTop: insets.top + topPaddingWeb + 16,
          paddingBottom: insets.bottom + 90,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <Text style={[styles.headerTitle, { color: c.foreground }]}>Profile</Text>
        <View style={{ flexDirection: "row", gap: 12 }}>
          {editing && (
            <TouchableOpacity onPress={cancelEdit}>
              <Text style={[styles.cancelBtn, { color: c.mutedForeground }]}>Cancel</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={() => {
              if (editing) saveChanges();
              else setEditing(true);
            }}
            disabled={saving}
          >
            <Text style={[styles.editBtn, { color: c.primary }]}>
              {editing ? (saving ? "Saving..." : "Save") : "Edit"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View
        style={[
          styles.avatarSection,
          { backgroundColor: c.card, borderColor: c.border },
        ]}
      >
        <View style={[styles.avatarCircle, { backgroundColor: c.primary }]}>
          <Text style={styles.avatarText}>
            {user.name?.charAt(0)?.toUpperCase() || "U"}
          </Text>
        </View>
        {editing ? (
          <TextInput
            style={[
              styles.nameInput,
              { color: c.foreground, borderColor: c.border },
            ]}
            value={name}
            onChangeText={setName}
            placeholder="Full name"
            placeholderTextColor={c.mutedForeground}
          />
        ) : (
          <Text style={[styles.userName, { color: c.foreground }]}>{user.name}</Text>
        )}
        <Text style={[styles.userEmail, { color: c.mutedForeground }]}>
          {user.email}
        </Text>
        <View
          style={[
            styles.roleBadge,
            {
              backgroundColor:
                user.role === "admin"
                  ? c.secondary + "20"
                  : c.primary + "15",
            },
          ]}
        >
          <Text
            style={[
              styles.roleText,
              {
                color:
                  user.role === "admin" ? c.secondary : c.primary,
              },
            ]}
          >
            {user.role === "admin" ? "Administrator" : "Patient"}
          </Text>
        </View>
      </View>

      <View
        style={[
          styles.section,
          { backgroundColor: c.card, borderColor: c.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: c.foreground }]}>
          Personal Information
        </Text>
        <InfoRow label="Email" value={user.email} icon="mail" />
        <InfoRow
          label="Phone"
          value={editing ? undefined : user.phone || "Not set"}
          icon="phone"
          editable={editing}
          editValue={phone}
          onEdit={setPhone}
          placeholder="Add phone number"
        />
        {user.dob && (
          <InfoRow label="Date of Birth" value={user.dob} icon="calendar" />
        )}
        {user.gender && (
          <InfoRow label="Gender" value={user.gender} icon="user" />
        )}
      </View>

      <View
        style={[
          styles.section,
          { backgroundColor: c.card, borderColor: c.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: c.foreground }]}>
          Privacy & Consent
        </Text>
        <View style={styles.consentRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.consentLabel, { color: c.foreground }]}>
              Store Check History
            </Text>
            <Text style={[styles.consentSub, { color: c.mutedForeground }]}>
              Save your symptom checks for future reference
            </Text>
          </View>
          <Switch
            value={user.consentForHistory}
            onValueChange={(val) => toggleConsent("consentForHistory", val)}
            trackColor={{ false: c.border, true: c.primary + "80" }}
            thumbColor={user.consentForHistory ? c.primary : c.mutedForeground}
          />
        </View>
        <View style={[styles.divider, { backgroundColor: c.border }]} />
        <View style={styles.consentRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.consentLabel, { color: c.foreground }]}>
              Research Contribution
            </Text>
            <Text style={[styles.consentSub, { color: c.mutedForeground }]}>
              Share anonymized data to improve AI models
            </Text>
          </View>
          <Switch
            value={user.consentForResearch}
            onValueChange={(val) => toggleConsent("consentForResearch", val)}
            trackColor={{ false: c.border, true: c.primary + "80" }}
            thumbColor={
              user.consentForResearch ? c.primary : c.mutedForeground
            }
          />
        </View>
      </View>

      <View
        style={[
          styles.section,
          { backgroundColor: c.card, borderColor: c.border },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: c.foreground }]}>About</Text>
        <InfoRow label="App Version" value="1.0.0" icon="info" />
        <InfoRow label="Model Version" value="v2.3.1 (2025)" icon="cpu" />
      </View>

      <TouchableOpacity
        style={[styles.logoutBtn, { borderColor: c.destructive }]}
        onPress={handleLogout}
        activeOpacity={0.8}
      >
        <Feather name="log-out" size={18} color={c.destructive} />
        <Text style={[styles.logoutText, { color: c.destructive }]}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function InfoRow({
  label,
  value,
  icon,
  editable,
  editValue,
  onEdit,
  placeholder,
}: {
  label: string;
  value?: string;
  icon: keyof typeof Feather.glyphMap;
  editable?: boolean;
  editValue?: string;
  onEdit?: (val: string) => void;
  placeholder?: string;
}) {
  const c = colors.light;
  return (
    <View style={styles.infoRow}>
      <Feather
        name={icon}
        size={15}
        color={c.mutedForeground}
        style={{ marginTop: 1 }}
      />
      <View style={{ flex: 1 }}>
        <Text style={[styles.infoLabel, { color: c.mutedForeground }]}>
          {label}
        </Text>
        {editable && onEdit ? (
          <TextInput
            style={[
              styles.infoEditInput,
              { color: c.foreground, borderBottomColor: c.border },
            ]}
            value={editValue}
            onChangeText={onEdit}
            placeholder={placeholder}
            placeholderTextColor={c.mutedForeground}
          />
        ) : (
          <Text style={[styles.infoValue, { color: c.foreground }]}>
            {value}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, gap: 16 },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  notAuthText: { fontSize: 16, fontFamily: "Inter_500Medium" },
  loginLink: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  headerTitle: { fontSize: 26, fontFamily: "Inter_700Bold" },
  cancelBtn: { fontSize: 16, fontFamily: "Inter_400Regular" },
  editBtn: { fontSize: 16, fontFamily: "Inter_600SemiBold" },
  avatarSection: {
    alignItems: "center",
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    gap: 8,
  },
  avatarCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  avatarText: { color: "#fff", fontSize: 28, fontFamily: "Inter_700Bold" },
  nameInput: {
    fontSize: 20,
    fontFamily: "Inter_600SemiBold",
    borderBottomWidth: 1,
    paddingBottom: 4,
    minWidth: 150,
    textAlign: "center",
  },
  userName: { fontSize: 20, fontFamily: "Inter_700Bold" },
  userEmail: { fontSize: 14, fontFamily: "Inter_400Regular" },
  roleBadge: { borderRadius: 20, paddingHorizontal: 12, paddingVertical: 4 },
  roleText: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
  section: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: "Inter_700Bold",
    marginBottom: 4,
  },
  infoRow: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  infoLabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    marginBottom: 2,
  },
  infoValue: { fontSize: 14, fontFamily: "Inter_500Medium" },
  infoEditInput: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    borderBottomWidth: 1,
    paddingBottom: 2,
  },
  consentRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  consentLabel: { fontSize: 14, fontFamily: "Inter_500Medium", marginBottom: 2 },
  consentSub: { fontSize: 12, fontFamily: "Inter_400Regular" },
  divider: { height: 1, marginVertical: 4 },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1.5,
    borderRadius: 12,
    paddingVertical: 14,
  },
  logoutText: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
});
