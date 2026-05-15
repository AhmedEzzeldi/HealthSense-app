import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import React, { useEffect, useState } from "react";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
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
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

WebBrowser.maybeCompleteAuthSession();

export default function LoginScreen() {
  const c = useColors();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { login, googleLogin } = useAuth();
  const params = useLocalSearchParams<{ resetSuccess?: string }>();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState(params.resetSuccess === "1" ? t("auth.forgotSuccess") : "");
  const [loading, setLoading] = useState(false);
  const [bannedEmail, setBannedEmail] = useState<string | null>(null);
  const [appealMessage, setAppealMessage] = useState("");
  const [appealSubmitting, setAppealSubmitting] = useState(false);
  const [appealSent, setAppealSent] = useState(false);

  useEffect(() => {
    if (params.resetSuccess === "1") setInfo(t("auth.forgotSuccess"));
  }, [params.resetSuccess, t]);

  async function handleGoogleToken(token: string) {
    const res = await googleLogin(token);
    // RootLayoutNav handles redirect by role; just surface errors here.
    if (!res.success) setError(res.error || "Google sign-in failed.");
  }

  async function handleLogin() {
    setError("");
    setInfo("");
    setBannedEmail(null);
    setAppealSent(false);
    if (!email || !password) {
      setError(t("auth.fillAllFields"));
      return;
    }
    setLoading(true);
    const result = await login(email.trim(), password);
    setLoading(false);
    if (!result.success) {
      // The API returns { error: "Account is inactive" } for banned
      // accounts. Surface the appeal panel instead of a generic error.
      if (result.error && /inactive|banned/i.test(result.error)) {
        setBannedEmail(email.trim());
        setError("");
      } else {
        setError(result.error || t("auth.invalidCredentials"));
      }
    }
    // Navigation is handled by RootLayoutNav: when `user` becomes set it
    // routes patients/admins → /(tabs) and doctors → /(doctor)/appointments.
  }

  async function submitAppeal() {
    if (appealMessage.trim().length < 10) {
      setError(t("auth.appealTooShort"));
      return;
    }
    setError("");
    setAppealSubmitting(true);
    try {
      const { api } = await import("@/services/api");
      await api.post("/auth/appeal", {
        email: (bannedEmail ?? email).trim(),
        password,
        message: appealMessage.trim(),
      });
      setAppealSent(true);
      setAppealMessage("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setAppealSubmitting(false);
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
          { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 20 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.langBar}>
          <AuthLanguagePicker />
        </View>

        <View style={styles.logoRow}>
          <View style={[styles.logoIcon, { backgroundColor: c.primary }]}>
            <Feather name="activity" size={28} color="#fff" />
          </View>
        </View>

        <Text style={[styles.headline, { color: c.foreground }]}>{t("auth.welcomeBack")}</Text>
        <Text style={[styles.sub, { color: c.mutedForeground }]}>
          {t("auth.signInSubtitle")}
        </Text>

        <View style={styles.form}>
          {info ? (
            <View style={[styles.infoBox, { backgroundColor: c.success + "15" }]}>
              <Feather name="check-circle" size={14} color={c.success} />
              <Text style={[styles.errorText, { color: c.success }]}>{info}</Text>
            </View>
          ) : null}

          <AppInput
            label={t("auth.emailLabel")}
            leftIcon="mail"
            placeholder="you@example.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <AppInput
            label={t("auth.passwordLabel")}
            leftIcon="lock"
            placeholder={t("auth.enterPassword")}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            secureToggle
          />

          <TouchableOpacity
            onPress={() => router.push("/(auth)/forgot-password")}
            style={styles.forgotLink}
          >
            <Text style={[styles.forgotText, { color: c.primary }]}>
              {t("auth.forgotPassword")}
            </Text>
          </TouchableOpacity>

          {error ? (
            <View style={[styles.errorBox, { backgroundColor: c.destructive + "15" }]}>
              <Feather name="alert-circle" size={14} color={c.destructive} />
              <Text style={[styles.errorText, { color: c.destructive }]}>{error}</Text>
            </View>
          ) : null}

          {bannedEmail ? (
            <View
              style={{
                padding: 14,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: c.destructive + "55",
                backgroundColor: c.destructive + "10",
                gap: 10,
                marginBottom: 12,
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Feather name="slash" size={16} color={c.destructive} />
                <Text style={{ color: c.destructive, fontWeight: "700" }}>
                  {t("auth.bannedTitle")}
                </Text>
              </View>
              <Text style={{ color: c.foreground, fontSize: 13 }}>
                {t("auth.bannedBody")}
              </Text>
              {appealSent ? (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 8,
                    paddingVertical: 6,
                  }}
                >
                  <Feather name="check-circle" size={14} color={c.success} />
                  <Text style={{ color: c.success, fontSize: 13, flex: 1 }}>
                    {t("auth.appealSent")}
                  </Text>
                </View>
              ) : (
                <>
                  <AppInput
                    label={t("auth.appealMessageLabel")}
                    placeholder={t("auth.appealPlaceholder")}
                    value={appealMessage}
                    onChangeText={setAppealMessage}
                    multiline
                    numberOfLines={4}
                  />
                  <AppButton
                    title={
                      appealSubmitting ? t("auth.signingIn") : t("auth.sendAppeal")
                    }
                    onPress={submitAppeal}
                    loading={appealSubmitting}
                    fullWidth
                  />
                </>
              )}
            </View>
          ) : null}

          <AppButton
            title={loading ? t("auth.signingIn") : t("auth.signIn")}
            onPress={handleLogin}
            loading={loading}
            fullWidth
            style={{ marginTop: 8 }}
          />

          <View style={styles.dividerRow}>
            <View style={[styles.dividerLine, { backgroundColor: c.border }]} />
            <Text style={[styles.dividerText, { color: c.mutedForeground }]}>or</Text>
            <View style={[styles.dividerLine, { backgroundColor: c.border }]} />
          </View>

          <GoogleSignInButton
            onToken={handleGoogleToken}
            onError={setError}
          />
        </View>

        <View style={styles.demoBox}>
          <Text style={[styles.demoTitle, { color: c.mutedForeground }]}>Demo Credentials</Text>
          <TouchableOpacity
            onPress={() => { setEmail("sara@example.com"); setPassword("patient123"); }}
          >
            <Text style={[styles.demoLink, { color: c.primary }]}>Patient: sara@example.com / patient123</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => { setEmail("admin@healthsense.ai"); setPassword("admin123"); }}
          >
            <Text style={[styles.demoLink, { color: c.secondary }]}>Admin: admin@healthsense.ai / admin123</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => { setEmail("dr.heba.tawfik.behman@healthsense.ai"); setPassword("doctor123"); }}
          >
            <Text style={[styles.demoLink, { color: c.primary }]}>Doctor: dr.heba.tawfik.behman@healthsense.ai / doctor123</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: c.mutedForeground }]}>
            {t("auth.noAccount")}{" "}
          </Text>
          <TouchableOpacity onPress={() => router.push("/(auth)/register")}>
            <Text style={[styles.footerLink, { color: c.primary }]}>{t("auth.signUp")}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { paddingHorizontal: 24 },
  langBar: { alignItems: "center", marginBottom: 16 },
  forgotLink: { alignSelf: "flex-end", paddingVertical: 6, marginBottom: 4 },
  forgotText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  infoBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
  },
  logoRow: { alignItems: "center", marginBottom: 24 },
  logoIcon: {
    width: 72,
    height: 72,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  headline: { fontSize: 30, fontFamily: "Inter_700Bold", textAlign: "center", marginBottom: 8 },
  sub: { fontSize: 15, fontFamily: "Inter_400Regular", textAlign: "center", marginBottom: 32 },
  form: { gap: 0 },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
  },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
  demoBox: {
    marginTop: 28,
    padding: 14,
    borderRadius: 12,
    backgroundColor: "#F0F4FF",
    gap: 6,
  },
  demoTitle: { fontSize: 12, fontFamily: "Inter_600SemiBold", marginBottom: 4 },
  demoLink: { fontSize: 12, fontFamily: "Inter_400Regular" },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: 24 },
  footerText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  footerLink: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginVertical: 16,
  },
  dividerLine: { flex: 1, height: 1 },
  dividerText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  googleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  googleText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
});
