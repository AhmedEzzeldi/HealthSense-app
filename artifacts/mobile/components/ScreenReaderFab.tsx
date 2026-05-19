import { Feather } from "@expo/vector-icons";
import * as Speech from "expo-speech";
import { usePathname } from "expo-router";
import React, { useEffect, useState } from "react";
import { Keyboard, Platform, StyleSheet, TouchableOpacity, View } from "react-native";
import { useSettings } from "@/context/SettingsContext";
import { isRTLLanguage } from "@/i18n";
import { useAuth } from "@/context/AuthContext";
import { useTranslation } from "react-i18next";
import { useColors } from "@/hooks/useColors";
import { useToast } from "@/components/Toast";
import { useScreenReaderContext } from "@/context/ScreenReaderContext";

/**
 * On web, expo-speech delegates to window.speechSynthesis. If we pass
 * `language: "ar-SA"` but the browser has no Arabic voice installed, it
 * silently falls back to the default English voice, which then "reads" the
 * Arabic letters phonetically as English — sounding like reversed gibberish.
 *
 * To prevent that we (a) eagerly load the voice list, (b) explicitly select
 * a matching voice for the requested language, and (c) return whether one
 * was actually found so the caller can warn the user instead of producing
 * nonsense audio.
 */
function pickWebVoice(lang: string): {
  voiceURI: string | null;
  found: boolean;
} {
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

/**
 * The voices list is asynchronously populated on first page load. Subscribe
 * once at module level so getVoices() returns a non-empty list by the time
 * the user taps the FAB.
 */
if (Platform.OS === "web" && typeof window !== "undefined" && window.speechSynthesis) {
  // Trigger initial fetch; on Chromium the list is empty until this resolves.
  window.speechSynthesis.getVoices();
  window.speechSynthesis.onvoiceschanged = () => {
    window.speechSynthesis.getVoices();
  };
}

/**
 * Floating "Read this page" button shown on every screen. Reads the text
 * registered by the active screen via `useReadable(...)`. If the screen
 * hasn't registered anything, falls back to a generic prompt so the control
 * is never silent.
 */
export function ScreenReaderFab() {
  const { t, i18n } = useTranslation();
  const c = useColors();
  const toast = useToast();
  const { text } = useScreenReaderContext();
  const { user } = useAuth();
  const { settings } = useSettings();
  const isRTL = isRTLLanguage(settings.language);
  const pathname = usePathname();
  const [speaking, setSpeaking] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  // Hide the FAB whenever a text input is focused so it doesn't sit on top
  // of the chat composer (or any other keyboard-driven screen) and block
  // typing. On web we listen for focus/blur on input/textarea elements
  // since there's no native Keyboard event.
  useEffect(() => {
    if (Platform.OS === "web") {
      if (typeof document === "undefined") return;
      const isEditable = (el: EventTarget | null): boolean => {
        if (!el || !(el instanceof HTMLElement)) return false;
        const tag = el.tagName;
        return (
          tag === "INPUT" ||
          tag === "TEXTAREA" ||
          el.isContentEditable === true
        );
      };
      const onFocusIn = (e: FocusEvent) => {
        if (isEditable(e.target)) setKeyboardVisible(true);
      };
      const onFocusOut = (e: FocusEvent) => {
        if (isEditable(e.target)) setKeyboardVisible(false);
      };
      document.addEventListener("focusin", onFocusIn);
      document.addEventListener("focusout", onFocusOut);
      return () => {
        document.removeEventListener("focusin", onFocusIn);
        document.removeEventListener("focusout", onFocusOut);
      };
    }
    const showEvent = Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent = Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";
    const showSub = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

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

  // Hide entirely for admin users — they don't need an audio summary, they
  // already know the dashboard layout.
  if (user?.role === "admin") {
    return null;
  }

  // Honour the user's accessibility preference: only show the read-aloud
  // floating button when explicitly enabled in profile/settings.
  if (!settings.screenReaderEnabled) {
    return null;
  }

  // Hide on auth pages — no useful content to read on a sign-in form, and
  // it would clash with the keyboard.
  if (pathname?.startsWith("/(auth)") || pathname === "/login" || pathname === "/register" || pathname === "/forgot-password") {
    return null;
  }

  // Hide on chat screens (sessions list + the symptom-chatbot conversation).
  // The user reads the messages themselves and the FAB just gets in the way.
  if (pathname === "/chats" || pathname?.startsWith("/symptom-wizard")) {
    return null;
  }

  // Hide on the two analysis pages — they have their own dedicated read
  // button in the header so we don't want two overlapping speakers.
  if (pathname === "/results" || pathname?.startsWith("/result-detail")) {
    return null;
  }

  // Get out of the way while the user is typing (chat composer, search
  // boxes, profile fields, etc.).
  if (keyboardVisible) {
    return null;
  }

  // Only render when the active screen has actually registered readable
  // content via `useReadable(...)`. Otherwise the FAB sits on top of pages
  // with nothing to say (forms, blank states, modals), which is just noise.
  if (!text || !text.trim()) {
    return null;
  }

  const onPress = () => {
    if (speaking) {
      Speech.stop();
      setSpeaking(false);
      return;
    }
    const toRead = text.trim();
    const isArabic = i18n.language?.startsWith("ar");
    const langCode = isArabic ? "ar-SA" : "en-US";

    // Web-specific: ensure we have a matching voice. If not, warn the user
    // instead of producing English-phoneme gibberish.
    const { voiceURI, found } = pickWebVoice(langCode);
    if (Platform.OS === "web" && isArabic && !found) {
      toast.error(t("a11y.noArabicVoice"));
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
