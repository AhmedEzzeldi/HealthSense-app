import { Feather } from "@expo/vector-icons";
import React, {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import {
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useColors } from "@/hooks/useColors";

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
  icon?: keyof typeof Feather.glyphMap;
}

interface ConfirmContextValue {
  confirm: (opts: ConfirmOptions) => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null);

export function useConfirm(): ConfirmContextValue["confirm"] {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error("useConfirm must be used inside ConfirmProvider");
  return ctx.confirm;
}

/**
 * ConfirmProvider — shows a single modal dialog at a time.
 *
 * Bug fixes vs. previous version:
 *   • Resolver is held in a ref (not state) so close() always invokes the latest
 *     resolver synchronously, avoiding stale-closure double-fires.
 *   • If confirm() is called while a dialog is already open, the new call is
 *     rejected immediately rather than overwriting the live dialog (no
 *     "phantom" second modal flash).
 *   • Modal uses animationType="none" so close is visually instant — no
 *     fade-out lingering after the action completes.
 */
export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);
  const resolverRef = useRef<((ok: boolean) => void) | null>(null);
  const c = useColors();

  const confirm = useCallback((o: ConfirmOptions) => {
    if (resolverRef.current) {
      // A dialog is already open — refuse the second one rather than stack them.
      return Promise.resolve(false);
    }
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
      setOpts(o);
    });
  }, []);

  const close = useCallback((result: boolean) => {
    const r = resolverRef.current;
    resolverRef.current = null;
    setOpts(null);
    if (r) r(result);
  }, []);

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
        animationType="none"
        statusBarTranslucent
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
                { backgroundColor: accentColor + "20" },
              ]}
            >
              <Feather name={iconName} size={24} color={accentColor} />
            </View>
            <Text
              style={[styles.title, { color: c.foreground }]}
              numberOfLines={2}
            >
              {opts?.title}
            </Text>
            <Text
              style={[styles.message, { color: c.mutedForeground }]}
              numberOfLines={6}
            >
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
                accessibilityRole="button"
                accessibilityLabel={opts?.cancelText || "Cancel"}
              >
                <Text style={[styles.cancelText, { color: c.foreground }]}>
                  {opts?.cancelText || "Cancel"}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.btn,
                  { backgroundColor: accentColor },
                ]}
                onPress={() => close(true)}
                accessibilityRole="button"
                accessibilityLabel={opts?.confirmText || "Confirm"}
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
    backgroundColor: "rgba(15, 23, 42, 0.55)",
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
    ...(Platform.OS === "web"
      ? ({ boxShadow: "0 12px 40px rgba(0,0,0,0.25)" } as object)
      : {
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.25,
          shadowRadius: 18,
          elevation: 12,
        }),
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
  cancelText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  confirmText: { fontSize: 14, fontFamily: "Inter_600SemiBold", color: "#fff" },
});
