import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./en";
import ar from "./ar";

if (!i18n.isInitialized) {
  i18n
    .use(initReactI18next)
    .init({
      resources: { en: { translation: en }, ar: { translation: ar } },
      lng: "en",
      fallbackLng: "en",
      interpolation: { escapeValue: false },
      compatibilityJSON: "v4",
    })
    .catch((e) => console.warn("[i18n] init failed", e));
}

export const SUPPORTED_LANGUAGES = [
  { code: "en", labelEn: "English", labelNative: "English", rtl: false },
  { code: "ar", labelEn: "Arabic", labelNative: "العربية", rtl: true },
] as const;

export type LanguageCode = (typeof SUPPORTED_LANGUAGES)[number]["code"];

export function isRTLLanguage(code: string): boolean {
  return SUPPORTED_LANGUAGES.find((l) => l.code === code)?.rtl ?? false;
}

export default i18n;
