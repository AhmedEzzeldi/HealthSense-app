import { Alert, Platform } from "react-native";

interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
}

export function confirm(opts: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    if (Platform.OS === "web") {
      const ok = window.confirm(`${opts.title}\n\n${opts.message}`);
      resolve(ok);
      return;
    }
    Alert.alert(
      opts.title,
      opts.message,
      [
        {
          text: opts.cancelText || "Cancel",
          style: "cancel",
          onPress: () => resolve(false),
        },
        {
          text: opts.confirmText || "Confirm",
          style: opts.destructive ? "destructive" : "default",
          onPress: () => resolve(true),
        },
      ],
      { cancelable: true, onDismiss: () => resolve(false) }
    );
  });
}
