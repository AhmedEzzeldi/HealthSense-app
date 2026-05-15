import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { useFocusEffect } from "expo-router";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/context/AuthContext";

interface ScreenReaderContextValue {
  text: string;
  setText: (text: string) => void;
  clear: () => void;
}

const ScreenReaderContext = createContext<ScreenReaderContextValue | null>(
  null,
);

export function ScreenReaderProvider({ children }: { children: React.ReactNode }) {
  const [text, setTextState] = useState<string>("");

  const setText = useCallback((next: string) => {
    setTextState(next);
  }, []);

  const clear = useCallback(() => setTextState(""), []);

  const value = useMemo(
    () => ({ text, setText, clear }),
    [text, setText, clear],
  );

  return (
    <ScreenReaderContext.Provider value={value}>
      {children}
    </ScreenReaderContext.Provider>
  );
}

export function useScreenReaderContext(): ScreenReaderContextValue {
  const ctx = useContext(ScreenReaderContext);
  if (!ctx) {
    throw new Error("useScreenReaderContext must be used within ScreenReaderProvider");
  }
  return ctx;
}

/**
 * Register the text the floating Screen Reader FAB should narrate while the
 * calling screen is focused. Pass a concise summary (title + key items) — the
 * FAB will speak it via expo-speech in the user's current language.
 *
 * Uses `useFocusEffect` instead of `useEffect` because expo-router tab
 * screens stay mounted when you switch tabs, so a plain mount-effect would
 * never re-register the home tab's text after the user visits another tab
 * and comes back. With focus-effect, the active screen always wins.
 */
export function useReadable(text: string | (() => string), deps: unknown[] = []) {
  const { setText, clear } = useScreenReaderContext();
  const { user } = useAuth();
  const { i18n } = useTranslation();
  const isAdmin = user?.role === "admin";
  const lang = i18n.language;
  useFocusEffect(
    useCallback(() => {
      if (isAdmin) {
        clear();
        return () => {};
      }
      const value = typeof text === "function" ? text() : text;
      setText(value);
      return () => clear();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isAdmin, lang, ...deps]),
  );
}
