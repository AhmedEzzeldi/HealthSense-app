import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import { useSettings, type LanguageCode } from "@/context/SettingsContext";
import { useColors } from "@/hooks/useColors";

const LANGS: Array<{ code: LanguageCode; labelKey: "auth.languageEn" | "auth.languageAr" }> = [
  { code: "en", labelKey: "auth.languageEn" },
  { code: "ar", labelKey: "auth.languageAr" },
];

export function AuthLanguagePicker() {
  const c = useColors();
  const { t } = useTranslation();
  const { settings, update } = useSettings();
  return (
    <View style={[styles.row, { backgroundColor: c.muted, borderColor: c.border }]}>
      {LANGS.map((l) => {
        const active = settings.language === l.code;
        return (
          <TouchableOpacity
            key={l.code}
            onPress={() => update({ language: l.code })}
            accessibilityLabel={t(l.labelKey)}
            accessibilityRole="button"
            style={[
              styles.btn,
              active && { backgroundColor: c.primary },
            ]}
          >
            <Text
              style={[
                styles.text,
                { color: active ? c.primaryForeground : c.foreground },
              ]}
            >
              {t(l.labelKey)}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignSelf: "center",
    borderRadius: 999,
    borderWidth: 1,
    padding: 3,
    gap: 2,
  },
  btn: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  text: { fontSize: 12, fontFamily: "Inter_600SemiBold" },
});
