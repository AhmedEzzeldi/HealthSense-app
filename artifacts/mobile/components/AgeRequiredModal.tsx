import React, { useState } from "react";
import { Modal, StyleSheet, Text, View } from "react-native";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { useToast } from "@/components/Toast";
import { AppButton } from "@/components/AppButton";
import { DateField } from "@/components/DateField";

export function AgeRequiredModal() {
  const c = useColors();
  const { t } = useTranslation();
  const { user, updateProfile } = useAuth();
  const toast = useToast();
  const [dob, setDob] = useState("");
  const [saving, setSaving] = useState(false);

  const visible = !!user && user.role === "patient" && !user.dateOfBirth;

  async function save() {
    if (!dob) {
      toast.error(t("auth.ageRequired"));
      return;
    }
    setSaving(true);
    const res = await updateProfile({ dateOfBirth: dob });
    setSaving(false);
    if (!res.success) {
      toast.error(res.error || t("profile.saveFailed"));
      return;
    }
    toast.success(t("profile.profileUpdated"));
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={() => {}}
    >
      <View style={styles.overlay}>
        <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
          <Text style={[styles.title, { color: c.foreground }]}>
            {t("auth.ageModalTitle")}
          </Text>
          <Text style={[styles.body, { color: c.mutedForeground }]}>
            {t("auth.ageModalBody")}
          </Text>
          <DateField
            label={t("auth.dateOfBirth")}
            placeholder="YYYY-MM-DD"
            value={dob}
            onChange={setDob}
          />
          <AppButton
            title={t("auth.saveAge")}
            onPress={save}
            loading={saving}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  card: {
    width: "100%",
    maxWidth: 420,
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
    gap: 12,
  },
  title: { fontSize: 18, fontFamily: "Inter_700Bold" },
  body: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 19 },
});
