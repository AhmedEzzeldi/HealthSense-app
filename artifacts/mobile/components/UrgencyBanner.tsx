import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import colors from "@/constants/colors";

interface Props {
  level: "monitor" | "advice" | "urgent";
}

const CONFIG = {
  monitor: {
    icon: "check-circle" as const,
    title: "Monitor & Rest",
    desc: "Your symptoms are mild. Rest, stay hydrated, and monitor for changes.",
    bg: "#32C36C20",
    border: "#32C36C",
    text: "#32C36C",
  },
  advice: {
    icon: "alert-circle" as const,
    title: "Seek Medical Advice Soon",
    desc: "Consider consulting a healthcare professional within the next 24-48 hours.",
    bg: "#FFA72620",
    border: "#FFA726",
    text: "#E67E22",
  },
  urgent: {
    icon: "alert-triangle" as const,
    title: "Seek Urgent Care Now",
    desc: "Your symptoms may indicate a serious condition. Please seek medical attention immediately.",
    bg: "#E5393520",
    border: "#E53935",
    text: "#E53935",
  },
};

export function UrgencyBanner({ level }: Props) {
  const cfg = CONFIG[level];
  return (
    <View style={[styles.container, { backgroundColor: cfg.bg, borderColor: cfg.border }]}>
      <Feather name={cfg.icon} size={20} color={cfg.text} />
      <View style={styles.content}>
        <Text style={[styles.title, { color: cfg.text }]}>{cfg.title}</Text>
        <Text style={[styles.desc, { color: colors.light.foreground }]}>{cfg.desc}</Text>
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
