import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

let webPermissionRequested = false;

export async function ensureNotificationPermission(): Promise<{
  granted: boolean;
  reason?: string;
}> {
  try {
    if (Platform.OS === "web") {
      if (typeof Notification === "undefined") {
        return { granted: false, reason: "Notifications not supported in this browser." };
      }
      if (Notification.permission === "granted") return { granted: true };
      if (Notification.permission === "denied")
        return { granted: false, reason: "Permission denied. Enable in browser settings." };
      if (!webPermissionRequested) {
        webPermissionRequested = true;
        const result = await Notification.requestPermission();
        return { granted: result === "granted" };
      }
      return { granted: false };
    }

    const existing = await Notifications.getPermissionsAsync();
    if (existing.status === "granted") return { granted: true };
    if (!existing.canAskAgain) {
      return { granted: false, reason: "Enable notifications in system settings." };
    }
    const requested = await Notifications.requestPermissionsAsync();
    return { granted: requested.status === "granted" };
  } catch (e) {
    return { granted: false, reason: (e as Error).message };
  }
}

export async function notifyAnalysisComplete(args: {
  disease: string;
  confidence: number;
  urgency: string;
}): Promise<void> {
  const title = "Your symptom check is ready";
  const body = `${args.disease} (${args.confidence}% match) · ${args.urgency}`;

  if (Platform.OS === "web") {
    if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
    try {
      new Notification(title, { body });
    } catch {
      // ignore
    }
    return;
  }

  await Notifications.scheduleNotificationAsync({
    content: { title, body, sound: true },
    trigger: null, // immediate
  });
}

export async function getNativePushToken(): Promise<string | null> {
  if (Platform.OS === "web") return null;
  try {
    const token = await Notifications.getExpoPushTokenAsync();
    return token.data ?? null;
  } catch {
    return null;
  }
}
