import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { AppButton } from "@/components/AppButton";
import { SymptomChip } from "@/components/SymptomChip";
import { useAuth } from "@/context/AuthContext";
import { useHistory } from "@/context/HistoryContext";
import { predictDiseases, COMMON_SYMPTOMS } from "@/services/predictionService";
import colors from "@/constants/colors";

type Step = "select" | "details" | "review" | "analyzing";

export default function SymptomWizardScreen() {
  const c = colors.light;
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { addRecord } = useHistory();
  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;

  const [step, setStep] = useState<Step>("select");
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [customSymptom, setCustomSymptom] = useState("");
  const [notes, setNotes] = useState("");

  const STEP_NUMBERS: Record<Step, number> = { select: 1, details: 2, review: 3, analyzing: 3 };
  const TOTAL_STEPS = 3;
  const stepNum = STEP_NUMBERS[step];
  const progress = stepNum / TOTAL_STEPS;

  const filteredSymptoms = search
    ? COMMON_SYMPTOMS.filter((s) => s.toLowerCase().includes(search.toLowerCase()))
    : COMMON_SYMPTOMS;

  function toggleSymptom(s: string) {
    if (selected.includes(s)) {
      setSelected(selected.filter((x) => x !== s));
    } else if (selected.length < 12) {
      setSelected([...selected, s]);
    }
  }

  function addCustom() {
    const trimmed = customSymptom.trim();
    if (!trimmed || selected.includes(trimmed) || selected.length >= 12) return;
    setSelected([...selected, trimmed]);
    setCustomSymptom("");
  }

  async function analyze() {
    if (selected.length === 0) return;
    setStep("analyzing");
    await new Promise((r) => setTimeout(r, 2000));
    const results = predictDiseases({ symptoms: selected });
    if (user) {
      const record = await addRecord({
        userId: user.id,
        symptoms: selected,
        results,
        notes,
      });
      router.replace({ pathname: "/results", params: { recordId: record.id } });
    } else {
      router.replace({
        pathname: "/results",
        params: { inline: JSON.stringify({ symptoms: selected, results }) },
      });
    }
  }

  return (
    <View style={[styles.flex, { backgroundColor: c.background }]}>
      <View
        style={[
          styles.topBar,
          {
            paddingTop: insets.top + topPaddingWeb + 12,
            backgroundColor: c.background,
            borderBottomColor: c.border,
          },
        ]}
      >
        <TouchableOpacity onPress={() => (step === "select" ? router.back() : setStep("select"))} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={c.foreground} />
        </TouchableOpacity>
        <View style={styles.stepInfo}>
          <Text style={[styles.stepLabel, { color: c.mutedForeground }]}>
            Step {stepNum} of {TOTAL_STEPS}
          </Text>
          <View style={[styles.progressBar, { backgroundColor: c.border }]}>
            <View style={[styles.progressFill, { width: `${progress * 100}%`, backgroundColor: c.primary }]} />
          </View>
        </View>
        <Text style={[styles.stepCount, { color: c.mutedForeground }]}>{stepNum}/{TOTAL_STEPS}</Text>
      </View>

      {step === "analyzing" ? (
        <AnalyzingView />
      ) : step === "select" ? (
        <SelectView
          selected={selected}
          search={search}
          onSearch={setSearch}
          filteredSymptoms={filteredSymptoms}
          onToggle={toggleSymptom}
          customSymptom={customSymptom}
          onCustomChange={setCustomSymptom}
          onAddCustom={addCustom}
          onNext={() => {
            if (selected.length > 0) setStep("review");
          }}
        />
      ) : step === "details" ? (
        <DetailsView notes={notes} onNotes={setNotes} onNext={() => setStep("review")} />
      ) : (
        <ReviewView
          selected={selected}
          notes={notes}
          onRemove={(s) => setSelected(selected.filter((x) => x !== s))}
          onBack={() => setStep("select")}
          onAnalyze={analyze}
        />
      )}
    </View>
  );
}

