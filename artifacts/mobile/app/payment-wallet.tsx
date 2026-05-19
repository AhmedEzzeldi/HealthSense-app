import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import * as Clipboard from "expo-clipboard";
import * as ImagePicker from "expo-image-picker";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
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
import { useSettings } from "@/context/SettingsContext";
import { isRTLLanguage } from "@/i18n";
import { useSubscription, type PlanId } from "@/context/SubscriptionContext";
import { useToast } from "@/components/Toast";
import { api } from "@/services/api";
import { SuccessView } from "./payment-card";

const PLAN_PRICE: Record<PlanId, number> = { free: 0, plus: 150, pro: 250 };
const WALLET_PHONE = "01142771558";
const WALLET_NAME = "AHMED EZZ ELDIN";

const METHOD_LABELS: Record<string, string> = {
  etisalat_cash: "payment.methodEtisalat",
  vodafone_cash: "payment.methodVodafone",
  orange_cash: "payment.methodOrange",
  we_cash: "payment.methodWe",
};

export default function PaymentWalletScreen() {
  const { t } = useTranslation();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { user } = useAuth();
  const { settings } = useSettings();
  const isRTL = isRTLLanguage(settings.language);
  const { refresh } = useSubscription();
  const params = useLocalSearchParams<{ plan?: string; method?: string }>();
  const plan = (params.plan === "pro" || params.plan === "plus" ? params.plan : "plus") as PlanId;
  const method = params.method && METHOD_LABELS[params.method] ? params.method : "vodafone_cash";

  const [senderName, setSenderName] = useState(user?.name ?? "");
  const [senderPhone, setSenderPhone] = useState(user?.phone ?? "");
  const [receipt, setReceipt] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function pickReceipt() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.65,
        base64: true,
      });
      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      const base64 = asset.base64;
      if (!base64) {
        toast.error(t("payment.errorImageRequired"));
        return;
      }
      const mime = asset.mimeType ?? "image/jpeg";
      const dataUrl = `data:${mime};base64,${base64}`;
      if (dataUrl.length > 4_000_000) {
        toast.error("Image too large");
        return;
      }
      setReceipt(dataUrl);
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function copyPhone() {
    await Clipboard.setStringAsync(WALLET_PHONE);
    toast.success(t("payment.walletCopied"));
  }

  async function submit() {
    if (!user) return;
    if (!senderName.trim() || !senderPhone.trim()) {
      toast.error(t("payment.errorMissingFields"));
      return;
    }
    if (!receipt) {
      toast.error(t("payment.errorImageRequired"));
      return;
    }
    setSubmitting(true);
    try {
      await api.post("/subscriptions/payments", {
        userId: user.id,
        plan,
        method,
        senderName: senderName.trim(),
        senderPhone: senderPhone.trim(),
        receiptDataUrl: receipt,
        notes: notes.trim() || undefined,
      });
      await refresh();
      setSubmitted(true);
    } catch (e) {
      const msg = (e as Error).message;
      if (Platform.OS === "web") window.alert(msg);
      else Alert.alert("Error", msg);
    } finally {
      setSubmitting(false);
    }
  }

  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;

  if (submitted) {
    return <SuccessView plan={plan} onDone={() => router.replace("/(tabs)/plans")} />;
  }

  const amount = PLAN_PRICE[plan];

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
              {t("payment.walletTitle")}
            </Text>
            <Text style={[styles.subtitle, { color: c.mutedForeground }]}>
              {t(METHOD_LABELS[method]!)} · {t("payment.amount", { amount })}
            </Text>
          </View>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 60, gap: 14 }}>
        <Text style={{ color: c.foreground, fontSize: 13, lineHeight: 19 }}>
          {t("payment.walletInstructions", {
            amount,
            method: t(METHOD_LABELS[method]!),
          })}
        </Text>

        <View style={[styles.walletCard, { backgroundColor: c.primary + "10", borderColor: c.primary }]}>
          <TouchableOpacity
            onPress={copyPhone}
            accessibilityLabel={t("payment.walletCopy")}
            style={[
              styles.copyBtn,
              { backgroundColor: c.primary },
              isRTL ? { left: 12 } : { right: 12 },
            ]}
          >
            <Feather name="copy" size={14} color="#fff" />
            <Text style={styles.copyBtnText} numberOfLines={1}>
              {t("payment.walletCopy")}
            </Text>
          </TouchableOpacity>

          <Text style={{ color: c.mutedForeground, fontSize: 11, fontWeight: "700", textTransform: "uppercase" }}>
            {t("payment.walletTarget")}
          </Text>

          <Text style={{ color: c.mutedForeground, fontSize: 11, marginTop: 10 }}>
            {t("payment.walletPhone")}
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={{ color: c.foreground, fontSize: 22, fontFamily: "Inter_700Bold", letterSpacing: 1 }}
          >
            {WALLET_PHONE}
          </Text>

          <Text style={{ color: c.mutedForeground, fontSize: 11, marginTop: 10 }}>
            {t("payment.walletName")}
          </Text>
          <Text style={{ color: c.foreground, fontSize: 15, fontWeight: "600" }}>{WALLET_NAME}</Text>
        </View>

        <Field
          label={t("payment.senderName")}
          value={senderName}
          onChangeText={setSenderName}
          autoCapitalize="words"
        />
        <Field
          label={t("payment.senderPhone")}
          value={senderPhone}
          onChangeText={setSenderPhone}
          keyboardType="phone-pad"
          placeholder={t("payment.senderPhonePlaceholder")}
        />

        <View>
          <Text style={{ color: c.foreground, fontSize: 12, fontWeight: "600", marginBottom: 6 }}>
            {t("payment.receipt")}
          </Text>
          {receipt ? (
            <View>
              <Image source={{ uri: receipt }} style={styles.receiptImg} resizeMode="cover" />
              <TouchableOpacity
                onPress={pickReceipt}
                style={[styles.pickBtn, { borderColor: c.border, marginTop: 8 }]}
              >
                <Feather name="image" size={16} color={c.foreground} />
                <Text style={{ color: c.foreground, fontSize: 13, fontWeight: "600" }}>
                  {t("payment.changeImage")}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              onPress={pickReceipt}
              style={[
                styles.pickBtn,
                {
                  borderColor: c.border,
                  borderStyle: "dashed",
                  paddingVertical: 30,
                  justifyContent: "center",
                },
              ]}
            >
              <Feather name="upload-cloud" size={20} color={c.mutedForeground} />
              <Text style={{ color: c.mutedForeground, fontSize: 13 }}>{t("payment.pickImage")}</Text>
            </TouchableOpacity>
          )}
        </View>

        <Field
          label={t("payment.notes")}
          placeholder={t("payment.notesPlaceholder")}
          value={notes}
          onChangeText={setNotes}
          multiline
        />

        <TouchableOpacity
          onPress={submit}
          disabled={submitting}
          style={[styles.submitBtn, { backgroundColor: c.primary, opacity: submitting ? 0.7 : 1 }]}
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

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  headerTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  backBtn: { padding: 6 },
  title: { fontFamily: "Inter_700Bold", fontSize: 20 },
  subtitle: { fontSize: 12, marginTop: 2 },
  walletCard: { borderWidth: 1, borderRadius: 14, padding: 14, position: "relative" },
  copyBtn: {
    position: "absolute",
    top: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    zIndex: 2,
  },
  copyBtnText: {
    color: "#fff",
    fontSize: 12,
    fontWeight: "600",
  },
  receiptImg: { width: "100%", height: 200, borderRadius: 10 },
  pickBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  submitBtn: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
  },
  submitText: { color: "#fff", fontFamily: "Inter_600SemiBold", fontSize: 15 },
});
