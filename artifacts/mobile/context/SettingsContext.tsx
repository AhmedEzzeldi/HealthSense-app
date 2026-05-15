import AsyncStorage from "@react-native-async-storage/async-storage";
import { I18nManager, Platform } from "react-native";
import i18n, { isRTLLanguage } from "@/i18n";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Appearance } from "react-native";
import { api } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import {
  type ColorBlindMode,
  type ColorScheme,
  resolvePalette,
  type Palette,
} from "@/constants/colors";

export type ThemePreference = "light" | "dark" | "system";
export type FontSize = "small" | "medium" | "large" | "xlarge";
export type FontFamilyPref = "default" | "rounded" | "mono";
export type LanguageCode = "en" | "ar";

export interface SettingsState {
  theme: ThemePreference;
  fontSize: FontSize;
  fontFamily: FontFamilyPref;
  colorBlindMode: ColorBlindMode;
  pushEnabled: boolean;
  pushToken: string | null;
  language: LanguageCode;
  screenReaderEnabled: boolean;
  hasCompletedTour: boolean;
}

const DEFAULTS: SettingsState = {
  theme: "system",
  fontSize: "medium",
  fontFamily: "default",
  colorBlindMode: "none",
  pushEnabled: true,
  pushToken: null,
  language: "en",
  screenReaderEnabled: false,
  hasCompletedTour: false,
};

const FONT_SIZE_SCALE: Record<FontSize, number> = {
  small: 0.9,
  medium: 1.0,
  large: 1.15,
  xlarge: 1.3,
};

const FONT_FAMILY_MAP: Record<FontFamilyPref, {
  regular: string;
  medium: string;
  semibold: string;
  bold: string;
}> = {
  default: {
    regular: "Inter_400Regular",
    medium: "Inter_500Medium",
    semibold: "Inter_600SemiBold",
    bold: "Inter_700Bold",
  },
  rounded: {
    regular: "System",
    medium: "System",
    semibold: "System",
    bold: "System",
  },
  mono: {
    regular: "Courier",
    medium: "Courier",
    semibold: "Courier",
    bold: "Courier",
  },
};

interface SettingsContextValue {
  settings: SettingsState;
  update: (partial: Partial<SettingsState>) => Promise<void>;
  scheme: ColorScheme;
  palette: Palette;
  scale: number;
  fonts: typeof FONT_FAMILY_MAP[FontFamilyPref];
  isLoaded: boolean;
  // True once we've finished fetching this user's server-side
  // preferences (or confirmed there's no logged-in user). Components
  // that depend on per-user flags such as `hasCompletedTour` should
  // wait for this before rendering, otherwise they flash with the
  // module-level DEFAULTS while the request is in flight.
  prefsHydrated: boolean;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);
