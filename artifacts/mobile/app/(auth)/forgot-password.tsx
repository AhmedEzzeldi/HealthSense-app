import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useTranslation } from "react-i18next";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppButton } from "@/components/AppButton";
import { AppInput } from "@/components/AppInput";
import { AuthLanguagePicker } from "@/components/AuthLanguagePicker";
import { useColors } from "@/hooks/useColors";
import { api } from "@/services/api";

type Step = "email" | "code" | "password";

export default function ForgotPasswordScreen() {
  const c = useColors();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();

  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [requestId, setRequestId] = useState("");
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [pw1, setPw1] = useState("");
  const [pw2, setPw2] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function sendCode() {
    setError("");
    const trimmed = email.trim().toLowerCase();
    if (!trimmed) {
      setError(t("auth.emailRequired"));
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError(t("auth.invalidEmail"));
      return;
    }
    setBusy(true);
    try {
      const res = await api.post<{ requestId: string; demoCode?: string }>(
        "/auth/forgot-password/request",
        { email: trimmed },
      );
      setRequestId(res.requestId);
      setDemoCode(res.demoCode ?? null);
      setStep("code");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function verifyCode() {
    setError("");
    if (code.trim().length !== 6) {
      setError(t("auth.forgotEnterCode"));
      return;
    }
    setBusy(true);
    try {
      await api.post("/auth/forgot-password/verify", {
        requestId,
        code: code.trim(),
      });
      setStep("password");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function resetPassword() {
    setError("");
    if (pw1.length < 8) {
      setError(t("auth.passwordTooShort"));
      return;
    }
    if (pw1 !== pw2) {
      setError(t("auth.passwordsNoMatch"));
      return;
    }
    setBusy(true);
    try {
      await api.post("/auth/forgot-password/reset", {
        requestId,
        code: code.trim(),
        newPassword: pw1,
      });
      router.replace({
        pathname: "/(auth)/login",
        params: { resetSuccess: "1" },
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: c.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          { paddingTop: insets.top + 20, paddingBottom: insets.bottom + 20 },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Feather name="arrow-left" size={22} color={c.foreground} />
          </TouchableOpacity>
          <AuthLanguagePicker />
          <View style={{ width: 30 }} />
        </View>

        <View style={[styles.iconWrap, { backgroundColor: c.primary + "15" }]}>
          <Feather name="lock" size={28} color={c.primary} />
        </View>

        <Text style={[styles.headline, { color: c.foreground }]}>
          {t("auth.forgotTitle")}
        </Text>
        <Text style={[styles.sub, { color: c.mutedForeground }]}>
          {t("auth.forgotSubtitle")}
        </Text>

        {step === "email" && (
          <>
            <AppInput
              label={t("auth.forgotEmailPrompt")}
              leftIcon="mail"
              placeholder={t("auth.emailPlaceholder")}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <ErrorBox error={error} />
            <AppButton
              title={t("auth.forgotSendCode")}
              onPress={sendCode}
              loading={busy}
              fullWidth
              style={{ marginTop: 8 }}
            />
          </>
        )}

        {step === "code" && (
          <>
            {demoCode && (
              <View
                style={[
                  styles.demoBanner,
                  { backgroundColor: c.warning + "20", borderColor: c.warning },
                ]}
              >
                <Feather name="alert-triangle" size={14} color={c.warning} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.demoText, { color: c.foreground }]}>
                    {t("auth.forgotDemoCode")}
                  </Text>
                  <Text style={[styles.demoCode, { color: c.foreground }]}>
                    {demoCode}
                  </Text>
                </View>
              </View>
            )}
            <AppInput
              label={t("auth.forgotCodeLabel")}
              leftIcon="key"
              placeholder="123456"
              value={code}
              onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))}
              keyboardType="number-pad"
              autoCorrect={false}
            />
            <ErrorBox error={error} />
            <AppButton
              title={t("auth.forgotVerify")}
              onPress={verifyCode}
              loading={busy}
              fullWidth
              style={{ marginTop: 8 }}
            />
            <TouchableOpacity onPress={sendCode} style={styles.resendBtn}>
              <Text style={[styles.resendText, { color: c.primary }]}>
                {t("auth.forgotResend")}
              </Text>
            </TouchableOpacity>
          </>
        )}

        {step === "password" && (
          <>
            <AppInput
              label={t("auth.forgotNewPasswordLabel")}
              leftIcon="lock"
              placeholder={t("auth.minChars")}
              value={pw1}
              onChangeText={setPw1}
              secureTextEntry
              secureToggle
            />
            <AppInput
              label={t("auth.forgotConfirmNewPassword")}
              leftIcon="lock"
              placeholder={t("auth.repeatPassword")}
              value={pw2}
              onChangeText={setPw2}
              secureTextEntry
              secureToggle
            />
            <ErrorBox error={error} />
            <AppButton
              title={t("auth.forgotResetBtn")}
              onPress={resetPassword}
              loading={busy}
              fullWidth
              style={{ marginTop: 8 }}
            />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function ErrorBox({ error }: { error: string }) {
  const c = useColors();
  if (!error) return null;
  return (
    <View
      style={[
        styles.errorBox,
        { backgroundColor: c.destructive + "15" },
      ]}
    >
      <Feather name="alert-circle" size={14} color={c.destructive} />
      <Text style={[styles.errorText, { color: c.destructive }]}>{error}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { paddingHorizontal: 24 },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  backBtn: { padding: 4 },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 16,
  },
  headline: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
    marginBottom: 8,
  },
  sub: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    marginBottom: 28,
    lineHeight: 20,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    marginTop: 8,
  },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
  demoBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 12,
  },
  demoText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  demoCode: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    letterSpacing: 4,
    marginTop: 2,
  },
  resendBtn: { alignSelf: "center", marginTop: 14, padding: 8 },
  resendText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
});
