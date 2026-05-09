import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useHistory } from "@/context/HistoryContext";
import { useColors } from "@/hooks/useColors";
import { AgeBanner } from "@/components/AgeBanner";
import { WelcomeTour } from "@/components/WelcomeTour";

const TIPS = [
  { icon: "droplet" as const, text: "Drink 8 glasses of water daily" },
  { icon: "sun" as const, text: "Get at least 30 mins of sunlight" },
  { icon: "moon" as const, text: "Aim for 7-9 hours of sleep" },
  { icon: "activity" as const, text: "Exercise at least 3x per week" },
];

export default function HomeScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { records } = useHistory();
  const isAdmin = user?.role === "admin";

  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;

  const recentRecord = records.filter((r) => r.userId === user?.id)[0];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: c.background }}
      contentContainerStyle={[
        styles.container,
        {
          paddingTop: insets.top + topPaddingWeb + 16,
          paddingBottom: insets.bottom + 90,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.greeting, { color: c.mutedForeground }]}>
            Good {getGreeting()},
          </Text>
          <Text style={[styles.name, { color: c.foreground }]}>
            {user?.name?.split(" ")[0] || "User"}
          </Text>
        </View>
        <View style={[styles.avatarCircle, { backgroundColor: c.primary }]}>
          <Text style={styles.avatarText}>
            {user?.name?.charAt(0)?.toUpperCase() || "U"}
          </Text>
        </View>
      </View>

      {!isAdmin && <AgeBanner />}
      <WelcomeTour />

      {!isAdmin && (
        <>
          <TouchableOpacity
            style={[styles.checkCard, { backgroundColor: c.secondary, marginBottom: 14 }]}
            onPress={() => router.push("/appointments")}
            activeOpacity={0.9}
            accessibilityRole="button"
          >
            <View style={styles.checkCardContent}>
              <View>
                <Text style={styles.checkCardTitle}>My Appointments</Text>
                <Text style={styles.checkCardSub}>
                  Book and manage clinic visits with QR check-in
                </Text>
              </View>
              <View style={styles.checkCardIcon}>
                <Feather name="calendar" size={22} color="#fff" />
              </View>
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.checkCard, { backgroundColor: c.primary }]}
            onPress={() => router.push("/symptom-wizard")}
            activeOpacity={0.9}
          >
            <View style={styles.checkCardContent}>
              <View>
                <Text style={styles.checkCardTitle}>Check Your Symptoms</Text>
                <Text style={styles.checkCardSub}>
                  Get AI-powered disease prediction in under a minute
                </Text>
              </View>
              <View style={styles.checkCardIcon}>
                <Feather name="chevron-right" size={24} color="#fff" />
              </View>
            </View>
            <View style={styles.checkCardBadge}>
              <Feather name="zap" size={13} color={c.primary} />
              <Text style={[styles.checkCardBadgeText, { color: c.primary }]}>
                AI-Powered
              </Text>
            </View>
          </TouchableOpacity>

          {recentRecord && (
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: c.foreground }]}>
                Last Analysis
              </Text>
              <TouchableOpacity
                style={[styles.recentCard, { backgroundColor: c.card, borderColor: c.border }]}
                onPress={() => router.push("/history")}
                activeOpacity={0.8}
              >
                <View style={styles.recentCardLeft}>
                  <Feather name="file-text" size={20} color={c.primary} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.recentDisease, { color: c.foreground }]}>
                      {recentRecord.results[0]?.disease}
                    </Text>
                    <Text style={[styles.recentDate, { color: c.mutedForeground }]}>
                      {new Date(recentRecord.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </Text>
                  </View>
                </View>
                <Feather name="chevron-right" size={18} color={c.mutedForeground} />
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: c.foreground }]}>
              Quick Actions
            </Text>
            <View style={styles.quickGrid}>
              <QuickAction
                icon="search"
                label="Symptom Check"
                color={c.primary}
                onPress={() => router.push("/symptom-wizard")}
              />
              <QuickAction
                icon="clock"
                label="History"
                color={c.secondary}
                onPress={() => router.push("/history")}
              />
              <QuickAction
                icon="map-pin"
                label="Hospitals"
                color="#8B5CF6"
                onPress={() => router.push("/hospitals")}
              />
              <QuickAction
                icon="user"
                label="Profile"
                color="#F59E0B"
                onPress={() => router.push("/(tabs)/profile")}
              />
            </View>
          </View>
        </>
      )}

      {isAdmin && (
        <TouchableOpacity
          style={[styles.checkCard, { backgroundColor: c.secondary }]}
          onPress={() => router.push("/(tabs)/admin")}
          activeOpacity={0.9}
        >
          <View style={styles.checkCardContent}>
            <View>
              <Text style={styles.checkCardTitle}>Admin Dashboard</Text>
              <Text style={styles.checkCardSub}>
                Manage users, models, and system data
              </Text>
            </View>
            <View style={styles.checkCardIcon}>
              <Feather name="shield" size={24} color="#fff" />
            </View>
          </View>
        </TouchableOpacity>
      )}

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: c.foreground }]}>
          Health Tips
        </Text>
        {TIPS.map((tip, i) => (
          <View
            key={i}
            style={[styles.tipCard, { backgroundColor: c.card, borderColor: c.border }]}
          >
            <View style={[styles.tipIcon, { backgroundColor: c.primary + "15" }]}>
              <Feather name={tip.icon} size={18} color={c.primary} />
            </View>
            <Text style={[styles.tipText, { color: c.foreground }]}>{tip.text}</Text>
          </View>
        ))}
      </View>

      <View style={[styles.disclaimerBox, { backgroundColor: c.muted }]}>
        <Feather name="info" size={14} color={c.mutedForeground} />
        <Text style={[styles.disclaimerText, { color: c.mutedForeground }]}>
          HealthSense provides educational insights only. Always consult a qualified
          healthcare professional for medical advice.
        </Text>
      </View>
    </ScrollView>
  );
}

