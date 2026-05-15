import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { useReadable } from "@/context/ScreenReaderContext";
import { useAuth } from "@/context/AuthContext";
import { useSettings } from "@/context/SettingsContext";
import { useColors } from "@/hooks/useColors";
import { confirm } from "@/utils/confirm";
import { SUPPORTED_LANGUAGES } from "@/i18n";

export default function DoctorSettingsScreen() {
  const c = useColors();
  const { t } = useTranslation();
  useReadable(t("a11y.doctorSettingsSummary"));
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const { settings, update } = useSettings();
  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;

  async function handleLogout() {
    const ok = await confirm({
      title: t("auth.signOut"),
      message: t("auth.signOut") + "?",
      confirmText: t("auth.signOut"),
      destructive: true,
    });
    if (!ok) return;
    await logout();
    router.replace("/(auth)/login");
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={{
        padding: 16,
        gap: 14,
        paddingTop: insets.top + topPaddingWeb + 12,
        paddingBottom: insets.bottom + 90,
      }}
    >
      <Text style={[styles.title, { color: c.foreground }]}>{t("common.settings")}</Text>

      <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
        <Text style={[styles.subhead, { color: c.foreground }]}>{user?.name}</Text>
        <Text style={[styles.meta, { color: c.mutedForeground }]}>{user?.email}</Text>
        <View style={[styles.roleBadge, { backgroundColor: c.secondary + "20" }]}>
          <Text style={[styles.roleText, { color: c.secondary }]}>{t("doctor.roleBadge")}</Text>
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
        <Text style={[styles.section, { color: c.foreground }]}>{t("profile.language")}</Text>
        <View style={styles.langRow}>
          {SUPPORTED_LANGUAGES.map((l) => {
            const active = settings.language === l.code;
            return (
              <TouchableOpacity
                key={l.code}
                onPress={() => update({ language: l.code })}
                style={[
                  styles.langBtn,
                  {
                    backgroundColor: active ? c.secondary : c.muted,
                    borderColor: active ? c.secondary : c.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.langText,
                    { color: active ? c.primaryForeground : c.foreground },
                  ]}
                >
                  {t(`languages.${l.code}`)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
        <View style={styles.toggleRow}>
          <Feather name="volume-2" size={16} color={c.mutedForeground} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.subhead, { color: c.foreground }]}>
              {t("profile.screenReader")}
            </Text>
            <Text style={[styles.meta, { color: c.mutedForeground }]}>
              {t("profile.screenReaderHint")}
            </Text>
          </View>
          <Switch
            value={settings.screenReaderEnabled}
            onValueChange={(v) => update({ screenReaderEnabled: v })}
            trackColor={{ false: c.border, true: c.secondary + "80" }}
            thumbColor={settings.screenReaderEnabled ? c.secondary : c.mutedForeground}
          />
        </View>
      </View>

      <TouchableOpacity
        style={[styles.logout, { borderColor: c.destructive }]}
        onPress={handleLogout}
      >
        <Feather name="log-out" size={18} color={c.destructive} />
        <Text style={[styles.logoutText, { color: c.destructive }]}>
          {t("auth.signOut")}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 22, fontFamily: "Inter_700Bold" },
  card: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 8 },
  subhead: { fontSize: 15, fontFamily: "Inter_700Bold" },
  meta: { fontSize: 12, fontFamily: "Inter_400Regular" },
  section: { fontSize: 13, fontFamily: "Inter_700Bold", marginBottom: 4 },
  roleBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
    marginTop: 4,
  },
  roleText: { fontSize: 11, fontFamily: "Inter_700Bold" },
  langRow: { flexDirection: "row", gap: 8 },
  langBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
  },
  langText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  toggleRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  logout: {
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
