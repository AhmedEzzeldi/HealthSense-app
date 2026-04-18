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
import React, { useEffect, useRef } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { HistoryProvider } from "@/context/HistoryContext";
import { ConfirmProvider, useConfirm } from "@/components/ConfirmDialog";
import { ToastProvider } from "@/components/Toast";
import { registerConfirm } from "@/utils/confirm";
import colors from "@/constants/colors";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function RootLayoutNav() {
  const { user, isLoading } = useAuth();
  const hasNavigated = useRef(false);
  const confirmFn = useConfirm();

  useEffect(() => {
    registerConfirm(confirmFn);
  }, [confirmFn]);

  useEffect(() => {
    if (isLoading) return;
    if (!user && !hasNavigated.current) {
      hasNavigated.current = true;
      router.replace("/(auth)/login");
    }
    if (user) {
      hasNavigated.current = false;
    }
  }, [user, isLoading]);

  const stack = (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(auth)" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="symptom-wizard" options={{ headerShown: false }} />
      <Stack.Screen name="results" options={{ headerShown: false }} />
      <Stack.Screen name="result-detail" options={{ headerShown: false }} />
      <Stack.Screen name="hospitals" options={{ headerShown: false }} />
    </Stack>
  );

  if (Platform.OS === "web") {
    return (
      <View style={webStyles.outer}>
        <View style={webStyles.inner}>{stack}</View>
      </View>
    );
  }

  return stack;
}

const webStyles = StyleSheet.create({
  outer: {
    flex: 1,
    alignItems: "center",
    backgroundColor: colors.light.muted,
  },
  inner: {
    flex: 1,
    width: "100%",
    maxWidth: 480,
    backgroundColor: colors.light.background,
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

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <GestureHandlerRootView style={{ flex: 1 }}>
            <KeyboardProvider>
              <ToastProvider>
                <ConfirmProvider>
                  <AuthProvider>
                    <HistoryProvider>
                      <RootLayoutNav />
                    </HistoryProvider>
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
