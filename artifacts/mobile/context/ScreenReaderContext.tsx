import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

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
 * calling screen is mounted. Pass a concise summary (title + key items) — the
 * FAB will speak it via expo-speech in the user's current language.
 */
export function useReadable(text: string | (() => string), deps: unknown[] = []) {
  const { setText, clear } = useScreenReaderContext();
  useEffect(() => {
    const value = typeof text === "function" ? text() : text;
    setText(value);
    return () => clear();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
