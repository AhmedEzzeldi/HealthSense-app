import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { useSubscription, type PlanId } from "@/context/SubscriptionContext";
import { useToast } from "@/components/Toast";
import { api } from "@/services/api";

const PLAN_PRICE: Record<PlanId, number> = { free: 0, plus: 150, pro: 250 };

export default function PaymentCardScreen() {
  const { t } = useTranslation();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { user } = useAuth();
  const { refresh } = useSubscription();
  const params = useLocalSearchParams<{ plan?: string; method?: string }>();
  const plan = (params.plan === "pro" || params.plan === "plus" ? params.plan : "plus") as PlanId;
  const method =
    params.method === "google_play" || params.method === "visa" ? params.method : "visa";

  const [holder, setHolder] = useState("");
  const [number, setNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function submit() {
    if (!user) return;
    if (!holder.trim() || !number.trim() || !expiry.trim() || !cvv.trim()) {
      toast.error(t("payment.errorMissingFields"));
      return;
    }
    const digits = number.replace(/\D/g, "");
    if (digits.length < 4) {
      toast.error(t("payment.errorCardLast4"));
      return;
    }
    setSubmitting(true);
    try {
      await api.post("/subscriptions/payments", {
        userId: user.id,
        plan,
        method,
        cardHolderName: holder.trim(),
        cardLast4: digits.slice(-4),
        notes: notes.trim() || undefined,
      });
      await refresh();
      setSubmitted(true);
    } catch (e) {
      const msg = (e as Error).message;
      if (Platform.OS === "web") {
        window.alert(msg);
      } else {
        Alert.alert("Error", msg);
      }
    } finally {
      setSubmitting(false);
    }
  }

  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;

  if (submitted) {
    return (
      <SuccessView
        plan={plan}
        onDone={() => router.replace("/(tabs)/plans")}
      />
    );
  }

  return (
    <View style={[styles.flex, { backgroundColor: c.background }]}>
      <View
        style={[
          styles.header,
          { paddingTop: insets.top + topPaddingWeb + 14, borderBottomColor: c.border },
        ]}
      >
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Feather name="arrow-left" size={20} color={c.foreground} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: c.foreground }]}>
              {t("payment.cardTitle")}
            </Text>
            <Text style={[styles.subtitle, { color: c.mutedForeground }]}>
              {t(method === "google_play" ? "payment.methodGooglePlay" : "payment.methodVisa")} ·{" "}
              {t("payment.amount", { amount: PLAN_PRICE[plan] })}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 60, gap: 12 }}>
        <Field
          label={t("payment.cardHolderName")}
          placeholder={t("payment.cardHolderPlaceholder")}
          value={holder}
          onChangeText={setHolder}
          autoCapitalize="words"
        />
        <Field
          label={t("payment.cardNumber")}
          placeholder={t("payment.cardNumberPlaceholder")}
          value={number}
          onChangeText={(v) =>
            setNumber(
              v
                .replace(/\D/g, "")
                .slice(0, 16)
                .replace(/(.{4})/g, "$1 ")
                .trim(),
            )
          }
          keyboardType="number-pad"
        />
        <View style={{ flexDirection: "row", gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Field
              label={t("payment.cardExpiry")}
              placeholder="MM/YY"
              value={expiry}
              onChangeText={(v) => {
                const d = v.replace(/\D/g, "").slice(0, 4);
                setExpiry(d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d);
              }}
              keyboardType="number-pad"
            />
          </View>
          <View style={{ flex: 1 }}>
            <Field
              label={t("payment.cardCvv")}
              placeholder="•••"
              value={cvv}
              onChangeText={(v) => setCvv(v.replace(/\D/g, "").slice(0, 4))}
              keyboardType="number-pad"
              secureTextEntry
            />
          </View>
        </View>
        <Field
          label={t("payment.notes")}
          placeholder={t("payment.notesPlaceholder")}
          value={notes}
          onChangeText={setNotes}
          multiline
        />

        <View
          style={[
            styles.note,
            { backgroundColor: c.warning + "15", borderColor: c.warning + "60" },
          ]}
        >
          <Feather name="info" size={16} color={c.warning} />
          <Text style={{ color: c.foreground, fontSize: 12, flex: 1, lineHeight: 17 }}>
            {t("payment.cardNote")}
          </Text>
        </View>

        <TouchableOpacity
          onPress={submit}
          disabled={submitting}
          style={[styles.submitBtn, { backgroundColor: c.primary, opacity: submitting ? 0.7 : 1 }]}
          activeOpacity={0.85}
        >
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitText}>{t("payment.submit")}</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

function Field(props: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: "default" | "number-pad" | "phone-pad" | "email-address";
  autoCapitalize?: "none" | "sentences" | "words" | "characters";
  multiline?: boolean;
  secureTextEntry?: boolean;
}) {
  const c = useColors();
  return (
    <View>
      <Text style={{ color: c.foreground, fontSize: 12, fontWeight: "600", marginBottom: 6 }}>
        {props.label}
      </Text>
      <TextInput
        value={props.value}
        onChangeText={props.onChangeText}
        placeholder={props.placeholder}
        placeholderTextColor={c.mutedForeground}
        keyboardType={props.keyboardType || "default"}
        autoCapitalize={props.autoCapitalize}
        multiline={props.multiline}
        secureTextEntry={props.secureTextEntry}
        style={{
          backgroundColor: c.card,
          borderColor: c.border,
          borderWidth: 1,
          borderRadius: 10,
          paddingHorizontal: 12,
          paddingVertical: 10,
          fontSize: 14,
          color: c.foreground,
          minHeight: props.multiline ? 70 : undefined,
          textAlignVertical: props.multiline ? "top" : undefined,
        }}
      />
    </View>
  );
}

export function SuccessView({ plan, onDone }: { plan: PlanId; onDone: () => void }) {
  const { t } = useTranslation();
  const c = useColors();
  return (
    <View style={[styles.flex, styles.successWrap, { backgroundColor: c.background }]}>
      <View style={[styles.successIcon, { backgroundColor: c.success + "20" }]}>
        <Feather name="check-circle" size={48} color={c.success} />
      </View>
      <Text style={[styles.successTitle, { color: c.foreground }]}>
        {t("payment.submittedTitle")}
      </Text>
      <Text style={[styles.successMsg, { color: c.mutedForeground }]}>
        {t("payment.submittedMsg", { plan: t(`plans.${plan}`) })}
      </Text>
      <TouchableOpacity
        onPress={onDone}
        style={[styles.submitBtn, { backgroundColor: c.primary, alignSelf: "stretch", marginTop: 24 }]}
      >
        <Text style={styles.submitText}>{t("payment.backToPlans")}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  headerTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  backBtn: { padding: 6 },
  title: { fontFamily: "Inter_700Bold", fontSize: 20 },
  subtitle: { fontSize: 12, marginTop: 2 },
  note: { flexDirection: "row", gap: 10, padding: 12, borderRadius: 10, borderWidth: 1 },
  submitBtn: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  submitText: { color: "#fff", fontFamily: "Inter_600SemiBold", fontSize: 15 },
  successWrap: { alignItems: "center", justifyContent: "center", padding: 30 },
  successIcon: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 20,
  },
  successTitle: { fontFamily: "Inter_700Bold", fontSize: 22, textAlign: "center" },
  successMsg: { fontSize: 14, textAlign: "center", marginTop: 8, lineHeight: 20 },
});
