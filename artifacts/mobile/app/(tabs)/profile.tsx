import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  I18nManager,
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
import { useTranslation } from "react-i18next";
import { useReadable } from "@/context/ScreenReaderContext";
import { useAuth, type User } from "@/context/AuthContext";
import { useSettings } from "@/context/SettingsContext";
import { useToast } from "@/components/Toast";
import { useColors } from "@/hooks/useColors";
import { confirm } from "@/utils/confirm";
import { SUPPORTED_LANGUAGES, isRTLLanguage } from "@/i18n";
import {
  ensureNotificationPermission,
  getNativePushToken,
} from "@/services/notificationService";
import { DateField } from "@/components/DateField";

export default function ProfileScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();
  useReadable(t("a11y.profileSummary"));
  const { user, logout, updateProfile } = useAuth();
  const { settings, update } = useSettings();
  const toast = useToast();
  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user?.name || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [dob, setDob] = useState(user?.dateOfBirth || "");
  const [gender, setGender] = useState<"male" | "female" | "other" | "">(user?.gender || "");
  const [saving, setSaving] = useState(false);

  const GENDERS: Array<{ value: "male" | "female" | "other"; label: string }> = [
    { value: "male", label: t("auth.genderMale") },
    { value: "female", label: t("auth.genderFemale") },
    { value: "other", label: t("auth.genderOther") },
  ];

  const THEME_OPTIONS: Array<{ value: "light" | "dark" | "system"; label: string; icon: keyof typeof Feather.glyphMap }> = [
    { value: "system", label: t("profile.themeSystem"), icon: "smartphone" },
    { value: "light", label: t("profile.themeLight"), icon: "sun" },
    { value: "dark", label: t("profile.themeDark"), icon: "moon" },
  ];

  const FONT_SIZE_OPTIONS: Array<{ value: "small" | "medium" | "large" | "xlarge"; label: string }> = [
    { value: "small", label: t("profile.sizeSmall") },
    { value: "medium", label: t("profile.sizeMedium") },
    { value: "large", label: t("profile.sizeLarge") },
    { value: "xlarge", label: t("profile.sizeXLarge") },
  ];

  const COLOR_BLIND_OPTIONS: Array<{ value: "none" | "protanopia" | "deuteranopia" | "tritanopia"; label: string }> = [
    { value: "none", label: t("profile.cbOff") },
    { value: "protanopia", label: t("profile.cbProtan") },
    { value: "deuteranopia", label: t("profile.cbDeuter") },
    { value: "tritanopia", label: t("profile.cbTritan") },
  ];

  const genderLabel = (g: string) => {
    if (g === "male") return t("auth.genderMale");
    if (g === "female") return t("auth.genderFemale");
    if (g === "other") return t("auth.genderOther");
    return g;
  };

  if (!user) {
    return (
      <View style={[styles.center, { backgroundColor: c.background }]}>
        <Text style={[styles.notAuthText, { color: c.foreground }]}>
          {t("auth.pleaseLoginProfile")}
        </Text>
        <TouchableOpacity onPress={() => router.replace("/(auth)/login")}>
          <Text style={[styles.loginLink, { color: c.primary }]}>{t("auth.signIn")}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  async function saveChanges() {
    setSaving(true);
    const res = await updateProfile({
      name,
      phone,
      dateOfBirth: dob || null,
      gender: (gender || null) as User["gender"],
    });
    setSaving(false);
    setEditing(false);
    if (res.success) toast.success(t("profile.profileUpdated"));
    else toast.error(res.error || t("profile.saveFailed"));
  }

  function cancelEdit() {
    setName(user?.name || "");
    setPhone(user?.phone || "");
    setDob(user?.dateOfBirth || "");
    setGender(user?.gender || "");
    setEditing(false);
  }

  async function handleLogout() {
    const ok = await confirm({
      title: t("profile.signOutTitle"),
      message: t("profile.signOutMsg"),
      confirmText: t("profile.signOutTitle"),
      destructive: true,
    });
    if (!ok) return;
    await logout();
    router.replace("/(auth)/login");
  }

  async function toggleConsent(
    field: "consentForHistory" | "consentForResearch",
    val: boolean,
  ) {
    await updateProfile({ [field]: val });
  }

  async function togglePush(val: boolean) {
    if (val) {
      const result = await ensureNotificationPermission();
      if (!result.granted) {
        toast.error(result.reason || t("profile.pushPermRequired"));
        return;
      }
      const token = await getNativePushToken();
      await update({ pushEnabled: true, pushToken: token });
      toast.success(t("profile.pushEnabled"));
    } else {
      await update({ pushEnabled: false });
      toast.info(t("profile.pushDisabled"));
    }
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
        <Text style={[styles.headerTitle, { color: c.foreground }]}>{t("profile.title")}</Text>
        <View style={{ flexDirection: "row", gap: 12 }}>
          {editing && (
            <TouchableOpacity onPress={cancelEdit}>
              <Text style={[styles.cancelBtn, { color: c.mutedForeground }]}>
                {t("common.cancel")}
              </Text>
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
              {editing ? (saving ? t("profile.saving") : t("common.save")) : t("common.edit")}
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
          <Text style={[styles.avatarText, { color: c.primaryForeground }]}>
            {user.name?.charAt(0)?.toUpperCase() || t("common.userInitialFallback")}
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
            placeholder={t("auth.name")}
            placeholderTextColor={c.mutedForeground}
          />
        ) : (
          <Text style={[styles.userName, { color: c.foreground }]} numberOfLines={1}>
            {user.name}
          </Text>
        )}
        <Text
          style={[styles.userEmail, { color: c.mutedForeground }]}
          numberOfLines={1}
        >
          {user.email}
        </Text>
        <View
          style={[
            styles.roleBadge,
            {
              backgroundColor:
                user.role === "admin" ? c.secondary + "20" : c.primary + "15",
            },
          ]}
        >
          <Text
            style={[
              styles.roleText,
              { color: user.role === "admin" ? c.secondary : c.primary },
            ]}
          >
            {user.role === "admin"
              ? t("common.administrator")
              : user.role === "doctor"
                ? t("common.doctor")
                : t("common.patient")}
          </Text>
        </View>
      </View>

      <Section title={t("profile.personalInfo")}>
        <InfoRow label={t("auth.email")} value={user.email} icon="mail" />
        <InfoRow
          label={t("auth.phone")}
          value={editing ? undefined : user.phone || t("common.notSet")}
          icon="phone"
          editable={editing}
          editValue={phone}
          onEdit={setPhone}
          placeholder={t("profile.addPhonePh")}
        />
        {editing ? (
          <DateField
            label={t("auth.dateOfBirth")}
            value={dob}
            onChange={setDob}
            placeholder={t("profile.dobPh")}
          />
        ) : (
          <InfoRow
            label={t("auth.dateOfBirth")}
            value={user.dateOfBirth || t("common.notSet")}
            icon="calendar"
          />
        )}
        {editing ? (
          <View style={{ gap: 6, marginTop: 4 }}>
            <Text style={[styles.subhead, { color: c.mutedForeground }]}>
              {t("auth.gender")}
            </Text>
            <View style={styles.segGroup}>
              {GENDERS.map((g) => {
                const active = gender === g.value;
                return (
                  <TouchableOpacity
                    key={g.value}
                    style={[
                      styles.segItem,
                      {
                        backgroundColor: active ? c.primary : c.muted,
                        borderColor: active ? c.primary : c.border,
                      },
                    ]}
                    onPress={() => setGender(g.value)}
                  >
                    <Text
                      style={[
                        styles.segLabel,
                        { color: active ? c.primaryForeground : c.foreground },
                      ]}
                    >
                      {g.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        ) : (
          <InfoRow
            label={t("auth.gender")}
            value={user.gender ? genderLabel(user.gender) : t("common.notSet")}
            icon="user"
          />
        )}
      </Section>

      <Section title={t("profile.language")}>
        <View style={styles.segGroup}>
          {SUPPORTED_LANGUAGES.map((l) => {
            const active = settings.language === l.code;
            return (
              <TouchableOpacity
                key={l.code}
                style={[
                  styles.segItem,
                  {
                    backgroundColor: active ? c.primary : c.muted,
                    borderColor: active ? c.primary : c.border,
                  },
                ]}
                onPress={() => update({ language: l.code })}
              >
                <Text
                  style={[
                    styles.segLabel,
                    { color: active ? c.primaryForeground : c.foreground },
                  ]}
                >
                  {t(`languages.${l.code}`)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </Section>

      {user.role !== "admin" && (
        <Section title={t("profile.accessibility")}>
          <ToggleRow
            icon="volume-2"
            label={t("profile.screenReader")}
            sub={t("profile.screenReaderHint")}
            value={settings.screenReaderEnabled}
            onChange={(v) => update({ screenReaderEnabled: v })}
          />
          <View style={[styles.divider, { backgroundColor: c.border }]} />
          <TouchableOpacity
            style={styles.consentRow}
            onPress={() => update({ hasCompletedTour: false })}
            accessibilityRole="button"
          >
            <Feather name="play-circle" size={16} color={c.mutedForeground} />
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.consentLabel,
                  {
                    color: c.foreground,
                    textAlign: isRTLLanguage(settings.language) ? "right" : "left",
                    writingDirection: isRTLLanguage(settings.language) ? "rtl" : "ltr",
                  },
                ]}
              >
                {t("profile.aboutTour")}
              </Text>
            </View>
            <Feather name="chevron-right" size={18} color={c.mutedForeground} />
          </TouchableOpacity>
        </Section>
      )}

      {user.role === "patient" && (
        <Section title={t("report.title")}>
          <TouchableOpacity
            style={styles.consentRow}
            onPress={() => router.push("/report")}
            accessibilityRole="button"
          >
            <Feather name="alert-triangle" size={18} color={c.warning} />
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  styles.consentLabel,
                  {
                    color: c.foreground,
                    textAlign: isRTLLanguage(settings.language) ? "right" : "left",
                    writingDirection: isRTLLanguage(settings.language) ? "rtl" : "ltr",
                  },
                ]}
              >
                {t("report.openButton")}
              </Text>
              <Text
                style={[
                  styles.subhead,
                  {
                    color: c.mutedForeground,
                    textAlign: isRTLLanguage(settings.language) ? "right" : "left",
                  },
                ]}
              >
                {t("report.openButtonSub")}
              </Text>
            </View>
            <Feather name="chevron-right" size={18} color={c.mutedForeground} />
          </TouchableOpacity>
        </Section>
      )}

      <Section title={t("profile.notifications")}>
        <ToggleRow
          icon="bell"
          label={t("profile.pushTitle")}
          sub={t(user.role === "admin" ? "profile.pushSubAdmin" : "profile.pushSub")}
          value={settings.pushEnabled}
          onChange={togglePush}
        />
      </Section>

      <Section title={t("profile.appearance")}>
        <Text style={[styles.subhead, { color: c.mutedForeground }]}>{t("profile.theme")}</Text>
        <View style={styles.segGroup}>
          {THEME_OPTIONS.map((opt) => {
            const active = settings.theme === opt.value;
            return (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.segItem,
                  {
                    backgroundColor: active ? c.primary : c.muted,
                    borderColor: active ? c.primary : c.border,
                  },
                ]}
                onPress={() => update({ theme: opt.value })}
              >
                <Feather
                  name={opt.icon}
                  size={14}
                  color={active ? c.primaryForeground : c.foreground}
                />
                <Text
                  style={[
                    styles.segLabel,
                    {
                      color: active ? c.primaryForeground : c.foreground,
                    },
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text
          style={[styles.subhead, { color: c.mutedForeground, marginTop: 14 }]}
        >
          {t("profile.textSize")}
        </Text>
        <View style={styles.segGroup}>
          {FONT_SIZE_OPTIONS.map((opt) => {
            const active = settings.fontSize === opt.value;
            return (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.segItem,
                  {
                    backgroundColor: active ? c.primary : c.muted,
                    borderColor: active ? c.primary : c.border,
                  },
                ]}
                onPress={() => update({ fontSize: opt.value })}
              >
                <Text
                  style={[
                    styles.segLabel,
                    {
                      color: active ? c.primaryForeground : c.foreground,
                    },
                  ]}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text
          style={[styles.subhead, { color: c.mutedForeground, marginTop: 14 }]}
        >
          {t("profile.colorBlind")}
        </Text>
        <View style={[styles.segGroup, { flexWrap: "wrap" }]}>
          {COLOR_BLIND_OPTIONS.map((opt) => {
            const active = settings.colorBlindMode === opt.value;
            return (
              <TouchableOpacity
                key={opt.value}
                style={[
                  styles.segItem,
                  {
                    backgroundColor: active ? c.primary : c.muted,
                    borderColor: active ? c.primary : c.border,
                    flexBasis: "48%",
                  },
                ]}
                onPress={() => update({ colorBlindMode: opt.value })}
              >
                <Text
                  style={[
                    styles.segLabel,
                    {
                      color: active ? c.primaryForeground : c.foreground,
                    },
                  ]}
                  numberOfLines={1}
                >
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </Section>

      {user.role !== "admin" && (
        <Section title={t("profile.privacyConsent")}>
          <ToggleRow
            icon="archive"
            label={t("profile.storeHistory")}
            sub={t("profile.storeHistorySub")}
            value={user.consentForHistory}
            onChange={(v) => toggleConsent("consentForHistory", v)}
          />
          <View style={[styles.divider, { backgroundColor: c.border }]} />
          <ToggleRow
            icon="bar-chart-2"
            label={t("profile.researchContrib")}
            sub={t("profile.researchContribSub")}
            value={user.consentForResearch}
            onChange={(v) => toggleConsent("consentForResearch", v)}
          />
        </Section>
      )}

      <Section title={t("profile.about")}>
        <InfoRow label={t("profile.appVersion")} value="1.0.0" icon="info" />
        <InfoRow label={t("profile.modelVersion")} value="v2.3.1 (2026)" icon="cpu" />
      </Section>

      <TouchableOpacity
        style={[styles.logoutBtn, { borderColor: c.destructive }]}
        onPress={handleLogout}
        activeOpacity={0.8}
      >
        <Feather name="log-out" size={18} color={c.destructive} />
        <Text style={[styles.logoutText, { color: c.destructive }]}>
          {t("auth.signOut")}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const c = useColors();
  return (
    <View
      style={[
        styles.section,
        { backgroundColor: c.card, borderColor: c.border },
      ]}
    >
      <Text style={[styles.sectionTitle, { color: c.foreground }]}>{title}</Text>
      {children}
    </View>
  );
}

function ToggleRow({
  icon,
  label,
  sub,
  value,
  onChange,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  sub: string;
  value: boolean;
  onChange: (val: boolean) => void;
}) {
  const c = useColors();
  const { settings } = useSettings();
  const isRTL = isRTLLanguage(settings.language);
  const align = isRTL ? "right" : "left";
  const dir = isRTL ? "rtl" : "ltr";
  return (
    <View style={styles.consentRow}>
      <View style={styles.consentTextCol}>
        <View style={styles.consentTitleRow}>
          <Feather name={icon} size={16} color={c.primary} />
          <Text
            style={[
              styles.consentLabel,
              {
                color: c.foreground,
                textAlign: align,
                writingDirection: dir,
                flex: 1,
              },
            ]}
          >
            {label}
          </Text>
        </View>
        <Text
          style={[
            styles.consentSub,
            { color: c.mutedForeground, textAlign: align, writingDirection: dir },
          ]}
        >
          {sub}
        </Text>
      </View>
      <View style={Platform.OS === "web" ? { direction: "ltr" } : null}>
        <Switch
          value={value}
          onValueChange={onChange}
          trackColor={{ false: c.border, true: c.primary + "80" }}
          thumbColor={value ? c.primary : c.mutedForeground}
          style={styles.consentSwitch}
        />
      </View>
    </View>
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
  const c = useColors();
  return (
    <View style={styles.infoRow}>
      <Feather name={icon} size={15} color={c.mutedForeground} style={{ marginTop: 1 }} />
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
          <Text style={[styles.infoValue, { color: c.foreground }]} numberOfLines={1}>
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
  avatarText: { fontSize: 28, fontFamily: "Inter_700Bold" },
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
  subhead: { fontSize: 12, fontFamily: "Inter_500Medium" },
  segGroup: { flexDirection: "row", gap: 8, marginTop: 6 },
  segItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  segLabel: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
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
  consentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 6,
  },
  consentTextCol: { flex: 1, minWidth: 0 },
  consentTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  consentSwitch: {
    alignSelf: "center",
    transform: [{ scale: Platform.OS === "ios" ? 0.9 : 1 }],
  },
  consentLabel: {
    flexShrink: 1,
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    lineHeight: 20,
  },
  consentSub: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 18,
  },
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
