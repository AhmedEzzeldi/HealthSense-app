import { Feather } from "@expo/vector-icons";
import * as Google from "expo-auth-session/providers/google";
import React, { useEffect } from "react";
import { StyleSheet, Text, TouchableOpacity } from "react-native";
import { useColors } from "@/hooks/useColors";

const WEB = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const IOS = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
const AND = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID;
const ENABLED = !!(WEB || IOS || AND);

interface Props {
  onToken: (token: string) => void;
  onError: (msg: string) => void;
}

function ConfiguredButton({ onToken, onError }: Props) {
  const c = useColors();
  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: WEB,
    iosClientId: IOS,
    androidClientId: AND,
    scopes: ["profile", "email"],
  });

  useEffect(() => {
    if (response?.type === "success") {
      const token =
        response.authentication?.accessToken ?? response.authentication?.idToken;
      if (token) onToken(token);
      else onError("Google did not return a token.");
    } else if (response?.type === "error") {
      onError(response.error?.message ?? "Google sign-in failed.");
    }
  }, [response, onToken, onError]);

  return (
    <TouchableOpacity
      style={[styles.btn, { borderColor: c.border, backgroundColor: c.card }]}
      disabled={!request}
      onPress={() => {
        promptAsync();
      }}
    >
      <Feather name="log-in" size={16} color={c.foreground} />
      <Text style={[styles.text, { color: c.foreground }]}>Continue with Google</Text>
    </TouchableOpacity>
  );
}

function PlaceholderButton({ onError }: Props) {
  const c = useColors();
  return (
    <TouchableOpacity
      style={[styles.btn, { borderColor: c.border, backgroundColor: c.card, opacity: 0.7 }]}
      onPress={() =>
        onError(
          "Google Sign-In needs a Google OAuth client ID. Set EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID to enable it.",
        )
      }
    >
      <Feather name="log-in" size={16} color={c.mutedForeground} />
      <Text style={[styles.text, { color: c.mutedForeground }]}>
        Continue with Google (setup required)
      </Text>
    </TouchableOpacity>
  );
}

export function GoogleSignInButton(props: Props) {
  return ENABLED ? <ConfiguredButton {...props} /> : <PlaceholderButton {...props} />;
}

const styles = StyleSheet.create({
  btn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  text: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
});