function SelectView({
  selected, search, onSearch, filteredSymptoms, onToggle, customSymptom, onCustomChange, onAddCustom, onNext
}: {
  selected: string[];
  search: string;
  onSearch: (s: string) => void;
  filteredSymptoms: string[];
  onToggle: (s: string) => void;
  customSymptom: string;
  onCustomChange: (s: string) => void;
  onAddCustom: () => void;
  onNext: () => void;
}) {
  const c = colors.light;
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.flex}>
      <View style={{ padding: 20 }}>
        <Text style={[styles.stepTitle, { color: c.foreground }]}>What symptoms are you experiencing?</Text>
        <Text style={[styles.stepSub, { color: c.mutedForeground }]}>
          Select up to 12 symptoms. The more you select, the better the prediction.
        </Text>

        <View style={[styles.searchBar, { backgroundColor: c.card, borderColor: c.border }]}>
          <Feather name="search" size={16} color={c.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: c.foreground }]}
            placeholder="Search symptoms..."
            placeholderTextColor={c.mutedForeground}
            value={search}
            onChangeText={onSearch}
          />
        </View>

        <View style={[styles.customRow, { backgroundColor: c.card, borderColor: c.border }]}>
          <TextInput
            style={[styles.customInput, { color: c.foreground }]}
            placeholder="Add custom symptom..."
            placeholderTextColor={c.mutedForeground}
            value={customSymptom}
            onChangeText={onCustomChange}
            onSubmitEditing={onAddCustom}
          />
          <TouchableOpacity
            onPress={onAddCustom}
            style={[styles.addCustomBtn, { backgroundColor: c.primary }]}
            disabled={!customSymptom.trim()}
          >
            <Feather name="plus" size={16} color="#fff" />
          </TouchableOpacity>
        </View>

        {selected.length > 0 && (
          <View style={styles.selectedRow}>
            <Text style={[styles.selectedLabel, { color: c.mutedForeground }]}>
              Selected ({selected.length}/12):
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {selected.map((s) => (
                <TouchableOpacity
                  key={s}
                  style={[styles.selectedChip, { backgroundColor: c.primary }]}
                  onPress={() => onToggle(s)}
                >
                  <Text style={styles.selectedChipText}>{s}</Text>
                  <Feather name="x" size={12} color="#fff" />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}
      </View>

      <ScrollView
        contentContainerStyle={styles.chipsContainer}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.chipsWrap}>
          {filteredSymptoms.map((s) => (
            <SymptomChip
              key={s}
              label={s}
              selected={selected.includes(s)}
              onPress={() => onToggle(s)}
            />
          ))}
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 16, borderTopColor: c.border }]}>
        <AppButton
          title={`Continue (${selected.length} selected)`}
          onPress={onNext}
          disabled={selected.length === 0}
          fullWidth
        />
      </View>
    </View>
  );
}

function DetailsView({ notes, onNotes, onNext }: { notes: string; onNotes: (s: string) => void; onNext: () => void }) {
  const c = colors.light;
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.flex}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} showsVerticalScrollIndicator={false}>
        <Text style={[styles.stepTitle, { color: c.foreground }]}>Additional Details</Text>
        <Text style={[styles.stepSub, { color: c.mutedForeground }]}>
          Optionally add any notes about your symptoms.
        </Text>
        <View>
          <Text style={[styles.inputLabel, { color: c.foreground }]}>Notes (Optional)</Text>
          <TextInput
            style={[styles.notesInput, { backgroundColor: c.card, borderColor: c.border, color: c.foreground }]}
            placeholder="Any additional notes, history, or context..."
            placeholderTextColor={c.mutedForeground}
            value={notes}
            onChangeText={onNotes}
            multiline
            numberOfLines={4}
          />
        </View>
      </ScrollView>
      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 16, borderTopColor: c.border }]}>
        <AppButton title="Continue to Review" onPress={onNext} fullWidth />
      </View>
    </View>
  );
}

