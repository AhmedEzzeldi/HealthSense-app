import { Feather } from "@expo/vector-icons";
import React, { createContext, useContext, useState, useCallback } from "react";
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import colors from "@/constants/colors";

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
  icon?: keyof typeof Feather.glyphMap;
}

type Resolver = (ok: boolean) => void;

interface ConfirmContextValue {
  confirm: (opts: ConfirmOptions) => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null);

export function useConfirm(): ConfirmContextValue["confirm"] {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error("useConfirm must be used inside ConfirmProvider");
  return ctx.confirm;
}

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const [resolver, setResolver] = useState<Resolver | null>(null);
  const c = colors.light;

  const confirm = useCallback((o: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setOpts(o);
      setResolver(() => resolve);
    });
  }, []);

  function close(result: boolean) {
    if (resolver) resolver(result);
    setOpts(null);
    setResolver(null);
  }

  const visible = !!opts;
  const isDestructive = !!opts?.destructive;
  const accentColor = isDestructive ? c.destructive : c.primary;
  const iconName: keyof typeof Feather.glyphMap =
    opts?.icon || (isDestructive ? "alert-triangle" : "help-circle");

  return (
    <ConfirmContext.Provider value={{ confirm }}>
      {children}
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() => close(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => close(false)}>
          <Pressable
            style={[
              styles.card,
              { backgroundColor: c.background, borderColor: c.border },
            ]}
            onPress={(e) => e.stopPropagation()}
          >
            <View
              style={[
                styles.iconWrap,
                { backgroundColor: accentColor + "15" },
              ]}
            >
              <Feather name={iconName} size={24} color={accentColor} />
            </View>
            <Text style={[styles.title, { color: c.foreground }]}>
              {opts?.title}
            </Text>
            <Text style={[styles.message, { color: c.mutedForeground }]}>
              {opts?.message}
            </Text>
            <View style={styles.buttonRow}>
              <TouchableOpacity
                style={[
                  styles.btn,
                  styles.cancelBtn,
                  { backgroundColor: c.muted, borderColor: c.border },
                ]}
                onPress={() => close(false)}
              >
                <Text style={[styles.cancelText, { color: c.foreground }]}>
                  {opts?.cancelText || "Cancel"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.btn,
                  styles.confirmBtn,
                  { backgroundColor: accentColor },
                ]}
                onPress={() => close(true)}
              >
                <Text style={styles.confirmText}>
                  {opts?.confirmText || "Confirm"}
                </Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </ConfirmContext.Provider>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 18,
    borderWidth: 1,
    padding: 22,
    alignItems: "center",
    gap: 12,
  },
  iconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 18, fontFamily: "Inter_700Bold", textAlign: "center" },
  message: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 20,
  },
  buttonRow: { flexDirection: "row", gap: 10, marginTop: 8, width: "100%" },
  btn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: "center",
  },
  cancelBtn: { borderWidth: 1 },
  confirmBtn: {},
  cancelText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  confirmText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#fff" },
});
