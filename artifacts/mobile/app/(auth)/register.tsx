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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppButton } from "@/components/AppButton";
import { AppInput } from "@/components/AppInput";
import { useAuth } from "@/context/AuthContext";
import colors from "@/constants/colors";

const GENDERS: Array<{ value: "male" | "female" | "other"; label: string }> = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
];

export default function RegisterScreen() {
  const c = colors.light;
  const insets = useSafeAreaInsets();
  const { register } = useAuth();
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
    if (!name || !email || !password || !confirmPassword || !dob || !gender) {
      setError("Please fill all required fields including date of birth and gender.");
      return;
    }
    if (!isValidDob(dob)) {
      setError("Date of birth must be in YYYY-MM-DD format.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    setLoading(true);
    const result = await register({
      name,
      email: email.trim(),
      password,
      phone,
      dateOfBirth: dob,
      gender: gender as "male" | "female" | "other",
    });
    setLoading(false);
    if (!result.success) {
      setError(result.error || "Registration failed.");
    } else {
      router.replace("/(tabs)");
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
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Feather name="arrow-left" size={22} color={c.foreground} />
        </TouchableOpacity>

        <Text style={[styles.headline, { color: c.foreground }]}>Create Account</Text>
        <Text style={[styles.sub, { color: c.mutedForeground }]}>
          Join HealthSense for personalized health insights
        </Text>

        <AppInput
          label="Full Name *"
          leftIcon="user"
          placeholder="Your full name"
          value={name}
          onChangeText={setName}
          autoCapitalize="words"
        />
        <AppInput
          label="Email Address *"
          leftIcon="mail"
          placeholder="you@example.com"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
        />
        <AppInput
          label="Phone Number (Optional)"
          leftIcon="phone"
          placeholder="+20 100 000 0000"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />
        <AppInput
          label="Date of Birth *"
          leftIcon="calendar"
          placeholder="YYYY-MM-DD"
          value={dob}
          onChangeText={setDob}
          autoCapitalize="none"
        />

        <Text style={[styles.fieldLabel, { color: c.foreground }]}>Gender *</Text>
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
          label="Password *"
          leftIcon="lock"
          placeholder="Min. 8 characters"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          secureToggle
        />
        <AppInput
          label="Confirm Password *"
          leftIcon="lock"
          placeholder="Repeat your password"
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
          title={loading ? "Creating Account..." : "Create Account"}
          onPress={handleRegister}
          loading={loading}
          fullWidth
          style={{ marginTop: 8 }}
        />

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: c.mutedForeground }]}>
            Already have an account?{" "}
          </Text>
          <TouchableOpacity onPress={() => router.back()}>
            <Text style={[styles.footerLink, { color: c.primary }]}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { paddingHorizontal: 24 },
  backBtn: { marginBottom: 24, padding: 4, alignSelf: "flex-start" },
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
