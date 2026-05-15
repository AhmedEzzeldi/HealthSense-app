import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { useReadable } from "@/context/ScreenReaderContext";
import { api } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { useToast } from "@/components/Toast";
import { WelcomeTour } from "@/components/WelcomeTour";

interface DocAppointment {
  id: string;
  patientId: string;
  startsAt: string;
  status: string;
  notes: string | null;
  clinicName: string | null;
  patient: { id: string; name: string; email: string };
}

export default function DoctorAppointmentsScreen() {
  const c = useColors();
  const { t } = useTranslation();
  useReadable(t("a11y.doctorAppointmentsSummary"));
  const insets = useSafeAreaInsets();
  const toast = useToast();
  const { user } = useAuth();
  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;

  const [list, setList] = useState<DocAppointment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      try {
        const res = await api.get<{ appointments: DocAppointment[] }>(
          `/appointments/doctor/by-user/${encodeURIComponent(user.id)}`,
        );
        setList(res.appointments);
      } catch (e) {
        toast.error(t("doctor.couldNotLoadAppointments"));
      } finally {
        setLoading(false);
      }
    })();
  }, [user, toast, t]);

  return (
    <View style={[styles.flex, { backgroundColor: c.background }]}>
      <WelcomeTour />
      <View style={[styles.header, { paddingTop: insets.top + topPaddingWeb + 12 }]}>
        <Text style={[styles.title, { color: c.foreground }]}>
          {t("doctor.appointmentsTitle")}
        </Text>
      </View>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={c.secondary} />
        </View>
      ) : (
        <FlatList
          data={list}
          keyExtractor={(a) => a.id}
          contentContainerStyle={{
            padding: 16,
            gap: 10,
            paddingBottom: insets.bottom + 90,
          }}
          renderItem={({ item }) => {
            const dt = new Date(item.startsAt);
            return (
              <TouchableOpacity
                style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}
                onPress={() =>
                  router.push({
                    pathname: "/(doctor)/patient-detail",
                    params: { patientId: item.patientId },
                  })
                }
                activeOpacity={0.85}
              >
                <View style={styles.row}>
                  <View style={[styles.avatar, { backgroundColor: c.secondary + "20" }]}>
                    <Text style={[styles.avatarText, { color: c.secondary }]}>
                      {item.patient?.name?.charAt(0)?.toUpperCase() || "?"}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.name, { color: c.foreground }]} numberOfLines={1}>
                      {item.patient?.name || t("doctor.patientFallback")}
                    </Text>
                    <Text style={[styles.meta, { color: c.mutedForeground }]}>
                      {dt.toLocaleString()}
                    </Text>
                  </View>
                  <Feather name="chevron-right" size={18} color={c.mutedForeground} />
                </View>
                {item.notes && (
                  <Text style={[styles.notes, { color: c.foreground }]} numberOfLines={2}>
                    {item.notes}
                  </Text>
                )}
              </TouchableOpacity>
            );
          }}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="calendar" size={42} color={c.border} />
              <Text style={[styles.emptyText, { color: c.mutedForeground }]}>
                {t("doctor.noAppointments")}
              </Text>
            </View>
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { paddingHorizontal: 16, paddingBottom: 12 },
  title: { fontSize: 22, fontFamily: "Inter_700Bold" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  card: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 8 },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 17, fontFamily: "Inter_700Bold" },
  name: { fontSize: 15, fontFamily: "Inter_700Bold" },
  meta: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  notes: { fontSize: 13, fontFamily: "Inter_400Regular" },
  empty: { alignItems: "center", paddingTop: 80, gap: 10 },
  emptyText: { fontSize: 13, fontFamily: "Inter_400Regular" },
});
