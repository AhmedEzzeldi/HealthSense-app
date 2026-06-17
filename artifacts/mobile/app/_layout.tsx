import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { router, Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import * as Notifications from "expo-notifications";
import React, { useEffect, useRef } from "react";
import { ActivityIndicator, Platform, StatusBar, StyleSheet, Text, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { HistoryProvider } from "@/context/HistoryContext";
import { SettingsProvider } from "@/context/SettingsContext";
import { ChatProvider } from "@/context/ChatContext";
import { SubscriptionProvider } from "@/context/SubscriptionContext";
import { ConfirmProvider, useConfirm } from "@/components/ConfirmDialog";
import { ToastProvider } from "@/components/Toast";
import { ScreenReaderProvider } from "@/context/ScreenReaderContext";
import { ScreenReaderFab } from "@/components/ScreenReaderFab";
import { registerConfirm } from "@/utils/confirm";
import { useColors } from "@/hooks/useColors";
import { useSettings } from "@/context/SettingsContext";

import "@/i18n";

SplashScreen.preventAutoHideAsync();

// --- Global text-size scaling ----------------------------------------------
// We monkey-patch <Text> once globally so any explicit fontSize style is
// multiplied by the user's preferred scale. The scale lives on globalThis so
// it survives Fast Refresh module re-execution, and we read it through a
// getter inside the patched render — never close over a stale local copy.
const TEXT_SCALE_KEY = "__hsTextScale";
const PATCH_FLAG = "__hsTextRenderPatched";
type ScaleHost = Record<string, number | boolean | undefined>;
const scaleHost = globalThis as unknown as ScaleHost;
if (typeof scaleHost[TEXT_SCALE_KEY] !== "number") scaleHost[TEXT_SCALE_KEY] = 1;
function getTextScale(): number {
  const v = scaleHost[TEXT_SCALE_KEY];
  return typeof v === "number" && v > 0 ? v : 1;
}

const TextAny = Text as unknown as {
  render?: (...args: unknown[]) => React.ReactElement | null;
};
if (!scaleHost[PATCH_FLAG] && typeof TextAny.render === "function") {
  scaleHost[PATCH_FLAG] = true;
  const orig = TextAny.render;
  TextAny.render = function patched(...args: unknown[]) {
    const out = orig.apply(this, args);
    const scale = getTextScale();
    if (!out || scale === 1 || !React.isValidElement(out)) return out;
    const props = out.props as { style?: unknown };
    const flat = (StyleSheet.flatten(props.style) || {}) as { fontSize?: number };
    if (typeof flat.fontSize !== "number") return out;
    return React.cloneElement(out as React.ReactElement<{ style?: unknown }>, {
      style: [props.style, { fontSize: flat.fontSize * scale }],
    });
  };
}

function TextScaleBridge() {
  const { scale } = useSettings();
  // Update synchronously during render so the very next Text render sees the
  // new value; SettingsProvider's re-render naturally cascades to all consumers.
  if (scaleHost[TEXT_SCALE_KEY] !== scale) {
    scaleHost[TEXT_SCALE_KEY] = scale;
  }
  return null;
}

if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

const queryClient = new QueryClient();

function RootLayoutNav() {
  const { user, isLoading } = useAuth();
  const hasNavigated = useRef(false);
  const confirmFn = useConfirm();
  const c = useColors();
  const { scheme } = useSettings();

  useEffect(() => {
    registerConfirm(confirmFn);
  }, [confirmFn]);

  // We only want to navigate on AUTH STATE TRANSITIONS (null↔user), not on
  // every user-object update. Without this guard, any in-place user mutation
  // (e.g. toggling a consent switch in Profile, which calls setUser with the
  // updated user) would force `router.replace("/(tabs)")` and kick the user
  // back to the home tab.
  const lastUserId = useRef<string | null>(null);
  const lastRole = useRef<string | null>(null);
  const didInit = useRef(false);
  useEffect(() => {
    if (isLoading) return;
    const currentId = user?.id ?? null;
    const currentRole = user?.role ?? null;
    // Always run once after the initial auth load resolves so an
    // unauthenticated launch is redirected to login (otherwise null===null
    // would match the initial refs and skip navigation, leaving the user
    // stranded on the home tab). After that, skip in-place user updates.
    if (
      didInit.current &&
      currentId === lastUserId.current &&
      currentRole === lastRole.current
    ) {
      return; // same identity, nothing to do (e.g. profile field update)
    }
    didInit.current = true;
    lastUserId.current = currentId;
    lastRole.current = currentRole;
    if (!user) {
      hasNavigated.current = true;
      router.replace("/(auth)/login");
      return;
    }
    hasNavigated.current = false;
    if (user.role === "doctor") {
      router.replace("/(doctor)/appointments");
    } else {
      router.replace("/(tabs)");
    }
  }, [user, isLoading]);

  const stack = (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.background } }}>
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="symptom-wizard" options={{ headerShown: false }} />
      <Stack.Screen name="results" options={{ headerShown: false }} />
      <Stack.Screen name="result-detail" options={{ headerShown: false }} />
      <Stack.Screen name="hospitals" options={{ headerShown: false }} />
      <Stack.Screen name="hospital-detail" options={{ headerShown: false }} />
      <Stack.Screen name="clinic-book" options={{ headerShown: false }} />
      <Stack.Screen name="appointments" options={{ headerShown: false }} />
      <Stack.Screen name="(doctor)" options={{ headerShown: false }} />
      <Stack.Screen name="payment-method" options={{ headerShown: false }} />
      <Stack.Screen name="payment-card" options={{ headerShown: false }} />
      <Stack.Screen name="payment-wallet" options={{ headerShown: false }} />
    </Stack>
  );

  if (Platform.OS === "web") {
    return (
      <View style={[webStyles.outer, { backgroundColor: c.muted }]}>
        <View style={[webStyles.inner, { backgroundColor: c.background }]}>
          {stack}
          <ScreenReaderFab />
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <StatusBar barStyle={scheme === "dark" ? "light-content" : "dark-content"} />
      {stack}
      <ScreenReaderFab />
    </View>
  );
}

