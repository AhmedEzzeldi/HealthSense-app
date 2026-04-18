import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import colors from "@/constants/colors";

interface Props extends TextInputProps {
  label?: string;
  error?: string;
  leftIcon?: keyof typeof Feather.glyphMap;
  rightIcon?: keyof typeof Feather.glyphMap;
  onRightIconPress?: () => void;
  secureToggle?: boolean;
}

export function AppInput({
  label,
  error,
  leftIcon,
  rightIcon,
  onRightIconPress,
  secureToggle,
  secureTextEntry,
  ...rest
}: Props) {
  const c = colors.light;
  const [showPassword, setShowPassword] = useState(false);
  const [focused, setFocused] = useState(false);

  const isSecure = secureTextEntry && !showPassword;

  return (
    <View style={styles.wrapper}>
      {label && <Text style={[styles.label, { color: c.foreground }]}>{label}</Text>}
      <View
        style={[
          styles.container,
          {
            borderColor: error ? c.destructive : focused ? c.primary : c.border,
            backgroundColor: c.card,
          },
        ]}
      >
        {leftIcon && (
          <Feather
            name={leftIcon}
            size={18}
            color={focused ? c.primary : c.mutedForeground}
            style={styles.leftIcon}
          />
        )}
        <TextInput
          style={[styles.input, { color: c.foreground, fontFamily: "Inter_400Regular" }]}
          placeholderTextColor={c.mutedForeground}
          secureTextEntry={isSecure}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          {...rest}
        />
        {secureToggle && (
          <TouchableOpacity
            onPress={() => setShowPassword(!showPassword)}
            style={styles.rightIconTouch}
          >
            <Feather
              name={showPassword ? "eye-off" : "eye"}
              size={18}
              color={c.mutedForeground}
            />
          </TouchableOpacity>
        )}
        {rightIcon && !secureToggle && (
          <TouchableOpacity onPress={onRightIconPress} style={styles.rightIconTouch}>
            <Feather name={rightIcon} size={18} color={c.mutedForeground} />
          </TouchableOpacity>
        )}
      </View>
      {error && <Text style={[styles.error, { color: c.destructive }]}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { marginBottom: 16 },
  label: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
    marginBottom: 6,
  },
  container: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1.5,
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 50,
  },
  leftIcon: { marginRight: 10 },
  input: { flex: 1, fontSize: 15, paddingVertical: 14 },
  rightIconTouch: { padding: 4, marginLeft: 8 },
  error: { fontSize: 12, marginTop: 4, fontFamily: "Inter_400Regular" },
});