function ReviewView({
  selected, notes, onRemove, onBack, onAnalyze
}: {
  selected: string[];
  notes: string;
  onRemove: (s: string) => void;
  onBack: () => void;
  onAnalyze: () => void;
}) {
  const c = colors.light;
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.flex}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} showsVerticalScrollIndicator={false}>
        <Text style={[styles.stepTitle, { color: c.foreground }]}>Review Your Symptoms</Text>
        <Text style={[styles.stepSub, { color: c.mutedForeground }]}>
          Review and confirm before analysis.
        </Text>

        <View style={[styles.reviewCard, { backgroundColor: c.card, borderColor: c.border }]}>
          <View style={styles.reviewHeader}>
            <Feather name="list" size={16} color={c.primary} />
            <Text style={[styles.reviewHeaderText, { color: c.foreground }]}>
              Reported Symptoms ({selected.length})
            </Text>
            <TouchableOpacity onPress={onBack}>
              <Text style={[{ color: c.primary, fontFamily: "Inter_500Medium", fontSize: 13 }]}>Edit</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.reviewChips}>
            {selected.map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.reviewChip, { backgroundColor: c.primary + "15", borderColor: c.primary }]}
                onPress={() => onRemove(s)}
              >
                <Text style={[styles.reviewChipText, { color: c.primary }]}>{s}</Text>
                <Feather name="x" size={12} color={c.primary} />
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {notes ? (
          <View style={[styles.reviewCard, { backgroundColor: c.card, borderColor: c.border }]}>
            <View style={styles.reviewHeader}>
              <Feather name="file-text" size={16} color={c.primary} />
              <Text style={[styles.reviewHeaderText, { color: c.foreground }]}>Notes</Text>
            </View>
            <Text style={[{ color: c.mutedForeground, fontSize: 14, fontFamily: "Inter_400Regular" }]}>{notes}</Text>
          </View>
        ) : null}

        <View style={[styles.disclaimerBox, { backgroundColor: c.muted }]}>
          <Feather name="info" size={14} color={c.mutedForeground} />
          <Text style={[styles.disclaimerText, { color: c.mutedForeground }]}>
            Results are AI-generated for educational purposes only. Always consult a healthcare professional for diagnosis.
          </Text>
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 16, borderTopColor: c.border }]}>
        <AppButton title="Analyze Symptoms" onPress={onAnalyze} fullWidth />
      </View>
    </View>
  );
}

function AnalyzingView() {
  const c = colors.light;
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.analyzingContainer, { paddingBottom: insets.bottom }]}>
      <View style={[styles.analyzeIcon, { backgroundColor: c.primary + "15" }]}>
        <Feather name="activity" size={40} color={c.primary} />
      </View>
      <Text style={[styles.analyzeTitle, { color: c.foreground }]}>Analyzing Your Symptoms</Text>
      <Text style={[styles.analyzeSub, { color: c.mutedForeground }]}>
        Our deep learning model is processing your input...
      </Text>
      <View style={[styles.analyzeBar, { backgroundColor: c.border }]}>
        <View style={[styles.analyzeBarFill, { backgroundColor: c.primary }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    gap: 12,
  },
  backBtn: { padding: 4 },
  stepInfo: { flex: 1 },
  stepLabel: { fontSize: 11, fontFamily: "Inter_400Regular", marginBottom: 4 },
  progressBar: { height: 4, borderRadius: 2, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 2 },
  stepCount: { fontSize: 12, fontFamily: "Inter_500Medium" },
  stepTitle: { fontSize: 22, fontFamily: "Inter_700Bold", marginBottom: 6 },
  stepSub: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    gap: 8,
    height: 46,
    marginTop: 16,
  },
  searchInput: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  customRow: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingLeft: 14,
    height: 46,
    marginTop: 10,
    gap: 8,
  },
  customInput: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  addCustomBtn: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
  },
  selectedRow: { marginTop: 12 },
  selectedLabel: { fontSize: 12, fontFamily: "Inter_500Medium", marginBottom: 8 },
  selectedChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
  },
  selectedChipText: { color: "#fff", fontSize: 12, fontFamily: "Inter_500Medium" },
  chipsContainer: { paddingHorizontal: 16, paddingBottom: 16 },
  chipsWrap: { flexDirection: "row", flexWrap: "wrap" },
  bottomBar: {
    padding: 20,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  inputLabel: { fontSize: 14, fontFamily: "Inter_500Medium", marginBottom: 8 },
  notesInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlignVertical: "top",
    minHeight: 100,
  },
  reviewCard: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 12 },
  reviewHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  reviewHeaderText: { fontSize: 15, fontFamily: "Inter_600SemiBold", flex: 1 },
  reviewChips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  reviewChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  reviewChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  disclaimerBox: { flexDirection: "row", gap: 8, padding: 12, borderRadius: 10 },
  disclaimerText: { fontSize: 12, fontFamily: "Inter_400Regular", flex: 1, lineHeight: 18 },
  analyzingContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
    gap: 16,
  },
  analyzeIcon: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  analyzeTitle: { fontSize: 22, fontFamily: "Inter_700Bold", textAlign: "center" },
  analyzeSub: { fontSize: 14, fontFamily: "Inter_400Regular", textAlign: "center", lineHeight: 20 },
  analyzeBar: { width: "80%", height: 6, borderRadius: 3, overflow: "hidden", marginTop: 8 },
  analyzeBarFill: { width: "60%", height: "100%", borderRadius: 3 },
});
