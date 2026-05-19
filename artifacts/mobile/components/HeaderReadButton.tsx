import { Feather } from "@expo/vector-icons";
import * as Speech from "expo-speech";
import React, { useEffect, useState } from "react";
import { Platform, StyleSheet, TouchableOpacity } from "react-native";
import { useTranslation } from "react-i18next";
import { useColors } from "@/hooks/useColors";
import { useToast } from "@/components/Toast";

/**
 * On web, expo-speech delegates to window.speechSynthesis. If we pass
 * `language: "ar-SA"` but the browser has no Arabic voice installed, it
 * silently falls back to the default English voice and "reads" the Arabic
 * letters phonetically as English (sounds like reversed gibberish). To
 * prevent that we eagerly load the voice list and explicitly select a
 * matching voice; if none is found we warn the user instead.
 */
function pickWebVoice(lang: string): { voiceURI: string | null; found: boolean } {
  if (Platform.OS !== "web" || typeof window === "undefined") {
    return { voiceURI: null, found: true };
  }
  const synth = window.speechSynthesis;
  if (!synth) return { voiceURI: null, found: false };
  const voices = synth.getVoices() || [];
  const prefix = lang.split("-")[0]!.toLowerCase();
  const exact = voices.find((v) => v.lang?.toLowerCase() === lang.toLowerCase());
  const loose = voices.find((v) => v.lang?.toLowerCase().startsWith(prefix));
  const match = exact || loose;
  return { voiceURI: match?.voiceURI || null, found: !!match };
}

if (Platform.OS === "web" && typeof window !== "undefined" && window.speechSynthesis) {
  window.speechSynthesis.getVoices();
  window.speechSynthesis.onvoiceschanged = () => {
    window.speechSynthesis.getVoices();
  };
}

interface Props {
  /** Function that returns the full text to read. Called on each press so it
   * always reflects the latest screen state. */
  getText: () => string;
}

/**
 * Compact "read this page" button intended for placement inside a screen
 * header. Speaks the provided text via expo-speech in the user's current
 * language (English or Arabic). Replaces the older floating FAB.
 */
export function HeaderReadButton({ getText }: Props) {
  const { t, i18n } = useTranslation();
  const c = useColors();
  const toast = useToast();
  const [speaking, setSpeaking] = useState(false);

  // Stop any narration on unmount so it doesn't trail into the next screen.
  useEffect(() => {
    return () => {
      Speech.stop();
    };
  }, []);

  const onPress = () => {
    if (speaking) {
      Speech.stop();
      setSpeaking(false);
      return;
    }
    const toRead = (getText() || "").trim() || t("a11y.readNothing");
    const isArabic = i18n.language?.startsWith("ar");
    const langCode = isArabic ? "ar-SA" : "en-US";

    const { voiceURI, found } = pickWebVoice(langCode);
    if (Platform.OS === "web" && isArabic && !found) {
      toast.error(t("a11y.noArabicVoice"));
      return;
    }
    if (Platform.OS === "web" && !isArabic && !found) {
      toast.error(t("a11y.noEnglishVoice"));
      return;
    }

    setSpeaking(true);
    Speech.speak(toRead, {
      language: langCode,
      ...(voiceURI ? { voice: voiceURI } : {}),
      rate: 0.95,
      onDone: () => setSpeaking(false),
      onStopped: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      style={styles.btn}
      accessibilityRole="button"
      accessibilityLabel={speaking ? t("a11y.stopReading") : t("a11y.readPage")}
      accessibilityHint={t("a11y.readPageHint")}
      hitSlop={8}
    >
      <Feather
        name={speaking ? "volume-x" : "volume-2"}
        size={22}
        color={speaking ? c.destructive : c.primary}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
});
