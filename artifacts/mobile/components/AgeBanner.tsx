import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

export function AgeBanner() {
  const c = useColors();
  const { t } = useTranslation();
  const { user } = useAuth();
  if (!user || user.role !== "patient" || user.dateOfBirth) return null;
  return (
    <TouchableOpacity
      style={[styles.box, { backgroundColor: c.warning + "15", borderColor: c.warning }]}
      onPress={() => router.push("/(tabs)/profile")}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={t("auth.addAge")}
    >
      <Feather name="alert-circle" size={16} color={c.warning} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.text, { color: c.foreground }]}>{t("auth.ageWarning")}</Text>
        <Text style={[styles.cta, { color: c.warning }]}>{t("auth.addAge")} →</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
    padding: 12,
    borderWidth: 1,
    borderRadius: 12,
    marginBottom: 14,
  },
  text: { fontSize: 13, fontFamily: "Inter_500Medium", lineHeight: 18 },
  cta: { fontSize: 12, fontFamily: "Inter_700Bold", marginTop: 4 },
});
