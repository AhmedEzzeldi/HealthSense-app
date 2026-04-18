import { Stack } from "expo-router";
import React from "react";
import colors from "@/constants/colors";

export default function AuthLayout() {
  const c = colors.light;
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: c.background },
      }}
    />
  );
}
