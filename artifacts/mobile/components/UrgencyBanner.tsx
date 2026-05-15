import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import colors from "@/constants/colors";

interface Props {
  level: "monitor" | "advice" | "urgent";
}

const CONFIG = {
  monitor: {
    icon: "check-circle" as const,
    titleKey: "urgency.monitorTitle",
    descKey: "urgency.monitorDesc",
    bg: "#32C36C20",
    border: "#32C36C",
    text: "#32C36C",
  },
  advice: {
    icon: "alert-circle" as const,
    titleKey: "urgency.adviceTitle",
    descKey: "urgency.adviceDesc",
    bg: "#FFA72620",
    border: "#FFA726",
    text: "#E67E22",
  },
  urgent: {
    icon: "alert-triangle" as const,
    titleKey: "urgency.urgentTitle",
    descKey: "urgency.urgentDesc",
    bg: "#E5393520",
    border: "#E53935",
    text: "#E53935",
  },
};

export function UrgencyBanner({ level }: Props) {
  const { t } = useTranslation();
  const cfg = CONFIG[level];
  return (
    <View style={[styles.container, { backgroundColor: cfg.bg, borderColor: cfg.border }]}>
      <Feather name={cfg.icon} size={20} color={cfg.text} />
      <View style={styles.content}>
        <Text style={[styles.title, { color: cfg.text }]}>{t(cfg.titleKey)}</Text>
        <Text style={[styles.desc, { color: colors.light.foreground }]}>{t(cfg.descKey)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  content: { flex: 1 },
  title: { fontFamily: "Inter_600SemiBold", fontSize: 14, marginBottom: 2 },
  desc: { fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 18 },
});
