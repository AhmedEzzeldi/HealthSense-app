import { Feather } from "@expo/vector-icons";
import React, { useState } from "react";
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import { useTranslation } from "react-i18next";
import { api } from "@/services/api";
import { useColors } from "@/hooks/useColors";
import { useToast } from "@/components/Toast";

export type Assessment = "correct" | "incorrect" | "partially";

export interface DiagnosisFeedback {
  id: string;
  historyRecordId: string;
  assessment: Assessment;
  correctedDiagnosis: string | null;
  note: string | null;
  adminStatus: "new" | "reviewed" | "actioned";
  updatedAt: string;
}

export function DiagnosisFeedbackCard({
  historyRecordId,
  doctorUserId,
  existing,
  onSaved,
}: {
  historyRecordId: string;
  doctorUserId: string;
  existing?: DiagnosisFeedback;
  onSaved?: (fb: DiagnosisFeedback) => void;
}) {
  const c = useColors();
  const { t } = useTranslation();
  const toast = useToast();

  const [assessment, setAssessment] = useState<Assessment | null>(
    existing?.assessment ?? null,
  );
  const [corrected, setCorrected] = useState(existing?.correctedDiagnosis ?? "");
  const [note, setNote] = useState(existing?.note ?? "");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(!!existing);

  const options: { key: Assessment; label: string; icon: keyof typeof Feather.glyphMap; color: string }[] = [
    { key: "correct", label: t("doctorFeedback.correct"), icon: "check-circle", color: c.success },
    { key: "partially", label: t("doctorFeedback.partially"), icon: "alert-circle", color: c.warning },
    { key: "incorrect", label: t("doctorFeedback.incorrect"), icon: "x-circle", color: c.destructive },
  ];

  async function submit() {
    if (!assessment) {
      toast.error(t("doctorFeedback.pickOne"));
      return;
    }
    setSaving(true);
    try {
      const res = await api.post<{ feedback: DiagnosisFeedback }>("/feedback", {
        historyRecordId,
        doctorUserId,
        assessment,
        correctedDiagnosis: assessment === "correct" ? null : corrected.trim() || null,
        note: note.trim() || null,
      });
      setSaved(true);
      toast.success(t("doctorFeedback.saved"));
      onSaved?.(res.feedback);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={[styles.box, { borderColor: c.border, backgroundColor: c.background }]}>
      <View style={styles.head}>
        <Feather name="message-square" size={14} color={c.secondary} />
        <Text style={[styles.title, { color: c.foreground }]}>
          {t("doctorFeedback.title")}
        </Text>
        {saved && (
          <View style={[styles.savedPill, { backgroundColor: c.success + "20" }]}>
            <Feather name="check" size={11} color={c.success} />
            <Text style={[styles.savedText, { color: c.success }]}>
              {t("doctorFeedback.submitted")}
            </Text>
          </View>
        )}
      </View>
      <Text style={[styles.prompt, { color: c.mutedForeground }]}>
        {t("doctorFeedback.prompt")}
      </Text>

      <View style={styles.options}>
        {options.map((o) => {
          const active = assessment === o.key;
          return (
            <TouchableOpacity
              key={o.key}
              onPress={() => setAssessment(o.key)}
              style={[
                styles.opt,
                { borderColor: active ? o.color : c.border, backgroundColor: active ? o.color + "18" : "transparent" },
              ]}
            >
              <Feather name={o.icon} size={14} color={active ? o.color : c.mutedForeground} />
              <Text style={[styles.optText, { color: active ? o.color : c.mutedForeground }]}>
                {o.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {assessment && assessment !== "correct" && (
        <TextInput
          value={corrected}
          onChangeText={setCorrected}
          placeholder={t("doctorFeedback.correctedPh")}
          placeholderTextColor={c.mutedForeground}
          style={[styles.input, { color: c.foreground, borderColor: c.border, backgroundColor: c.card }]}
        />
      )}

      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder={t("doctorFeedback.notePh")}
        placeholderTextColor={c.mutedForeground}
        multiline
        style={[styles.input, styles.noteInput, { color: c.foreground, borderColor: c.border, backgroundColor: c.card }]}
      />

      <TouchableOpacity
        onPress={submit}
        disabled={saving}
        style={[styles.submit, { backgroundColor: c.primary, opacity: saving ? 0.6 : 1 }]}
      >
        <Feather name="send" size={14} color="#fff" />
        <Text style={styles.submitText}>
          {saved ? t("doctorFeedback.update") : t("doctorFeedback.submit")}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: 12, borderWidth: 1, padding: 12, gap: 10, marginTop: 8 },
  head: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { fontSize: 13, fontFamily: "Inter_700Bold", flex: 1 },
  savedPill: { flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 },
  savedText: { fontSize: 10, fontFamily: "Inter_700Bold", textTransform: "uppercase" },
  prompt: { fontSize: 12, fontFamily: "Inter_400Regular", lineHeight: 17 },
  options: { flexDirection: "row", gap: 8 },
  opt: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5, paddingVertical: 9, borderRadius: 10, borderWidth: 1 },
  optText: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13, fontFamily: "Inter_400Regular" },
  noteInput: { minHeight: 64, textAlignVertical: "top" },
  submit: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 11, borderRadius: 10 },
  submitText: { color: "#fff", fontSize: 13, fontFamily: "Inter_700Bold" },
});
