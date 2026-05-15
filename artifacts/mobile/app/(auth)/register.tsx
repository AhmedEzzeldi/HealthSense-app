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
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";

export default function RegisterScreen() {
  const c = useColors();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { register } = useAuth();
  const GENDERS: Array<{ value: "male" | "female" | "other"; label: string }> = [
    { value: "male", label: t("auth.genderMale") },
    { value: "female", label: t("auth.genderFemale") },
    { value: "other", label: t("auth.genderOther") },
  ];
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [gender, setGender] = useState<"male" | "female" | "other" | "">("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function isValidDob(s: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    const d = new Date(s);
    return !Number.isNaN(d.getTime()) && d < new Date();
  }

  async function handleRegister() {
    setError("");
    if (!name || !email || !password || !confirmPassword || !dob || !gender || !phone) {
      setError(t("auth.fillAllRequired"));
      return;
    }
    if (!phone.trim()) {
      setError(t("auth.phoneRequired"));
      return;
    }
    if (!isValidDob(dob)) {
      setError(t("auth.invalidDob"));
      return;
    }
    if (password !== confirmPassword) {
      setError(t("auth.passwordsNoMatch"));
      return;
    }
    if (password.length < 8) {
      setError(t("auth.passwordTooShort"));
      return;
    }
    setLoading(true);
    const result = await register({
      name,
      email: email.trim(),
      password,
      phone: phone.trim(),
      dateOfBirth: dob,
      gender: gender as "male" | "female" | "other",
    });
    setLoading(false);
    if (!result.success) {
      setError(result.error || t("common.error"));
    }
    // Nav handled by RootLayoutNav effect when `user` becomes set.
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
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topBar}>
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Feather name="arrow-left" size={22} color={c.foreground} />
          </TouchableOpacity>
          <AuthLanguagePicker />
          <View style={{ width: 30 }} />
        </View>

        <Text style={[styles.headline, { color: c.foreground }]}>{t("auth.createAccount")}</Text>
        <Text style={[styles.sub, { color: c.mutedForeground }]}>
          {t("auth.createAccountSubtitle")}
        </Text>

        <AppInput
          label={`${t("auth.fullNameLabel")} *`}
          leftIcon="user"
          placeholder={t("auth.yourFullName")}
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
        />
        <AppInput
          label={`${t("auth.emailLabel")} *`}
          leftIcon="mail"
          placeholder="you@example.com"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <AppInput
          label={`${t("auth.phone")} *`}
          leftIcon="phone"
          placeholder={t("auth.phonePlaceholder")}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />
        <AppInput
          label={`${t("auth.dateOfBirth")} *`}
          leftIcon="calendar"
          placeholder="YYYY-MM-DD"
          value={dob}
          onChangeText={setDob}
          autoCapitalize="none"
        />

        <Text style={[styles.fieldLabel, { color: c.foreground }]}>{`${t("auth.gender")} *`}</Text>
        <View style={styles.genderRow}>
          {GENDERS.map((g) => {
            const active = gender === g.value;
            return (
              <TouchableOpacity
                key={g.value}
                onPress={() => setGender(g.value)}
                style={[
                  styles.genderBtn,
                  {
                    backgroundColor: active ? c.primary : c.muted,
                    borderColor: active ? c.primary : c.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.genderText,
                    { color: active ? c.primaryForeground : c.foreground },
                  ]}
                >
                  {g.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <AppInput
          label={`${t("auth.passwordLabel")} *`}
          leftIcon="lock"
          placeholder={t("auth.minChars")}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          secureToggle
        />
        <AppInput
          label={`${t("auth.confirmPassword")} *`}
          leftIcon="lock"
          placeholder={t("auth.repeatPassword")}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          secureToggle
        />

        {error ? (
          <View style={[styles.errorBox, { backgroundColor: c.destructive + "15" }]}>
            <Feather name="alert-circle" size={14} color={c.destructive} />
            <Text style={[styles.errorText, { color: c.destructive }]}>{error}</Text>
          </View>
        ) : null}

        <AppButton
          title={loading ? t("auth.creatingAccount") : t("auth.createAccount")}
          onPress={handleRegister}
          loading={loading}
          fullWidth
          style={{ marginTop: 8 }}
        />

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: c.mutedForeground }]}>
            {t("auth.haveAccount")}{" "}
          </Text>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={[styles.footerLink, { color: c.primary }]}>{t("auth.signIn")}</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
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
  backBtn: { padding: 4, alignSelf: "flex-start" },
  headline: { fontSize: 28, fontFamily: "Inter_700Bold", marginBottom: 8 },
  sub: { fontSize: 14, fontFamily: "Inter_400Regular", marginBottom: 28, lineHeight: 20 },
  fieldLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    marginTop: 4,
    marginBottom: 6,
  },
  genderRow: { flexDirection: "row", gap: 8, marginBottom: 6 },
  genderBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
  },
  genderText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    marginBottom: 12,
  },
  errorText: { fontSize: 13, fontFamily: "Inter_400Regular", flex: 1 },
  footer: { flexDirection: "row", justifyContent: "center", marginTop: 24 },
  footerText: { fontSize: 14, fontFamily: "Inter_400Regular" },
  footerLink: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
});
