import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import colors from "@/constants/colors";

interface Props {
  confidence: number;
  size?: "sm" | "md";
}

export function ConfidenceBadge({ confidence, size = "md" }: Props) {
  const { t } = useTranslation();
  const c = colors.light;
  const pct = Math.round(confidence * 100);

  let bg = c.success;
  let label = t("confidence.high");
  if (pct < 50) { bg = c.warning; label = t("confidence.low"); }
  else if (pct < 75) { bg = "#FFA726"; label = t("confidence.moderate"); }

  return (
    <View style={[styles.badge, { backgroundColor: bg + "20", borderColor: bg }]}>
      <Text style={[
        styles.text,
        { color: bg, fontSize: size === "sm" ? 11 : 13 }
      ]}>
        {pct}% {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 3,
    alignSelf: "flex-start",
  },
  text: { fontFamily: "Inter_600SemiBold" },
});