const loadingStyles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F7F9FC",
    gap: 12,
  },
  logoCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#0077CC",
    alignItems: "center",
    justifyContent: "center",
  },
  logoText: { color: "#fff", fontSize: 36, fontWeight: "700" },
  brand: { color: "#0077CC", fontSize: 20, fontWeight: "600", marginTop: 4 },
});

const webStyles = StyleSheet.create({
  outer: {
    flex: 1,
    alignItems: "center",
  },
  inner: {
    flex: 1,
    width: "100%",
    maxWidth: 480,
    ...(Platform.OS === "web"
      ? ({ boxShadow: "0 0 24px rgba(0,0,0,0.08)" } as object)
      : {}),
  },
});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) {
    return (
      <View style={loadingStyles.container}>
        <View style={loadingStyles.logoCircle}>
          <Text style={loadingStyles.logoText}>H</Text>
        </View>
        <Text style={loadingStyles.brand}>HealthSense</Text>
        <ActivityIndicator size="large" color="#0077CC" style={{ marginTop: 18 }} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <GestureHandlerRootView style={{ flex: 1 }}>
            <KeyboardProvider>
              <ToastProvider>
                <ConfirmProvider>
                  <AuthProvider>
                    <SettingsProvider>
                      <TextScaleBridge />
                      <SubscriptionProvider>
                        <HistoryProvider>
                          <ChatProvider>
                            <ScreenReaderProvider>
                              <RootLayoutNav />
                            </ScreenReaderProvider>
                          </ChatProvider>
                        </HistoryProvider>
                      </SubscriptionProvider>
                    </SettingsProvider>
                  </AuthProvider>
                </ConfirmProvider>
              </ToastProvider>
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
