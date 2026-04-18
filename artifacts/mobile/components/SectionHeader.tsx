import React from "react";
import { StyleSheet, Text, View } from "react-native";
import colors from "@/constants/colors";

interface Props {
  title: string;
  subtitle?: string;
}

export function SectionHeader({ title, subtitle }: Props) {
  const c = colors.light;
  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: c.foreground }]}>{title}</Text>
      {subtitle && <Text style={[styles.subtitle, { color: c.mutedForeground }]}>{subtitle}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 20 },
  title: { fontSize: 26, fontFamily: "Inter_700Bold", marginBottom: 4 },
  subtitle: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
});
