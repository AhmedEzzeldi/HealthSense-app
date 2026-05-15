import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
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
import { Platform } from "react-native";

interface DocAppointment {
  id: string;
  patientId: string;
  startsAt: string;
  patient: { id: string; name: string; email: string };
}

export default function DoctorPatientsScreen() {
  const c = useColors();
  const { t } = useTranslation();
  useReadable(t("a11y.doctorPatientsSummary"));
  const insets = useSafeAreaInsets();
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
      } catch {
      } finally {
        setLoading(false);
      }
    })();
  }, [user]);

  const unique = useMemo(() => {
    const seen = new Set<string>();
    const out: DocAppointment[] = [];
    for (const a of list) {
      if (!a.patient?.id || seen.has(a.patient.id)) continue;
      seen.add(a.patient.id);
      out.push(a);
    }
    return out;
  }, [list]);

  return (
    <View style={[styles.flex, { backgroundColor: c.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + topPaddingWeb + 12 }]}>
        <Text style={[styles.title, { color: c.foreground }]}>{t("tabs.patients")}</Text>
      </View>
      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={c.secondary} />
        </View>
      ) : (
        <FlatList
          data={unique}
          keyExtractor={(a) => a.patientId}
          contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: insets.bottom + 90 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.row, { backgroundColor: c.card, borderColor: c.border }]}
              onPress={() =>
                router.push({
                  pathname: "/(doctor)/patient-detail",
                  params: { patientId: item.patientId },
                })
              }
              activeOpacity={0.85}
            >
              <View style={[styles.avatar, { backgroundColor: c.secondary + "20" }]}>
                <Text style={[styles.avatarText, { color: c.secondary }]}>
                  {item.patient.name.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, { color: c.foreground }]}>
                  {item.patient.name}
                </Text>
                <Text style={[styles.email, { color: c.mutedForeground }]}>
                  {item.patient.email}
                </Text>
              </View>
              <Feather name="chevron-right" size={18} color={c.mutedForeground} />
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="users" size={42} color={c.border} />
              <Text style={[styles.emptyText, { color: c.mutedForeground }]}>
                {t("doctor.noPatients")}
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
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 17, fontFamily: "Inter_700Bold" },
  name: { fontSize: 15, fontFamily: "Inter_700Bold" },
  email: { fontSize: 12, fontFamily: "Inter_400Regular", marginTop: 2 },
  empty: { alignItems: "center", paddingTop: 80, gap: 10 },
  emptyText: { fontSize: 13, fontFamily: "Inter_400Regular" },
});
