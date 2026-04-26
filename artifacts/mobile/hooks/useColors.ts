import { useSettings } from "@/context/SettingsContext";
import colors from "@/constants/colors";

/**
 * Returns the design tokens for the current theme + color-blind mode.
 *
 * Uses SettingsContext if available; falls back to the light palette
 * (used briefly before the SettingsProvider has mounted).
 */
export function useColors() {
  try {
    const { palette } = useSettings();
    return { ...palette, radius: colors.radius };
  } catch {
    return { ...colors.light, radius: colors.radius };
  }
}
