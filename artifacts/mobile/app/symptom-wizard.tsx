import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import {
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
import { useAuth } from "@/context/AuthContext";
import { useHistory } from "@/context/HistoryContext";
import { predictDiseases } from "@/services/predictionService";
import colors from "@/constants/colors";

type Step = "select" | "details" | "review" | "analyzing";

const SYMPTOM_CATEGORIES: { title: string; icon: keyof typeof Feather.glyphMap; symptoms: string[] }[] = [
  {
    title: "General",
    icon: "thermometer",
    symptoms: ["Fever", "Chills", "Fatigue", "Weakness", "Loss of Appetite", "Weight Loss", "Sweating", "Pale Skin"],
  },
  {
    title: "Head & Neurological",
    icon: "zap",
    symptoms: ["Headache", "Dizziness", "Blurred Vision", "Sensitivity to Light", "Sensitivity to Sound", "Numbness", "Tingling"],
  },
  {
    title: "Respiratory",
    icon: "wind",
    symptoms: ["Cough", "Shortness of Breath", "Sore Throat", "Runny Nose", "Sneezing", "Chest Pain", "Chest Tightness"],
  },
  {
    title: "Digestive",
    icon: "activity",
    symptoms: ["Nausea", "Vomiting", "Diarrhea", "Abdominal Pain", "Abdominal Cramps", "Bloating", "Loss of Appetite"],
  },
  {
    title: "Musculoskeletal",
    icon: "user",
    symptoms: ["Muscle Aches", "Joint Pain", "Back Pain", "Neck Pain", "Swelling", "Muscle Weakness"],
  },
  {
    title: "Skin & Eyes",
    icon: "eye",
    symptoms: ["Rash", "Itching", "Red Eyes", "Eye Pain", "Watery Eyes", "Blisters", "Yellowing of Skin"],
  },
  {
    title: "Urinary & Metabolic",
    icon: "droplet",
    symptoms: ["Frequent Urination", "Burning Urination", "Excessive Thirst", "Cloudy Urine", "Dark Urine"],
  },
  {
    title: "Mental & Sleep",
    icon: "moon",
    symptoms: ["Difficulty Sleeping", "Anxiety", "Persistent Sadness", "Irritability", "Difficulty Concentrating"],
  },
];

export default function SymptomWizardScreen() {
  const c = colors.light;
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { addRecord } = useHistory();
  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;

  const [step, setStep] = useState<Step>("select");
  const [selected, setSelected] = useState<string[]>([]);
  const [notes, setNotes] = useState("");
  const [duration, setDuration] = useState("");
  const [severity, setSeverity] = useState<"mild" | "moderate" | "severe" | null>(null);

  const STEP_MAP: Record<Step, number> = { select: 1, details: 2, review: 3, analyzing: 3 };
  const TOTAL_STEPS = 3;
  const stepNum = STEP_MAP[step];

  function toggleSymptom(s: string) {
    if (selected.includes(s)) {
      setSelected((prev) => prev.filter((x) => x !== s));
    } else if (selected.length < 15) {
      setSelected((prev) => [...prev, s]);
    }
  }

  async function runAnalysis() {
    if (selected.length === 0) return;
    setStep("analyzing");
    await new Promise((r) => setTimeout(r, 2200));
    const results = predictDiseases({ symptoms: selected });
    if (user) {
      const record = await addRecord({
        userId: user.id,
        symptoms: selected,
        results,
        notes: [duration && `Duration: ${duration}`, severity && `Severity: ${severity}`, notes]
          .filter(Boolean)
          .join(" | "),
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
        <TouchableOpacity
          onPress={() => {
            if (step === "select") router.back();
            else if (step === "details") setStep("select");
            else if (step === "review") setStep("details");
          }}
          style={styles.backBtn}
        >
          <Feather name="arrow-left" size={22} color={c.foreground} />
        </TouchableOpacity>

        <View style={styles.stepInfo}>
          <View style={styles.stepDots}>
            {[1, 2, 3].map((n) => (
              <View
                key={n}
                style={[
                  styles.stepDot,
                  {
                    backgroundColor: n <= stepNum ? c.primary : c.border,
                    width: n === stepNum ? 20 : 8,
                  },
                ]}
              />
            ))}
          </View>
          <Text style={[styles.stepLabel, { color: c.mutedForeground }]}>
            {step === "select" ? "Select Symptoms" : step === "details" ? "Additional Details" : "Review & Confirm"}
          </Text>
        </View>

        <Text style={[styles.stepCount, { color: c.mutedForeground }]}>
          {stepNum}/{TOTAL_STEPS}
        </Text>
      </View>

      {step === "analyzing" && <AnalyzingView />}
      {step === "select" && (
        <SelectStep
          selected={selected}
          onToggle={toggleSymptom}
          onNext={() => setStep("details")}
          insets={insets}
        />
      )}
      {step === "details" && (
        <DetailsStep
          duration={duration}
          onDuration={setDuration}
          severity={severity}
          onSeverity={setSeverity}
          notes={notes}
          onNotes={setNotes}
          onNext={() => setStep("review")}
          insets={insets}
        />
      )}
      {step === "review" && (
        <ReviewStep
          selected={selected}
          duration={duration}
          severity={severity}
          notes={notes}
          onRemove={(s) => setSelected((prev) => prev.filter((x) => x !== s))}
          onBack={() => setStep("select")}
          onAnalyze={runAnalysis}
          insets={insets}
        />
      )}
    </View>
  );
}

function SelectStep({
  selected,
  onToggle,
  onNext,
  insets,
}: {
  selected: string[];
  onToggle: (s: string) => void;
  onNext: () => void;
  insets: ReturnType<typeof useSafeAreaInsets>;
}) {
  const c = colors.light;
  const [search, setSearch] = useState("");
  const [expandedCat, setExpandedCat] = useState<string | null>("General");

  const filteredCategories = search
    ? SYMPTOM_CATEGORIES.map((cat) => ({
        ...cat,
        symptoms: cat.symptoms.filter((s) =>
          s.toLowerCase().includes(search.toLowerCase())
        ),
      })).filter((cat) => cat.symptoms.length > 0)
    : SYMPTOM_CATEGORIES;

  return (
    <View style={styles.flex}>
      <View style={{ paddingHorizontal: 20, paddingTop: 16, gap: 12 }}>
        <View>
          <Text style={[styles.stepTitle, { color: c.foreground }]}>
            Select Your Symptoms
          </Text>
          <Text style={[styles.stepSub, { color: c.mutedForeground }]}>
            Tap all symptoms you are currently experiencing. Select up to 15.
          </Text>
        </View>

        <View
          style={[
            styles.searchBar,
            { backgroundColor: c.card, borderColor: c.border },
          ]}
        >
          <Feather name="search" size={16} color={c.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: c.foreground }]}
            placeholder="Search symptoms..."
            placeholderTextColor={c.mutedForeground}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Feather name="x" size={16} color={c.mutedForeground} />
            </TouchableOpacity>
          )}
        </View>

        {selected.length > 0 && (
          <View
            style={[
              styles.selectedBanner,
              { backgroundColor: c.primary + "12", borderColor: c.primary + "30" },
            ]}
          >
            <Feather name="check-circle" size={15} color={c.primary} />
            <Text style={[styles.selectedBannerText, { color: c.primary }]}>
              {selected.length} symptom{selected.length !== 1 ? "s" : ""} selected
            </Text>
            <TouchableOpacity onPress={() => onToggle("")}>
              <Text style={[styles.clearAll, { color: c.destructive }]}
                onPress={() => {
                  selected.forEach(() => {});
                }}
              />
            </TouchableOpacity>
          </View>
        )}
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 16, paddingTop: 8 }}
        showsVerticalScrollIndicator={false}
      >
        {filteredCategories.map((cat) => {
          const isExpanded = search.length > 0 || expandedCat === cat.title;
          const selectedInCat = cat.symptoms.filter((s) => selected.includes(s)).length;
          return (
            <View key={cat.title} style={{ marginBottom: 8 }}>
              <TouchableOpacity
                style={[
                  styles.catHeader,
                  {
                    backgroundColor: c.card,
                    borderColor: selectedInCat > 0 ? c.primary : c.border,
                  },
                ]}
                onPress={() =>
                  setExpandedCat(isExpanded && search.length === 0 ? null : cat.title)
                }
              >
                <View style={[styles.catIcon, { backgroundColor: c.primary + "15" }]}>
                  <Feather name={cat.icon} size={15} color={c.primary} />
                </View>
                <Text style={[styles.catTitle, { color: c.foreground }]}>{cat.title}</Text>
                {selectedInCat > 0 && (
                  <View style={[styles.catBadge, { backgroundColor: c.primary }]}>
                    <Text style={styles.catBadgeText}>{selectedInCat}</Text>
                  </View>
                )}
                <Feather
                  name={isExpanded ? "chevron-up" : "chevron-down"}
                  size={18}
                  color={c.mutedForeground}
                />
              </TouchableOpacity>

              {isExpanded && (
                <View
                  style={[
                    styles.catBody,
                    { backgroundColor: c.card, borderColor: c.border },
                  ]}
                >
                  {cat.symptoms.map((symptom) => {
                    const isSelected = selected.includes(symptom);
                    return (
                      <TouchableOpacity
                        key={symptom}
                        style={[
                          styles.checkRow,
                          { borderBottomColor: c.border },
                        ]}
                        onPress={() => onToggle(symptom)}
                        activeOpacity={0.7}
                      >
                        <View
                          style={[
                            styles.checkbox,
                            {
                              backgroundColor: isSelected ? c.primary : "transparent",
                              borderColor: isSelected ? c.primary : c.border,
                            },
                          ]}
                        >
                          {isSelected && (
                            <Feather name="check" size={12} color="#fff" />
                          )}
                        </View>
                        <Text
                          style={[
                            styles.checkLabel,
                            {
                              color: isSelected ? c.primary : c.foreground,
                              fontFamily: isSelected
                                ? "Inter_600SemiBold"
                                : "Inter_400Regular",
                            },
                          ]}
                        >
                          {symptom}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
            </View>
          );
        })}
      </ScrollView>

      <View
        style={[
          styles.bottomBar,
          {
            paddingBottom: insets.bottom + 16,
            borderTopColor: colors.light.border,
          },
        ]}
      >
        <AppButton
          title={
            selected.length === 0
              ? "Select at least one symptom"
              : `Continue  (${selected.length} selected)`
          }
          onPress={onNext}
          disabled={selected.length === 0}
          fullWidth
        />
      </View>
    </View>
  );
}

function DetailsStep({
  duration,
  onDuration,
  severity,
  onSeverity,
  notes,
  onNotes,
  onNext,
  insets,
}: {
  duration: string;
  onDuration: (s: string) => void;
  severity: "mild" | "moderate" | "severe" | null;
  onSeverity: (s: "mild" | "moderate" | "severe") => void;
  notes: string;
  onNotes: (s: string) => void;
  onNext: () => void;
  insets: ReturnType<typeof useSafeAreaInsets>;
}) {
  const c = colors.light;

  const SEVERITY_OPTIONS: { key: "mild" | "moderate" | "severe"; label: string; color: string; desc: string }[] = [
    { key: "mild", label: "Mild", color: c.success, desc: "Manageable, not affecting daily life" },
    { key: "moderate", label: "Moderate", color: c.warning, desc: "Affecting some daily activities" },
    { key: "severe", label: "Severe", color: c.destructive, desc: "Significantly limiting activities" },
  ];

  const DURATION_OPTIONS = ["Today", "2–3 days", "4–7 days", "1–2 weeks", "Over 2 weeks"];

  return (
    <View style={styles.flex}>
      <ScrollView
        contentContainerStyle={{ padding: 20, gap: 24 }}
        showsVerticalScrollIndicator={false}
      >
        <View>
          <Text style={[styles.stepTitle, { color: c.foreground }]}>
            Additional Details
          </Text>
          <Text style={[styles.stepSub, { color: c.mutedForeground }]}>
            Help us give a more accurate result by providing these details.
          </Text>
        </View>

        <View style={{ gap: 10 }}>
          <Text style={[styles.fieldLabel, { color: c.foreground }]}>
            How long have you had these symptoms?
          </Text>
          <View style={styles.durationGrid}>
            {DURATION_OPTIONS.map((d) => (
              <TouchableOpacity
                key={d}
                style={[
                  styles.durationChip,
                  {
                    backgroundColor: duration === d ? c.primary : c.card,
                    borderColor: duration === d ? c.primary : c.border,
                  },
                ]}
                onPress={() => onDuration(d)}
              >
                <Text
                  style={[
                    styles.durationChipText,
                    { color: duration === d ? "#fff" : c.foreground },
                  ]}
                >
                  {d}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <Text style={[styles.fieldLabel, { color: c.foreground }]}>
            How severe are your symptoms?
          </Text>
          {SEVERITY_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.key}
              style={[
                styles.severityRow,
                {
                  backgroundColor: severity === opt.key ? opt.color + "10" : c.card,
                  borderColor: severity === opt.key ? opt.color : c.border,
                },
              ]}
              onPress={() => onSeverity(opt.key)}
            >
              <View
                style={[
                  styles.severityRadio,
                  {
                    borderColor: severity === opt.key ? opt.color : c.border,
                    backgroundColor:
                      severity === opt.key ? opt.color : "transparent",
                  },
                ]}
              >
                {severity === opt.key && (
                  <View style={styles.severityRadioInner} />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    styles.severityLabel,
                    { color: severity === opt.key ? opt.color : c.foreground },
                  ]}
                >
                  {opt.label}
                </Text>
                <Text style={[styles.severityDesc, { color: c.mutedForeground }]}>
                  {opt.desc}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <View style={{ gap: 8 }}>
          <Text style={[styles.fieldLabel, { color: c.foreground }]}>
            Additional notes{" "}
            <Text style={{ fontFamily: "Inter_400Regular", color: c.mutedForeground }}>
              (optional)
            </Text>
          </Text>
          <TextInput
            style={[
              styles.notesInput,
              {
                backgroundColor: c.card,
                borderColor: c.border,
                color: c.foreground,
              },
            ]}
            placeholder="Any other context, medical history, or observations..."
            placeholderTextColor={c.mutedForeground}
            value={notes}
            onChangeText={onNotes}
            multiline
            numberOfLines={4}
            textAlignVertical="top"
          />
        </View>
      </ScrollView>

      <View
        style={[
          styles.bottomBar,
          { paddingBottom: insets.bottom + 16, borderTopColor: colors.light.border },
        ]}
      >
        <AppButton title="Continue to Review" onPress={onNext} fullWidth />
      </View>
    </View>
  );
}

function ReviewStep({
  selected,
  duration,
  severity,
  notes,
  onRemove,
  onBack,
  onAnalyze,
  insets,
}: {
  selected: string[];
  duration: string;
  severity: "mild" | "moderate" | "severe" | null;
  notes: string;
  onRemove: (s: string) => void;
  onBack: () => void;
  onAnalyze: () => void;
  insets: ReturnType<typeof useSafeAreaInsets>;
}) {
  const c = colors.light;

  return (
    <View style={styles.flex}>
      <ScrollView
        contentContainerStyle={{ padding: 20, gap: 16 }}
        showsVerticalScrollIndicator={false}
      >
        <View>
          <Text style={[styles.stepTitle, { color: c.foreground }]}>
            Review & Confirm
          </Text>
          <Text style={[styles.stepSub, { color: c.mutedForeground }]}>
            Confirm your information before running the AI analysis.
          </Text>
        </View>

        <View
          style={[
            styles.reviewCard,
            { backgroundColor: c.card, borderColor: c.border },
          ]}
        >
          <View style={styles.reviewCardHeader}>
            <Feather name="list" size={16} color={c.primary} />
            <Text style={[styles.reviewCardTitle, { color: c.foreground }]}>
              Reported Symptoms ({selected.length})
            </Text>
            <TouchableOpacity onPress={onBack}>
              <Text style={[styles.editLink, { color: c.primary }]}>Edit</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.reviewChips}>
            {selected.map((s) => (
              <TouchableOpacity
                key={s}
                style={[
                  styles.reviewChip,
                  {
                    backgroundColor: c.primary + "12",
                    borderColor: c.primary + "40",
                  },
                ]}
                onPress={() => onRemove(s)}
              >
                <Text style={[styles.reviewChipText, { color: c.primary }]}>
                  {s}
                </Text>
                <Feather name="x" size={11} color={c.primary} />
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {(duration || severity) && (
          <View
            style={[
              styles.reviewCard,
              { backgroundColor: c.card, borderColor: c.border },
            ]}
          >
            <View style={styles.reviewCardHeader}>
              <Feather name="info" size={16} color={c.secondary} />
              <Text style={[styles.reviewCardTitle, { color: c.foreground }]}>
                Details
              </Text>
            </View>
            {duration ? (
              <View style={styles.detailRow}>
                <Text style={[styles.detailKey, { color: c.mutedForeground }]}>
                  Duration:
                </Text>
                <Text style={[styles.detailVal, { color: c.foreground }]}>
                  {duration}
                </Text>
              </View>
            ) : null}
            {severity ? (
              <View style={styles.detailRow}>
                <Text style={[styles.detailKey, { color: c.mutedForeground }]}>
                  Severity:
                </Text>
                <Text
                  style={[
                    styles.detailVal,
                    {
                      color:
                        severity === "mild"
                          ? c.success
                          : severity === "moderate"
                          ? c.warning
                          : c.destructive,
                      fontFamily: "Inter_600SemiBold",
                    },
                  ]}
                >
                  {severity.charAt(0).toUpperCase() + severity.slice(1)}
                </Text>
              </View>
            ) : null}
          </View>
        )}

        {notes ? (
          <View
            style={[
              styles.reviewCard,
              { backgroundColor: c.card, borderColor: c.border },
            ]}
          >
            <View style={styles.reviewCardHeader}>
              <Feather name="file-text" size={16} color={c.secondary} />
              <Text style={[styles.reviewCardTitle, { color: c.foreground }]}>
                Notes
              </Text>
            </View>
            <Text style={[styles.notesText, { color: c.mutedForeground }]}>
              {notes}
            </Text>
          </View>
        ) : null}

        <View style={[styles.disclaimerBox, { backgroundColor: c.muted }]}>
          <Feather name="alert-circle" size={14} color={c.warning} />
          <Text style={[styles.disclaimerText, { color: c.mutedForeground }]}>
            Results are AI-generated for informational purposes only. Always consult a
            qualified healthcare professional for medical advice.
          </Text>
        </View>
      </ScrollView>

      <View
        style={[
          styles.bottomBar,
          { paddingBottom: insets.bottom + 16, borderTopColor: colors.light.border },
        ]}
      >
        <AppButton title="Run AI Analysis" onPress={onAnalyze} fullWidth />
      </View>
    </View>
  );
}

function AnalyzingView() {
  const c = colors.light;
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.analyzeContainer,
        { paddingBottom: insets.bottom },
      ]}
    >
      <View style={[styles.analyzeIconWrap, { backgroundColor: c.primary + "15" }]}>
        <Feather name="cpu" size={44} color={c.primary} />
      </View>
      <Text style={[styles.analyzeTitle, { color: c.foreground }]}>
        Analyzing Symptoms
      </Text>
      <Text style={[styles.analyzeSub, { color: c.mutedForeground }]}>
        Our deep learning model is processing your input against thousands of disease patterns...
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
    paddingBottom: 14,
    borderBottomWidth: 1,
    gap: 14,
  },
  backBtn: { padding: 4 },
  stepInfo: { flex: 1, gap: 6 },
  stepDots: { flexDirection: "row", alignItems: "center", gap: 4 },
  stepDot: { height: 8, borderRadius: 4 },
  stepLabel: { fontSize: 12, fontFamily: "Inter_500Medium" },
  stepCount: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  stepTitle: { fontSize: 22, fontFamily: "Inter_700Bold", marginBottom: 4 },
  stepSub: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    height: 46,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, fontFamily: "Inter_400Regular" },
  selectedBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  selectedBannerText: { fontSize: 13, fontFamily: "Inter_600SemiBold", flex: 1 },
  clearAll: { fontSize: 12, fontFamily: "Inter_500Medium" },
  catHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  catIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  catTitle: { flex: 1, fontSize: 14, fontFamily: "Inter_600SemiBold" },
  catBadge: {
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  catBadgeText: { color: "#fff", fontSize: 11, fontFamily: "Inter_700Bold" },
  catBody: {
    borderWidth: 1,
    borderTopWidth: 0,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    overflow: "hidden",
    marginTop: -4,
  },
  checkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 13,
    borderBottomWidth: 1,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  checkLabel: { fontSize: 14 },
  bottomBar: {
    padding: 20,
    paddingTop: 12,
    borderTopWidth: 1,
  },
  fieldLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold" },
  durationGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  durationChip: {
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  durationChipText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  severityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderWidth: 1.5,
    borderRadius: 12,
    padding: 14,
  },
  severityRadio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  severityRadioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: "#fff",
  },
  severityLabel: { fontSize: 15, fontFamily: "Inter_600SemiBold", marginBottom: 2 },
  severityDesc: { fontSize: 12, fontFamily: "Inter_400Regular" },
  notesInput: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    minHeight: 100,
  },
  reviewCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  reviewCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  reviewCardTitle: {
    fontSize: 14,
    fontFamily: "Inter_600SemiBold",
    flex: 1,
  },
  editLink: { fontSize: 13, fontFamily: "Inter_600SemiBold" },
  reviewChips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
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
  detailRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  detailKey: { fontSize: 13, fontFamily: "Inter_400Regular" },
  detailVal: { fontSize: 14, fontFamily: "Inter_500Medium" },
  notesText: { fontSize: 13, fontFamily: "Inter_400Regular", lineHeight: 18 },
  disclaimerBox: {
    flexDirection: "row",
    gap: 8,
    padding: 12,
    borderRadius: 10,
  },
  disclaimerText: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    flex: 1,
    lineHeight: 18,
  },
  analyzeContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 40,
    gap: 20,
  },
  analyzeIconWrap: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  analyzeTitle: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    textAlign: "center",
  },
  analyzeSub: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    lineHeight: 22,
  },
  analyzeBar: { width: "80%", height: 6, borderRadius: 3, overflow: "hidden" },
  analyzeBarFill: { width: "65%", height: "100%", borderRadius: 3 },
});
