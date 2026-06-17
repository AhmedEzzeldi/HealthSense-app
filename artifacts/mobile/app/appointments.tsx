import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { useReadable } from "@/context/ScreenReaderContext";
import QRCode from "react-native-qrcode-svg";
import { api } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { useToast } from "@/components/Toast";
import { confirm } from "@/utils/confirm";

interface Appointment {
  id: string;
  patientId: string;
  startsAt: string;
  durationMinutes: number;
  status: "booked" | "completed" | "cancelled" | "no_show";
  qrToken: string;
  clinicName: string | null;
  hospitalName: string | null;
  hospitalAddress: string | null;
  doctorName: string | null;
}

export default function AppointmentsScreen() {
  const c = useColors();
  const { t, i18n } = useTranslation();
  useReadable(t("a11y.appointmentsSummary"));
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ highlight?: string }>();
  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;

  const [list, setList] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [qrFor, setQrFor] = useState<Appointment | null>(null);

  async function load() {
    if (!user) return;
    try {
      const res = await api.get<{ appointments: Appointment[] }>(
        `/appointments/patient/${encodeURIComponent(user.id)}`,
      );
      setList(res.appointments);
      if (params.highlight) {
        const found = res.appointments.find((a) => a.id === params.highlight);
        if (found) setQrFor(found);
      }
    } catch (e) {
      toast.error(t("appointments.loadFailed"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  async function cancelOne(a: Appointment) {
    const ok = await confirm({
      title: t("common.confirm"),
      message: t("appointments.cancelMsg", { clinic: a.clinicName || "" }),
      destructive: true,
      confirmText: t("common.confirm"),
    });
    if (!ok) return;
    try {
      await api.patch(`/appointments/${a.id}/cancel`, {
        actorId: user!.id,
        actorName: user!.name,
      });
      toast.success(t("appointments.cancelled"));
      load();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function deleteOne(a: Appointment) {
    const ok = await confirm({
      title: t("appointments.deleteTitle"),
      message: t("appointments.deleteMsg"),
      destructive: true,
      confirmText: t("common.delete"),
    });
    if (!ok) return;
    try {
      await api.delete(
        `/appointments/${a.id}?actorId=${encodeURIComponent(user!.id)}`,
      );
      toast.success(t("appointments.deleted"));
      load();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function clearAll() {
    const ok = await confirm({
      title: t("appointments.clearTitle"),
      message: t("appointments.clearMsg"),
      destructive: true,
      confirmText: t("appointments.clearAll"),
    });
    if (!ok) return;
    try {
      await api.delete(
        `/appointments/patient/${encodeURIComponent(user!.id)}/clear`,
      );
      toast.success(t("appointments.cleared"));
      load();
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  const hasClearable = list.some(
    (a) => a.status !== "booked" || new Date(a.startsAt).getTime() < Date.now(),
  );

  return (
    <View style={[styles.flex, { backgroundColor: c.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + topPaddingWeb + 12,
            backgroundColor: c.background,
            borderBottomColor: c.border,
          },
        ]}
      >
        <TouchableOpacity onPress={() => router.back()} hitSlop={8} style={{ width: 30 }}>
          <Feather name="arrow-left" size={22} color={c.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: c.foreground }]} numberOfLines={1}>
          {t("clinics.upcoming")}
        </Text>
        {hasClearable ? (
          <TouchableOpacity onPress={clearAll} hitSlop={8} style={{ minWidth: 30, alignItems: "flex-end" }}>
            <Text style={[styles.clearText, { color: c.destructive }]} numberOfLines={1}>
              {t("appointments.clearAll")}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 30 }} />
        )}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={c.primary} />
        </View>
      ) : (
        <FlatList
          data={list}
          keyExtractor={(a) => a.id}
          contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 32, gap: 10 }}
          renderItem={({ item }) => {
            const dt = new Date(item.startsAt);
            const cancelled = item.status === "cancelled";
            const isPast = dt.getTime() < Date.now();
            const deletable = item.status !== "booked" || isPast;
            return (
              <View
                style={[
                  styles.card,
                  {
                    backgroundColor: c.card,
                    borderColor: c.border,
                    opacity: cancelled ? 0.6 : 1,
                  },
                ]}
              >
                <View style={styles.cardHead}>
                  <Text style={[styles.clinic, { color: c.foreground }]} numberOfLines={1}>
                    {item.clinicName || item.hospitalName || t("appointments.clinic")}
                  </Text>
                  {cancelled && (
                    <View style={[styles.statusPill, { backgroundColor: c.destructive + "20" }]}>
                      <Text style={[styles.statusText, { color: c.destructive }]}>
                        {t("appointments.cancelled")}
                      </Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.meta, { color: c.mutedForeground }]}>
                  {item.hospitalName} · {item.doctorName || ""}
                </Text>
                <View style={styles.metaRow}>
                  <Feather name="calendar" size={13} color={c.primary} />
                  <Text style={[styles.metaStrong, { color: c.foreground }]}>
                    {dt.toLocaleString(i18n.language === "ar" ? "ar-EG" : "en-US")}
                  </Text>
                </View>
                {!cancelled && !isPast && (
                  <View style={styles.actions}>
                    <TouchableOpacity
                      onPress={() => setQrFor(item)}
                      style={[styles.btn, { backgroundColor: c.primary }]}
                    >
                      <Feather name="maximize" size={13} color={c.primaryForeground} />
                      <Text style={[styles.btnText, { color: c.primaryForeground }]}>
                        {t("appointments.qr")}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => cancelOne(item)}
                      style={[styles.btn, { backgroundColor: c.muted, borderWidth: 1, borderColor: c.border }]}
                    >
                      <Feather name="x" size={13} color={c.foreground} />
                      <Text style={[styles.btnText, { color: c.foreground }]}>
                        {t("common.cancel")}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
                {deletable && (
                  <View style={styles.actions}>
                    <TouchableOpacity
                      onPress={() => deleteOne(item)}
                      style={[styles.btn, { backgroundColor: c.destructive + "15", borderWidth: 1, borderColor: c.destructive + "40" }]}
                    >
                      <Feather name="trash-2" size={13} color={c.destructive} />
                      <Text style={[styles.btnText, { color: c.destructive }]}>
                        {t("common.delete")}
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="calendar" size={42} color={c.border} />
              <Text style={[styles.emptyText, { color: c.mutedForeground }]}>
                {t("clinics.noAppointments")}
              </Text>
            </View>
          }
        />
      )}

      <Modal
        visible={qrFor !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setQrFor(null)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setQrFor(null)}>
          <Pressable
            style={[styles.modalCard, { backgroundColor: c.card, borderColor: c.border }]}
            onPress={(e) => e.stopPropagation()}
          >
            <Text style={[styles.modalTitle, { color: c.foreground }]}>
              {t("clinics.yourQrCode")}
            </Text>
            {qrFor && (
              <View style={{ padding: 8, backgroundColor: "#fff", borderRadius: 8 }}>
                <QRCode
                  value={JSON.stringify({
                    apt: qrFor.id,
                    qr: qrFor.qrToken,
                    patient: qrFor.patientId,
                  })}
                  size={220}
                />
              </View>
            )}
            <Text style={[styles.modalBody, { color: c.mutedForeground }]}>
              {t("clinics.showAtReception")}
            </Text>
            <TouchableOpacity
              onPress={() => setQrFor(null)}
              style={[styles.modalBtn, { backgroundColor: c.primary }]}
            >
              <Text style={[styles.btnText, { color: c.primaryForeground }]}>
                {t("common.done")}
              </Text>
            </TouchableOpacity>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 8,
  },
  title: { flex: 1, textAlign: "center", fontSize: 16, fontFamily: "Inter_700Bold" },
  clearText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  card: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 6 },
  cardHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  clinic: { fontSize: 15, fontFamily: "Inter_700Bold", flex: 1 },
  statusPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  statusText: { fontSize: 11, fontFamily: "Inter_700Bold" },
  meta: { fontSize: 12, fontFamily: "Inter_400Regular" },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
  metaStrong: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  actions: { flexDirection: "row", gap: 8, marginTop: 8 },
  btn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  btnText: { fontSize: 13, fontFamily: "Inter_700Bold" },
  empty: { alignItems: "center", paddingTop: 80, gap: 10 },
  emptyText: { fontSize: 13, fontFamily: "Inter_400Regular" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  modalCard: {
    width: "100%",
    maxWidth: 320,
    borderRadius: 18,
    borderWidth: 1,
    padding: 22,
    gap: 14,
    alignItems: "center",
  },
  modalTitle: { fontSize: 16, fontFamily: "Inter_700Bold", textAlign: "center" },
  modalBody: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" },
  modalBtn: { paddingHorizontal: 28, paddingVertical: 11, borderRadius: 10 },
});
