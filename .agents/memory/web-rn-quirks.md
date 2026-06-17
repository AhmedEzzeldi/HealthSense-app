---
name: React Native Web quirks (HealthSense mobile)
description: Non-obvious react-native-web limitations and the workarounds used in artifacts/mobile.
---

# react-native-web quirks

The HealthSense mobile app (Expo) is previewed on **web** via a canvas iframe, so any
native-only component silently fails there. Verify features on web, not just native.

- **`@react-native-community/datetimepicker` does NOT render on web.** It is installed
  but unusable in the web preview. Date inputs use a custom `Modal` calendar component
  (`components/DateField.tsx`) instead — a day grid + tappable header that switches to a
  year grid for quick birth-year jumps, constrained by min/max date.
  **Why:** the native picker shows nothing on web; users were typing invalid free-text dates.
  **How to apply:** for any new date/time UI, reuse `DateField`, don't reach for the native picker.

- **JS `Date` silently normalizes overflow dates** (`new Date(2003, 24, 3)` → a valid date).
  `DateField.parse()` rejects this by checking the Y/M/D round-trip so strings like
  `2003-25-03` return null instead of a wrong date.

- **`Alert.alert` button callbacks don't fire on web** — use `utils/confirm.ts`
  (window.confirm on web). Already noted in replit.md.
