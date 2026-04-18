import * as Haptics from "expo-haptics";
import React from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  type ViewStyle,
} from "react-native";
import colors from "@/constants/colors";

type Variant = "primary" | "secondary" | "outline" | "danger" | "ghost";

interface Props {
  title: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  fullWidth?: boolean;
}

export function AppButton({
  title,
  onPress,
  variant = "primary",
  disabled = false,
  loading = false,
  style,
  fullWidth = false,
}: Props) {
  const c = colors.light;

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  const containerStyle: ViewStyle[] = [styles.base];
  if (variant === "primary") containerStyle.push({ backgroundColor: c.primary });
  if (variant === "secondary") containerStyle.push({ backgroundColor: c.secondary });
  if (variant === "outline") containerStyle.push({ backgroundColor: "transparent", borderWidth: 1.5, borderColor: c.primary });
  if (variant === "danger") containerStyle.push({ backgroundColor: c.destructive });
  if (variant === "ghost") containerStyle.push({ backgroundColor: "transparent" });
  if (disabled || loading) containerStyle.push(styles.disabled);
  if (fullWidth) containerStyle.push({ width: "100%" });
  if (style) containerStyle.push(style);

  const textColor =
    variant === "outline" ? c.primary :
    variant === "ghost" ? c.mutedForeground :
    "#FFFFFF";

  return (
    <TouchableOpacity
      style={containerStyle}
      onPress={handlePress}
      disabled={disabled || loading}
      activeOpacity={0.8}
    >
      {loading ? (
        <ActivityIndicator size="small" color={variant === "outline" ? c.primary : "#fff"} />
      ) : (
        <Text style={[styles.text, { color: textColor }]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 50,
  },
  text: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.2,
  },
  disabled: {
    opacity: 0.5,
  },
});
