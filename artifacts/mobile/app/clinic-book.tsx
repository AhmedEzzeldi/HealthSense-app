import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { api } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { useToast } from "@/components/Toast";

interface Clinic {
  id: string;
  hospitalId: string;
  name: string;
  specialty: string;
  description: string | null;
  fee: number;
  appointmentDurationMinutes: number;
  schedule: Record<
    string,
    { open: string; close: string; closed?: boolean }
  >;
  doctorName: string | null;
  doctorBio: string | null;
}

interface BookedSlot {
  startsAt: string;
  durationMinutes: number;
}

const DAY_KEYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;
const DAY_LABEL_KEYS = [
  "clinics.daySun",
  "clinics.dayMon",
  "clinics.dayTue",
  "clinics.dayWed",
  "clinics.dayThu",
  "clinics.dayFri",
  "clinics.daySat",
] as const;

function generateSlots(
  schedule: Clinic["schedule"],
  date: Date,
  duration: number,
): Date[] {
  const day = DAY_KEYS[date.getUTCDay()]!;
  const slot = schedule[day];
  if (!slot || slot.closed) return [];
  const [oh, om] = slot.open.split(":").map(Number);
  const [ch, cm] = slot.close.split(":").map(Number);
  const out: Date[] = [];
  let cur = new Date(date);
  cur.setUTCHours(oh!, om!, 0, 0);
  const end = new Date(date);
  end.setUTCHours(ch!, cm!, 0, 0);
  while (cur.getTime() + duration * 60_000 <= end.getTime()) {
    out.push(new Date(cur));
    cur = new Date(cur.getTime() + duration * 60_000);
  }
  return out;
}

