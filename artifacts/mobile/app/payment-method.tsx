import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { useColors } from "@/hooks/useColors";
import type { PlanId } from "@/context/SubscriptionContext";

const PLAN_PRICE: Record<PlanId, number> = { free: 0, plus: 150, pro: 250 };

type Method =
  | "google_play"
  | "visa"
  | "etisalat_cash"
  | "vodafone_cash"
  | "orange_cash"
  | "we_cash";

interface MethodDef {
  id: Method;
  labelKey: string;
  icon: keyof typeof Feather.glyphMap;
  color: string;
  kind: "card" | "wallet";
}

export default function PaymentMethodScreen() {
  const { t } = useTranslation();
  const c = useColors();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ plan?: string }>();
  const plan = (params.plan === "pro" || params.plan === "plus" ? params.plan : "plus") as PlanId;
  const amount = PLAN_PRICE[plan];

  const METHODS: MethodDef[] = [
    {
      id: "google_play",
      labelKey: "payment.methodGooglePlay",
      icon: "play",
      color: "#34A853",
      kind: "card",
    },
    { id: "visa", labelKey: "payment.methodVisa", icon: "credit-card", color: "#1A1F71", kind: "card" },
    {
      id: "etisalat_cash",
      labelKey: "payment.methodEtisalat",
      icon: "smartphone",
      color: "#0CB05B",
      kind: "wallet",
    },
    {
      id: "vodafone_cash",
      labelKey: "payment.methodVodafone",
      icon: "smartphone",
      color: "#E60000",
      kind: "wallet",
    },
    {
      id: "orange_cash",
      labelKey: "payment.methodOrange",
      icon: "smartphone",
      color: "#FF7900",
      kind: "wallet",
    },
    { id: "we_cash", labelKey: "payment.methodWe", icon: "smartphone", color: "#522D6D", kind: "wallet" },
  ];

  function pick(m: MethodDef) {
    const pathname = m.kind === "card" ? "/payment-card" : "/payment-wallet";
    router.push({ pathname, params: { plan, method: m.id } });
  }

  const cardMethods = METHODS.filter((m) => m.kind === "card");
  const walletMethods = METHODS.filter((m) => m.kind === "wallet");

  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;
  return (
    <View style={[styles.flex, { backgroundColor: c.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + topPaddingWeb + 14,
            borderBottomColor: c.border,
          },
        ]}
      >
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Feather name="arrow-left" size={20} color={c.foreground} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: c.foreground }]}>
              {t("payment.pickMethodTitle")}
            </Text>
            <Text style={[styles.subtitle, { color: c.mutedForeground }]}>
              {t("payment.pickMethodSubtitle", { plan: t(`plans.${plan}`) })}
            </Text>
          </View>
        </View>
        <View style={[styles.amountChip, { backgroundColor: c.primary + "15" }]}>
          <Text style={{ color: c.primary, fontWeight: "700" }}>
            {t("payment.amount", { amount })}
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 30 }}>
        <Text style={[styles.groupTitle, { color: c.mutedForeground }]}>
          {t("payment.cardGroup")}
        </Text>
        {cardMethods.map((m) => (
          <MethodRow key={m.id} m={m} onPress={() => pick(m)} />
        ))}

        <Text style={[styles.groupTitle, { color: c.mutedForeground, marginTop: 20 }]}>
          {t("payment.walletGroup")}
        </Text>
        {walletMethods.map((m) => (
          <MethodRow key={m.id} m={m} onPress={() => pick(m)} />
        ))}
      </ScrollView>
    </View>
  );
}

function MethodRow({ m, onPress }: { m: MethodDef; onPress: () => void }) {
  const c = useColors();
  const { t } = useTranslation();
  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={[styles.methodRow, { backgroundColor: c.card, borderColor: c.border }]}
    >
      <View style={[styles.methodIcon, { backgroundColor: m.color + "20" }]}>
        <Feather name={m.icon} size={20} color={m.color} />
      </View>
      <Text style={[styles.methodLabel, { color: c.foreground }]}>{t(m.labelKey)}</Text>
      <Feather name="chevron-right" size={20} color={c.mutedForeground} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1 },
  headerTop: { flexDirection: "row", alignItems: "center", gap: 10 },
  backBtn: { padding: 6 },
  title: { fontFamily: "Inter_700Bold", fontSize: 20 },
  subtitle: { fontSize: 12, marginTop: 2 },
  amountChip: {
    alignSelf: "flex-start",
    marginTop: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  groupTitle: {
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  methodRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderWidth: 1,
    borderRadius: 12,
    marginBottom: 8,
  },
  methodIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  methodLabel: { flex: 1, fontSize: 14, fontWeight: "600" },
});
