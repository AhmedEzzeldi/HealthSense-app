import * as Haptics from "expo-haptics";
import React from "react";
import { StyleSheet, Text, TouchableOpacity } from "react-native";
import colors from "@/constants/colors";

interface Props {
  label: string;
  selected: boolean;
  onPress: () => void;
}

export function SymptomChip({ label, selected, onPress }: Props) {
  const c = colors.light;
  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };
  return (
    <TouchableOpacity
      style={[
        styles.chip,
        {
          backgroundColor: selected ? c.primary : c.card,
          borderColor: selected ? c.primary : c.border,
        },
      ]}
      onPress={handlePress}
      activeOpacity={0.7}
    >
      <Text
        style={[
          styles.label,
          { color: selected ? c.primaryForeground : c.foreground },
        ]}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  chip: {
    borderRadius: 20,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    margin: 4,
  },
  label: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
});