function QuickAction({
  icon,
  label,
  color,
  onPress,
}: {
  icon: keyof typeof Feather.glyphMap;
  label: string;
  color: string;
  onPress: () => void;
}) {
  const c = useColors();
  return (
    <TouchableOpacity
      style={[styles.quickItem, { backgroundColor: c.card, borderColor: c.border }]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={[styles.quickItemIcon, { backgroundColor: color + "20" }]}>
        <Feather name={icon} size={22} color={color} />
      </View>
      <Text style={[styles.quickItemLabel, { color: c.foreground }]}>{label}</Text>
    </TouchableOpacity>
  );
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20 },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 24,
  },
  greeting: { fontSize: 14, fontFamily: "Inter_400Regular" },
  name: { fontSize: 26, fontFamily: "Inter_700Bold" },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { color: "#fff", fontSize: 18, fontFamily: "Inter_700Bold" },
  checkCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  checkCardContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  checkCardTitle: {
    color: "#fff",
    fontSize: 18,
    fontFamily: "Inter_700Bold",
    marginBottom: 4,
  },
  checkCardSub: { color: "rgba(255,255,255,0.8)", fontSize: 13, fontFamily: "Inter_400Regular", maxWidth: 220 },
  checkCardIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  checkCardBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#fff",
    alignSelf: "flex-start",
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 12,
  },
  checkCardBadgeText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  section: { marginBottom: 24 },
  sectionTitle: { fontSize: 18, fontFamily: "Inter_700Bold", marginBottom: 12 },
  recentCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
  },
  recentCardLeft: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  recentDisease: { fontSize: 15, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  recentDate: { fontSize: 12, fontFamily: "Inter_400Regular" },
  quickGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
  },
  quickItem: {
    width: "46%",
    borderWidth: 1,
    borderRadius: 14,
    padding: 16,
    alignItems: "center",
    gap: 8,
  },
  quickItemIcon: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
  },
  quickItemLabel: { fontSize: 13, fontFamily: "Inter_500Medium" },
  tipCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
  },
  tipIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  tipText: { fontSize: 14, fontFamily: "Inter_400Regular", flex: 1 },
  disclaimerBox: {
    flexDirection: "row",
    gap: 8,
    padding: 14,
    borderRadius: 10,
    marginTop: 4,
  },
  disclaimerText: { fontSize: 12, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 18 },
});
