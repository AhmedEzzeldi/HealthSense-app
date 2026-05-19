import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { useReadable } from "@/context/ScreenReaderContext";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/context/AuthContext";
import { useSubscription, type PlanId } from "@/context/SubscriptionContext";
import { api } from "@/services/api";

interface PaymentRow {
  id: string;
  plan: PlanId;
  amountEgp: number;
  method: string;
  status: "pending" | "approved" | "rejected";
  submittedAt: string;
}

const PLAN_ORDER: PlanId[] = ["free", "plus", "pro"];
const PLAN_PRICE: Record<PlanId, number> = { free: 0, plus: 150, pro: 250 };
const PLAN_LIMITS: Record<PlanId, { diagnoses: number; attachments: number }> = {
  free: { diagnoses: 5, attachments: 5 },
  plus: { diagnoses: 10, attachments: 10 },
  pro: { diagnoses: 20, attachments: 12 },
};

function fmtDate(iso: string) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return iso;
  return d.toISOString().slice(0, 10);
}

export default function PlansScreen() {
  const { t } = useTranslation();
  useReadable(t("plans.title"));
  const c = useColors();
  const insets = useSafeAreaInsets();
  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;
  const { user } = useAuth();
  const { quota, refresh } = useSubscription();
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const loadPayments = useCallback(async () => {
    if (!user) return;
    try {
      const res = await api.get<{ payments: PaymentRow[] }>(
        `/subscriptions/payments/me?userId=${encodeURIComponent(user.id)}`,
      );
      setPayments(res.payments);
    } catch (e) {
      console.warn("[plans] payments load failed", (e as Error).message);
    } finally {
      setLoaded(true);
    }
  }, [user]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refresh(), loadPayments()]);
    setRefreshing(false);
  }, [refresh, loadPayments]);

  const currentPlan: PlanId = quota?.plan ?? "free";
  const hasPending = payments.some((p) => p.status === "pending");

  function startSubscribe(plan: PlanId) {
    if (plan === "free") return;
    router.push({ pathname: "/payment-method", params: { plan } });
  }

  return (
    <View style={[styles.flex, { backgroundColor: c.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + topPaddingWeb + 16,
            backgroundColor: c.background,
            borderBottomColor: c.border,
          },
        ]}
      >
        <Text style={[styles.title, { color: c.foreground }]}>{t("plans.title")}</Text>
        <Text style={[styles.subtitle, { color: c.mutedForeground }]}>
          {t("plans.subtitle")}
        </Text>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 110 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Usage summary */}
        {quota && (
          <View style={[styles.usageCard, { backgroundColor: c.card, borderColor: c.border }]}>
            <View style={styles.usageHeader}>
              <Text style={[styles.usageTitle, { color: c.foreground }]}>
                {t("plans.monthlyUsage")}
              </Text>
              <Text style={[styles.usageRenew, { color: c.mutedForeground }]}>
                {t("plans.renewsOn", { date: fmtDate(quota.periodEndsAt) })}
              </Text>
            </View>
            <UsageRow
              label={t("plans.diagnoses")}
              used={quota.diagnosesUsed}
              limit={quota.diagnosesLimit}
              icon="activity"
            />
            <UsageRow
              label={t("plans.attachments")}
              used={quota.attachmentsUsed}
              limit={quota.attachmentsLimit}
              icon="paperclip"
            />
          </View>
        )}

        {hasPending && (
          <View
            style={[
              styles.pendingBanner,
              { backgroundColor: c.warning + "20", borderColor: c.warning },
            ]}
          >
            <Feather name="clock" size={16} color={c.warning} />
            <Text style={[styles.pendingText, { color: c.foreground }]}>
              {t("plans.pendingMsg", {
                plan: t(`plans.${payments.find((p) => p.status === "pending")?.plan ?? "plus"}`),
              })}
            </Text>
          </View>
        )}

        {/* Plan cards */}
        {PLAN_ORDER.map((plan) => (
          <PlanCard
            key={plan}
            plan={plan}
            isCurrent={plan === currentPlan}
            onSubscribe={() => startSubscribe(plan)}
          />
        ))}

        {/* Payment history */}
        <View style={{ marginTop: 24 }}>
          <Text style={[styles.sectionTitle, { color: c.foreground }]}>
            {t("plans.historyTitle")}
          </Text>
          {!loaded && (
            <View style={{ paddingVertical: 20, alignItems: "center" }}>
              <ActivityIndicator color={c.primary} />
            </View>
          )}
          {loaded && payments.length === 0 && (
            <Text style={{ color: c.mutedForeground, textAlign: "center", padding: 20 }}>
              {t("plans.historyEmpty")}
            </Text>
          )}
          {payments.map((p) => (
            <PaymentHistoryRow key={p.id} payment={p} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

function UsageRow({
  label,
  used,
  limit,
  icon,
}: {
  label: string;
  used: number;
  limit: number;
  icon: keyof typeof Feather.glyphMap;
}) {
  const c = useColors();
  const { t } = useTranslation();
  const pct = limit > 0 ? Math.min(100, (used / limit) * 100) : 0;
  const isFull = used >= limit;
  const barColor = isFull ? c.destructive : pct > 70 ? c.warning : c.primary;
  return (
    <View style={{ marginTop: 12 }}>
      <View style={styles.usageRowHeader}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <Feather name={icon} size={14} color={c.mutedForeground} />
          <Text style={{ color: c.foreground, fontSize: 13, fontWeight: "500" }}>{label}</Text>
        </View>
        <Text style={{ color: isFull ? c.destructive : c.mutedForeground, fontSize: 12 }}>
          {t("plans.used", { used, limit })}
        </Text>
      </View>
      <View style={[styles.usageBarBg, { backgroundColor: c.muted }]}>
        <View style={[styles.usageBarFill, { backgroundColor: barColor, width: `${pct}%` }]} />
      </View>
    </View>
  );
}

function PlanCard({
  plan,
  isCurrent,
  onSubscribe,
}: {
  plan: PlanId;
  isCurrent: boolean;
  onSubscribe: () => void;
}) {
  const c = useColors();
  const { t } = useTranslation();
  const limits = PLAN_LIMITS[plan];
  const price = PLAN_PRICE[plan];

  const features: { icon: keyof typeof Feather.glyphMap; text: string }[] = [
    { icon: "activity", text: t("plans.featureDiagnoses", { count: limits.diagnoses }) },
    { icon: "paperclip", text: t("plans.featureAttachments", { count: limits.attachments }) },
  ];
  if (plan === "plus") features.push({ icon: "check", text: t("plans.featureAllFree") });
  if (plan === "pro") {
    features.push({ icon: "check", text: t("plans.featureAllPlus") });
    features.push({ icon: "star", text: t("plans.featurePriority") });
  }

  const accent = plan === "pro" ? c.secondary : plan === "plus" ? c.primary : c.mutedForeground;

  return (
    <View
      style={[
        styles.planCard,
        {
          backgroundColor: c.card,
          borderColor: isCurrent ? accent : c.border,
          borderWidth: isCurrent ? 2 : 1,
        },
      ]}
    >
      <View style={styles.planHeader}>
        <View>
          <Text style={[styles.planName, { color: c.foreground }]}>
            {t(`plans.${plan}`)}
          </Text>
          {isCurrent && (
            <View style={[styles.currentBadge, { backgroundColor: accent }]}>
              <Text style={styles.currentBadgeText}>{t("plans.currentBadge")}</Text>
            </View>
          )}
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <Text style={[styles.planPrice, { color: accent }]}>
            {price === 0 ? "—" : `${price} EGP`}
          </Text>
          {price > 0 && (
            <Text style={{ color: c.mutedForeground, fontSize: 11 }}>
              {t("plans.perMonth")}
            </Text>
          )}
        </View>
      </View>

      <View style={{ gap: 8, marginTop: 12 }}>
        {features.map((f, i) => (
          <View key={i} style={styles.featureRow}>
            <Feather name={f.icon} size={14} color={accent} />
            <Text style={{ color: c.foreground, fontSize: 13, flex: 1 }}>{f.text}</Text>
          </View>
        ))}
      </View>

      {!isCurrent && plan !== "free" && (
        <TouchableOpacity
          onPress={onSubscribe}
          style={[styles.subscribeBtn, { backgroundColor: accent }]}
          activeOpacity={0.85}
        >
          <Text style={styles.subscribeText}>{t("plans.subscribe")}</Text>
          <Feather name="arrow-right" size={16} color="#fff" />
        </TouchableOpacity>
      )}
      {plan === "pro" && isCurrent && (
        <View style={{ marginTop: 14, alignItems: "center" }}>
          <Text style={{ color: c.secondary, fontWeight: "700" }}>
            {t("plans.youArePro")}
          </Text>
        </View>
      )}
    </View>
  );
}

function PaymentHistoryRow({ payment }: { payment: PaymentRow }) {
  const c = useColors();
  const { t } = useTranslation();
  const color =
    payment.status === "approved"
      ? c.success
      : payment.status === "rejected"
        ? c.destructive
        : c.warning;
  return (
    <View style={[styles.histRow, { backgroundColor: c.card, borderColor: c.border }]}>
      <View style={{ flex: 1 }}>
        <Text style={{ color: c.foreground, fontWeight: "600", fontSize: 13 }}>
          {t(`plans.${payment.plan}`)} · {payment.amountEgp} EGP
        </Text>
        <Text style={{ color: c.mutedForeground, fontSize: 11, marginTop: 2 }}>
          {fmtDate(payment.submittedAt)} · {payment.method.replace(/_/g, " ")}
        </Text>
      </View>
      <View style={[styles.histBadge, { backgroundColor: color + "20" }]}>
        <Text style={{ color, fontSize: 11, fontWeight: "700" }}>
          {t(`plans.status${payment.status[0]!.toUpperCase()}${payment.status.slice(1)}`)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { paddingHorizontal: 18, paddingBottom: 14, borderBottomWidth: 1 },
  title: { fontFamily: "Inter_700Bold", fontSize: 22 },
  subtitle: { fontSize: 13, marginTop: 4, lineHeight: 18 },
  content: { padding: 16, gap: 14 },
  usageCard: { borderWidth: 1, borderRadius: 14, padding: 14 },
  usageHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  usageTitle: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  usageRenew: { fontSize: 11 },
  usageRowHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  usageBarBg: { height: 6, borderRadius: 3, overflow: "hidden" },
  usageBarFill: { height: "100%", borderRadius: 3 },
  pendingBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  pendingText: { flex: 1, fontSize: 12 },
  planCard: { borderRadius: 16, padding: 16 },
  planHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  planName: { fontFamily: "Inter_700Bold", fontSize: 20 },
  planPrice: { fontFamily: "Inter_700Bold", fontSize: 22 },
  currentBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 6,
    alignSelf: "flex-start",
  },
  currentBadgeText: { color: "#fff", fontSize: 10, fontWeight: "700" },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  subscribeBtn: {
    marginTop: 14,
    paddingVertical: 12,
    borderRadius: 10,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  subscribeText: { color: "#fff", fontFamily: "Inter_600SemiBold", fontSize: 14 },
  sectionTitle: { fontFamily: "Inter_600SemiBold", fontSize: 15, marginBottom: 8 },
  histRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
    gap: 10,
  },
  histBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
});
