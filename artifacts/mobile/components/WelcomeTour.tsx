import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/context/AuthContext";
import { useSettings } from "@/context/SettingsContext";
import { useColors } from "@/hooks/useColors";

export function WelcomeTour() {
  const c = useColors();
  const { t } = useTranslation();
  const { user } = useAuth();
  const { settings, update, prefsHydrated } = useSettings();
  const [step, setStep] = useState(0);

  // Only render the tour once we've actually loaded this user's
  // server-side preferences. Without this guard, returning users see
  // the modal flash on for one frame (DEFAULTS.hasCompletedTour ===
  // false) and then disappear when the real `true` value arrives.
  const visible =
    !!user &&
    (user.role === "patient" || user.role === "doctor") &&
    prefsHydrated &&
    settings.hasCompletedTour === false;

  if (!visible) return null;

  const isDoctor = user!.role === "doctor";
  const tips = isDoctor
    ? [
        { icon: "activity" as const, title: t("tour.doctorWelcome"), body: t("tour.doctorWelcomeBody") },
        { icon: "calendar" as const, title: t("tabs.appointments"), body: t("tour.doctorAppointmentsTip") },
        { icon: "users" as const, title: t("tabs.patients"), body: t("tour.doctorPatientsTip") },
        { icon: "settings" as const, title: t("common.settings"), body: t("tour.doctorSettingsTip") },
      ]
    : [
        { icon: "heart" as const, title: t("tour.welcome"), body: t("tour.welcomeBody") },
        { icon: "home" as const, title: t("tabs.home"), body: t("tour.homeTip") },
        { icon: "message-square" as const, title: t("tabs.chats"), body: t("tour.chatTip") },
        { icon: "clock" as const, title: t("tabs.history"), body: t("tour.historyTip") },
        { icon: "user" as const, title: t("tabs.profile"), body: t("tour.profileTip") },
      ];
  const total = tips.length;
  const cur = tips[step]!;
  const isLast = step === total - 1;

  function next() {
    if (isLast) {
      void update({ hasCompletedTour: true });
    } else {
      setStep((s) => s + 1);
    }
  }
  function skip() {
    void update({ hasCompletedTour: true });
  }

  return (
    <Modal transparent animationType="fade" visible={visible} onRequestClose={skip}>
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={[styles.iconWrap, { backgroundColor: c.primary + "20" }]}>
            <Feather name={cur.icon} size={28} color={c.primary} />
          </View>
          <Text style={[styles.title, { color: c.foreground }]}>{cur.title}</Text>
          <Text style={[styles.body, { color: c.mutedForeground }]}>{cur.body}</Text>
          <View style={styles.dots}>
            {tips.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  {
                    backgroundColor: i === step ? c.primary : c.border,
                    width: i === step ? 18 : 6,
                  },
                ]}
              />
            ))}
          </View>
          <View style={styles.actions}>
            <Pressable onPress={skip} style={styles.skipBtn}>
              <Text style={[styles.skipText, { color: c.mutedForeground }]}>
                {t("common.skip")}
              </Text>
            </Pressable>
            <Pressable
              onPress={next}
              style={[styles.nextBtn, { backgroundColor: c.primary }]}
            >
              <Text style={[styles.nextText, { color: c.primaryForeground }]}>
                {isLast ? t("tour.finish") : t("common.next")}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 380,
    borderRadius: 18,
    borderWidth: 1,
    padding: 22,
    gap: 12,
    alignItems: "center",
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  title: { fontSize: 18, fontFamily: "Inter_700Bold", textAlign: "center" },
  body: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  dots: { flexDirection: "row", gap: 6, marginTop: 6 },
  dot: { height: 6, borderRadius: 3 },
  actions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    width: "100%",
    marginTop: 8,
  },
  skipBtn: { padding: 10 },
  skipText: { fontSize: 14, fontFamily: "Inter_500Medium" },
  nextBtn: { paddingHorizontal: 22, paddingVertical: 12, borderRadius: 10 },
  nextText: { fontSize: 14, fontFamily: "Inter_700Bold" },
});