export default function ClinicBookScreen() {
  const c = useColors();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { user } = useAuth();
  const params = useLocalSearchParams<{ clinicId: string }>();
  const clinicId = params.clinicId as string;
  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;

  const [clinic, setClinic] = useState<Clinic | null>(null);
  const [booked, setBooked] = useState<BookedSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [dayOffset, setDayOffset] = useState(0);
  const [picked, setPicked] = useState<Date | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!clinicId) return;
    (async () => {
      try {
        const [cRes, bRes] = await Promise.all([
          api.get<{ clinic: Clinic }>(`/clinics/${encodeURIComponent(clinicId)}`),
          api.get<{ booked: BookedSlot[] }>(
            `/appointments/clinic/${encodeURIComponent(clinicId)}/booked`,
          ),
        ]);
        setClinic(cRes.clinic);
        setBooked(bRes.booked);
      } catch (e) {
        toast.error(t("clinics.loadFailed"));
      } finally {
        setLoading(false);
      }
    })();
  }, [clinicId, toast]);

  const today = useMemo(() => {
    const d = new Date();
    d.setUTCHours(0, 0, 0, 0);
    return d;
  }, []);

  const selectedDate = useMemo(() => {
    const d = new Date(today);
    d.setUTCDate(d.getUTCDate() + dayOffset);
    return d;
  }, [today, dayOffset]);

  const slots = useMemo(() => {
    if (!clinic) return [];
    return generateSlots(
      clinic.schedule,
      selectedDate,
      clinic.appointmentDurationMinutes,
    );
  }, [clinic, selectedDate]);

  const isTaken = (slot: Date): boolean => {
    const start = slot.getTime();
    const end = start + (clinic?.appointmentDurationMinutes ?? 30) * 60_000;
    return booked.some((b) => {
      const bStart = new Date(b.startsAt).getTime();
      const bEnd = bStart + b.durationMinutes * 60_000;
      return start < bEnd && end > bStart;
    });
  };

  async function confirmBook() {
    if (!user || !clinic || !picked) return;
    setSubmitting(true);
    try {
      const res = await api.post<{ appointment: { id: string } }>("/appointments", {
        patientId: user.id,
        clinicId: clinic.id,
        startsAt: picked.toISOString(),
      });
      toast.success(t("clinics.bookingSuccess"));
      router.replace({
        pathname: "/appointments",
        params: { highlight: res.appointment.id },
      });
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading || !clinic) {
    return (
      <View
        style={[
          styles.flex,
          { alignItems: "center", justifyContent: "center", backgroundColor: c.background },
        ]}
      >
        <ActivityIndicator color={c.primary} />
      </View>
    );
  }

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
          {t("clinics.bookNow")}
        </Text>
        <View style={{ width: 30 }} />
      </View>

      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: insets.bottom + 32 }}
      >
        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          <Text style={[styles.clinicName, { color: c.foreground }]}>{clinic.name}</Text>
          <Text style={[styles.row, { color: c.mutedForeground }]}>
            {t("clinics.doctor")}: {clinic.doctorName || "—"}
          </Text>
          <Text style={[styles.row, { color: c.mutedForeground }]}>
            {t("clinics.specialty")}: {clinic.specialty}
          </Text>
          <View style={styles.metaPills}>
            <View style={[styles.pill, { backgroundColor: c.primary + "15" }]}>
              <Feather name="dollar-sign" size={11} color={c.primary} />
              <Text style={[styles.pillText, { color: c.primary }]}>
                {clinic.fee} {t("hospitals.egp")}
              </Text>
            </View>
            <View style={[styles.pill, { backgroundColor: c.muted }]}>
              <Feather name="clock" size={11} color={c.foreground} />
              <Text style={[styles.pillText, { color: c.foreground }]}>
                {clinic.appointmentDurationMinutes} {t("clinics.minutes")}
              </Text>
            </View>
          </View>
        </View>

        <Text style={[styles.subhead, { color: c.foreground }]}>{t("clinics.pickDate")}</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingRight: 8 }}
        >
          {Array.from({ length: 14 }).map((_, i) => {
            const d = new Date(today);
            d.setUTCDate(d.getUTCDate() + i);
            const active = i === dayOffset;
            return (
              <TouchableOpacity
                key={i}
                onPress={() => {
                  setDayOffset(i);
                  setPicked(null);
                }}
                style={[
                  styles.dayBtn,
                  {
                    backgroundColor: active ? c.primary : c.card,
                    borderColor: active ? c.primary : c.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.dayLabel,
                    { color: active ? c.primaryForeground : c.mutedForeground },
                  ]}
                >
                  {t(DAY_LABEL_KEYS[d.getUTCDay()]!)}
                </Text>
                <Text
                  style={[
                    styles.dayNum,
                    { color: active ? c.primaryForeground : c.foreground },
                  ]}
                >
                  {d.getUTCDate()}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <Text style={[styles.subhead, { color: c.foreground }]}>{t("clinics.pickTime")}</Text>
        {slots.length === 0 ? (
          <Text style={[styles.empty, { color: c.mutedForeground }]}>
            {t("clinics.closedDay")}
          </Text>
        ) : (
          <View style={styles.slotsGrid}>
            {slots.map((slot) => {
              const taken = isTaken(slot);
              const active = picked?.getTime() === slot.getTime();
              const label = `${slot.getUTCHours().toString().padStart(2, "0")}:${slot.getUTCMinutes().toString().padStart(2, "0")}`;
              return (
                <TouchableOpacity
                  key={slot.toISOString()}
                  disabled={taken}
                  onPress={() => setPicked(slot)}
                  style={[
                    styles.slot,
                    {
                      backgroundColor: taken
                        ? c.muted
                        : active
                          ? c.primary
                          : c.card,
                      borderColor: active ? c.primary : c.border,
                      opacity: taken ? 0.5 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.slotText,
                      {
                        color: active
                          ? c.primaryForeground
                          : taken
                            ? c.mutedForeground
                            : c.foreground,
                        textDecorationLine: taken ? "line-through" : "none",
                      },
                    ]}
                  >
                    {label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <TouchableOpacity
          onPress={confirmBook}
          disabled={!picked || submitting}
          style={[
            styles.confirm,
            {
              backgroundColor: !picked || submitting ? c.mutedForeground : c.primary,
            },
          ]}
        >
          <Text style={[styles.confirmText, { color: c.primaryForeground }]}>
            {submitting ? t("common.loading") : t("clinics.confirmBooking")}
          </Text>
        </TouchableOpacity>
      </ScrollView>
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
  card: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 6 },
  clinicName: { fontSize: 17, fontFamily: "Inter_700Bold" },
  row: { fontSize: 13, fontFamily: "Inter_500Medium" },
  metaPills: { flexDirection: "row", gap: 6, marginTop: 6 },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  pillText: { fontSize: 12, fontFamily: "Inter_700Bold" },
  subhead: { fontSize: 13, fontFamily: "Inter_700Bold", marginTop: 4 },
  dayBtn: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    minWidth: 56,
  },
  dayLabel: { fontSize: 11, fontFamily: "Inter_500Medium" },
  dayNum: { fontSize: 16, fontFamily: "Inter_700Bold", marginTop: 2 },
  slotsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  slot: {
    width: "23%",
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
  },
  slotText: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  empty: { fontSize: 13, fontFamily: "Inter_400Regular" },
  confirm: {
    marginTop: 14,
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: "center",
  },
  confirmText: { fontSize: 15, fontFamily: "Inter_700Bold" },
});
