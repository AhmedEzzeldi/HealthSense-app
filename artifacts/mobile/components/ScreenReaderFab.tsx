import { Feather } from "@expo/vector-icons";
import * as Speech from "expo-speech";
import { usePathname } from "expo-router";
import React, { useEffect, useState } from "react";
import { I18nManager, Platform, StyleSheet, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import { useColors } from "@/hooks/useColors";
import { useScreenReaderContext } from "@/context/ScreenReaderContext";

/**
 * Floating "Read this page" button shown on every screen. Reads the text
 * registered by the active screen via `useReadable(...)`. If the screen
 * hasn't registered anything, falls back to a generic prompt so the control
 * is never silent.
 */
export function ScreenReaderFab() {
  const { t, i18n } = useTranslation();
  const c = useColors();
  const { text } = useScreenReaderContext();
  const pathname = usePathname();
  const [speaking, setSpeaking] = useState(false);

  // Stop any narration when the route changes (so leftover speech doesn't
  // trail into the next screen).
  useEffect(() => {
    Speech.stop();
    setSpeaking(false);
  }, [pathname]);

  // Stop on unmount.
  useEffect(() => {
    return () => {
      Speech.stop();
    };
  }, []);

  // Hide on auth pages — no useful content to read on a sign-in form, and
  // it would clash with the keyboard.
  if (pathname?.startsWith("/(auth)") || pathname === "/login" || pathname === "/register" || pathname === "/forgot-password") {
    return null;
  }

  const onPress = () => {
    if (speaking) {
      Speech.stop();
      setSpeaking(false);
      return;
    }
    const toRead = (text && text.trim()) || t("a11y.readNothing");
    const langCode = i18n.language?.startsWith("ar") ? "ar-SA" : "en-US";
    setSpeaking(true);
    Speech.speak(toRead, {
      language: langCode,
      rate: 0.95,
      onDone: () => setSpeaking(false),
      onStopped: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  const isRTL = I18nManager.isRTL;
  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrap,
        // On web the app is centered in a 480-wide column; anchor the FAB
        // inside that column by using absolute relative to the inner box.
        Platform.OS === "web" ? styles.wrapWeb : styles.wrapNative,
        isRTL ? { left: 16 } : { right: 16 },
      ]}
    >
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel={speaking ? t("a11y.stopReading") : t("a11y.readPage")}
        accessibilityHint={t("a11y.readPageHint")}
        onPress={onPress}
        activeOpacity={0.85}
        style={[
          styles.fab,
          {
            backgroundColor: speaking ? c.destructive : c.primary,
            shadowColor: c.foreground,
          },
        ]}
      >
        <Feather
          name={speaking ? "volume-x" : "volume-2"}
          size={22}
          color={c.primaryForeground}
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: "absolute",
    bottom: 100, // clear the tab bar
    zIndex: 50,
    elevation: 50,
  },
  wrapWeb: {},
  wrapNative: {},
  fab: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
});