const STORAGE_KEY = "@healthsense:settings";

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [settings, setSettings] = useState<SettingsState>(DEFAULTS);
  const [isLoaded, setIsLoaded] = useState(false);
  // userId whose server-side preferences are currently reflected in
  // `settings`. While this is null the values may still be the static
  // DEFAULTS (e.g. `hasCompletedTour: false`), so guards against
  // flashing first-run UI key off this rather than `settings` itself.
  const [hydratedForUser, setHydratedForUser] = useState<string | null>(null);
  const [systemScheme, setSystemScheme] = useState<ColorScheme>(
    (Appearance.getColorScheme() as ColorScheme) || "light",
  );

  // Listen for system color scheme changes
  useEffect(() => {
    const sub = Appearance.addChangeListener(({ colorScheme }) => {
      setSystemScheme((colorScheme as ColorScheme) || "light");
    });
    return () => sub.remove();
  }, []);

  // Load from local storage immediately
  useEffect(() => {
    (async () => {
      try {
        const cached = await AsyncStorage.getItem(STORAGE_KEY);
        if (cached) {
          const merged = { ...DEFAULTS, ...JSON.parse(cached) };
          setSettings(merged);
          // Initial boot: apply language without reloading the app — the
          // native RTL layout direction picks up automatically on this
          // first paint. Reload only fires on user-initiated changes.
          await applyLanguage(merged.language, { reloadIfRTLChange: false });
        }
      } catch {}
      setIsLoaded(true);
    })();
  }, []);

  // When user logs in, sync from server. We always flip `hydratedForUser`
  // when the request settles (success OR failure) so dependent UI like
  // the welcome tour stops waiting indefinitely on network errors. On
  // logout we clear the marker so the next login re-hydrates cleanly.
  useEffect(() => {
    if (!user) {
      setHydratedForUser(null);
      return;
    }
    const targetId = user.id;
    setHydratedForUser(null);
    (async () => {
      try {
        const res = await api.get<{ preferences: SettingsState }>(
          `/preferences/${encodeURIComponent(targetId)}`,
        );
        const merged = { ...DEFAULTS, ...res.preferences };
        setSettings(merged);
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
      } catch (e) {
        console.warn("[settings] server fetch failed", (e as Error).message);
      } finally {
        setHydratedForUser(targetId);
      }
    })();
  }, [user]);

  const update = useCallback(
    async (partial: Partial<SettingsState>) => {
      const next: SettingsState = { ...settings, ...partial };
      setSettings(next);
      try {
        await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {}
      if (typeof partial.language === "string") {
        // User-initiated language change: reload the app if the native
        // RTL direction needs to flip. Without a reload the layout stays
        // half-LTR / half-RTL until the next cold start.
        await applyLanguage(partial.language, { reloadIfRTLChange: true });
      }
      if (user) {
        try {
          await api.patch(`/preferences/${encodeURIComponent(user.id)}`, partial);
        } catch (e) {
          console.warn("[settings] sync failed", (e as Error).message);
        }
      }
    },
    [settings, user],
  );

  const scheme: ColorScheme =
    settings.theme === "system" ? systemScheme : settings.theme;
  const palette = useMemo(
    () => resolvePalette(scheme, settings.colorBlindMode),
    [scheme, settings.colorBlindMode],
  );
  const scale = FONT_SIZE_SCALE[settings.fontSize];
  const fonts = FONT_FAMILY_MAP[settings.fontFamily];

  const prefsHydrated = !user || hydratedForUser === user.id;

  const value = useMemo(
    () => ({
      settings,
      update,
      scheme,
      palette,
      scale,
      fonts,
      isLoaded,
      prefsHydrated,
    }),
    [settings, update, scheme, palette, scale, fonts, isLoaded, prefsHydrated],
  );

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used inside SettingsProvider");
  return ctx;
}

/**
 * Multiplies a fontSize stylesheet value by the user's text-size scale.
 */
export function useScaledSize(base: number): number {
  const { scale } = useSettings();
  return Math.round(base * scale);
}

async function applyLanguage(
  lang: string,
  opts: { reloadIfRTLChange: boolean } = { reloadIfRTLChange: false },
) {
  try {
    if (i18n.language !== lang) await i18n.changeLanguage(lang);
    const wantRTL = isRTLLanguage(lang);
    if (Platform.OS === "web") {
      if (typeof document !== "undefined") {
        const nextDir = wantRTL ? "rtl" : "ltr";
        document.documentElement.lang = lang;
        document.documentElement.dir = nextDir;
        // On web, the global `dir` flips immediately and React re-renders
        // with the new translations — no full page reload needed. Avoiding
        // `window.location.reload()` keeps language switching instant.
      }
    } else if (I18nManager.isRTL !== wantRTL) {
      I18nManager.allowRTL(wantRTL);
      I18nManager.forceRTL(wantRTL);
      if (opts.reloadIfRTLChange) {
        // Native RN won't apply `forceRTL` until the app reloads. We load
        // expo-updates lazily so a missing/broken install can never blank
        // out the app at module-eval time — the language toggle just
        // degrades to "takes effect on next launch".
        try {
          const Updates: { reloadAsync: () => Promise<void> } = require("expo-updates");
          await Updates.reloadAsync();
        } catch {
          // Expo Go or unconfigured dev client — silent fall-through.
        }
      }
    }
  } catch (e) {
    console.warn("[i18n] applyLanguage failed", (e as Error).message);
  }
}
