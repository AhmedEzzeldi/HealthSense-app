// HealthSense palette — light + dark + 3 color-blind safe variants.
// All variants share the same token shape so screens never need conditionals.

const lightBase = {
  text: "#1A1A1A",
  tint: "#0077CC",

  background: "#F7F9FC",
  foreground: "#1A1A1A",

  card: "#FFFFFF",
  cardForeground: "#1A1A1A",

  primary: "#0077CC",
  primaryForeground: "#FFFFFF",

  secondary: "#00A8A8",
  secondaryForeground: "#FFFFFF",

  muted: "#EEF2F7",
  mutedForeground: "#6B7280",

  accent: "#EEF2F7",
  accentForeground: "#1A1A1A",

  destructive: "#E53935",
  destructiveForeground: "#FFFFFF",

  success: "#32C36C",
  successForeground: "#FFFFFF",

  warning: "#FFA726",
  warningForeground: "#FFFFFF",

  border: "#DCE3EC",
  input: "#DCE3EC",

  surface: "#FFFFFF",
  surfaceForeground: "#1A1A1A",
};

const darkBase = {
  text: "#F1F5F9",
  tint: "#5AB1FF",

  background: "#0B1220",
  foreground: "#F1F5F9",

  card: "#162033",
  cardForeground: "#F1F5F9",

  primary: "#5AB1FF",
  primaryForeground: "#0B1220",

  secondary: "#4ADEDE",
  secondaryForeground: "#0B1220",

  muted: "#1E293B",
  mutedForeground: "#94A3B8",

  accent: "#1E293B",
  accentForeground: "#F1F5F9",

  destructive: "#F87171",
  destructiveForeground: "#0B1220",

  success: "#4ADE80",
  successForeground: "#0B1220",

  warning: "#FBBF24",
  warningForeground: "#0B1220",

  border: "#243049",
  input: "#243049",

  surface: "#162033",
  surfaceForeground: "#F1F5F9",
};

// Color-blind friendly palettes — substitute red/green pairs with safer hues.
const protanopiaLight = {
  ...lightBase,
  primary: "#0066CC",
  tint: "#0066CC",
  destructive: "#FF8C00",
  destructiveForeground: "#FFFFFF",
  success: "#0072B2",
  successForeground: "#FFFFFF",
  warning: "#E69F00",
};

const deuteranopiaLight = {
  ...lightBase,
  primary: "#0066CC",
  tint: "#0066CC",
  destructive: "#D55E00",
  destructiveForeground: "#FFFFFF",
  success: "#56B4E9",
  successForeground: "#0B1220",
  warning: "#E69F00",
};

const tritanopiaLight = {
  ...lightBase,
  primary: "#CC0066",
  tint: "#CC0066",
  destructive: "#CC0033",
  destructiveForeground: "#FFFFFF",
  success: "#009E73",
  successForeground: "#FFFFFF",
  warning: "#FFB000",
};

const protanopiaDark = {
  ...darkBase,
  primary: "#56B4E9",
  tint: "#56B4E9",
  destructive: "#FFB000",
  destructiveForeground: "#0B1220",
  success: "#56B4E9",
  successForeground: "#0B1220",
  warning: "#E69F00",
};

const deuteranopiaDark = {
  ...darkBase,
  primary: "#56B4E9",
  tint: "#56B4E9",
  destructive: "#FFB000",
  destructiveForeground: "#0B1220",
  success: "#90C8FF",
  successForeground: "#0B1220",
  warning: "#E69F00",
};

const tritanopiaDark = {
  ...darkBase,
  primary: "#FF6FA1",
  tint: "#FF6FA1",
  destructive: "#FF6FA1",
  destructiveForeground: "#0B1220",
  success: "#5EE5C0",
  successForeground: "#0B1220",
  warning: "#FFD166",
};

export type ColorBlindMode = "none" | "protanopia" | "deuteranopia" | "tritanopia";
export type ColorScheme = "light" | "dark";
export type Palette = typeof lightBase;

export const PALETTES: Record<ColorScheme, Record<ColorBlindMode, Palette>> = {
  light: {
    none: lightBase,
    protanopia: protanopiaLight,
    deuteranopia: deuteranopiaLight,
    tritanopia: tritanopiaLight,
  },
  dark: {
    none: darkBase,
    protanopia: protanopiaDark,
    deuteranopia: deuteranopiaDark,
    tritanopia: tritanopiaDark,
  },
};

export function resolvePalette(
  scheme: ColorScheme,
  cbm: ColorBlindMode,
): Palette {
  return PALETTES[scheme][cbm];
}

const colors = {
  light: lightBase,
  dark: darkBase,
  radius: 10,
};

export default colors;
