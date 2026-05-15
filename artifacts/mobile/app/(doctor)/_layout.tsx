import { Feather } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { Platform, StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";
import { useColors } from "@/hooks/useColors";

export default function DoctorTabsLayout() {
  const c = useColors();
  const { t } = useTranslation();
  const isWeb = Platform.OS === "web";
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: c.secondary,
        tabBarInactiveTintColor: c.mutedForeground,
        tabBarStyle: {
          backgroundColor: c.background,
          borderTopWidth: 1,
          borderTopColor: c.border,
          height: isWeb ? 84 : 68,
          paddingBottom: isWeb ? 34 : 12,
        },
        tabBarLabelStyle: {
          fontFamily: "Inter_500Medium",
          fontSize: 11,
          marginTop: 2,
        },
        tabBarBackground: () => (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: c.background }]} />
        ),
      }}
    >
      <Tabs.Screen
        name="appointments"
        options={{
          title: t("tabs.appointments"),
          tabBarIcon: ({ color }) => (
            <Feather name="calendar" size={22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="patients"
        options={{
          title: t("tabs.patients"),
          tabBarIcon: ({ color }) => (
            <Feather name="users" size={22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="report"
        options={{
          title: t("report.title"),
          tabBarIcon: ({ color }) => (
            <Feather name="alert-triangle" size={22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: t("common.settings"),
          tabBarIcon: ({ color }) => (
            <Feather name="settings" size={22} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="patient-detail"
        options={{
          href: null,
          title: t("doctor.patientDetail"),
        }}
      />
    </Tabs>
  );
}
