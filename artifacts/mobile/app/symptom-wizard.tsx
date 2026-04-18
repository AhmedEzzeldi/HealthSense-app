import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useAuth } from "@/context/AuthContext";
import { useHistory } from "@/context/HistoryContext";
import { predictDiseases } from "@/services/predictionService";
import {
  extractDuration,
  extractSeverity,
  parseSymptoms,
} from "@/services/symptomParser";
import colors from "@/constants/colors";

interface ChatMessage {
  id: string;
  role: "bot" | "user";
  text: string;
  symptoms?: string[];
}

export default function SymptomWizardScreen() {
  const c = colors.light;
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { addRecord } = useHistory();
  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;
  const scrollRef = useRef<ScrollView>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "init-1",
      role: "bot",
      text:
        "Hello, I'm HealthSense AI. 👋\n\nTell me about the symptoms you're experiencing in your own words — for example: \"I've had a fever and headache for the last 3 days, and I feel very tired.\"",
    },
  ]);
  const [input, setInput] = useState("");
  const [collectedSymptoms, setCollectedSymptoms] = useState<string[]>([]);
  const [duration, setDuration] = useState<string | null>(null);
  const [severity, setSeverity] = useState<"mild" | "moderate" | "severe" | null>(
    null
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 50);
  }, [messages, isTyping]);

  function pushBotMessage(text: string, delayMs = 600) {
    setIsTyping(true);
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        { id: Date.now().toString() + Math.random(), role: "bot", text },
      ]);
      setIsTyping(false);
    }, delayMs);
  }

  function handleSend() {
    const text = input.trim();
    if (!text || isAnalyzing) return;

    setInput("");

    const userMsg: ChatMessage = {
      id: Date.now().toString() + "-u",
      role: "user",
      text,
    };
    setMessages((prev) => [...prev, userMsg]);

    const newSymptoms = parseSymptoms(text);
    const detectedDuration = extractDuration(text);
    const detectedSeverity = extractSeverity(text);

    const trulyNew = newSymptoms.filter((s) => !collectedSymptoms.includes(s));
    const updated = Array.from(new Set([...collectedSymptoms, ...newSymptoms]));
    setCollectedSymptoms(updated);

    if (detectedDuration && !duration) setDuration(detectedDuration);
    if (detectedSeverity && !severity) setSeverity(detectedSeverity);

    let reply = "";
    if (newSymptoms.length === 0) {
      if (updated.length === 0) {
        reply =
          "I didn't quite catch a symptom in that message. Try describing how you feel — for example: \"I have a sore throat and a cough\" or \"my stomach hurts and I feel nauseous.\"";
      } else {
        reply = `Got it. I haven't picked up any new symptoms from that. So far I have: ${updated.join(", ")}. Is there anything else, or should I run the analysis?`;
      }
    } else if (trulyNew.length > 0) {
      const intro =
        updated.length === newSymptoms.length
          ? "Thanks. I detected"
          : "Thanks. I added";
      const detectedList = trulyNew.join(", ");
      const totalLine =
        updated.length === newSymptoms.length
          ? ""
          : `\n\nAll symptoms so far (${updated.length}): ${updated.join(", ")}.`;
      const extras: string[] = [];
      if (detectedDuration && detectedDuration !== duration)
        extras.push(`Duration noted: ${detectedDuration}.`);
      if (detectedSeverity && detectedSeverity !== severity)
        extras.push(`Severity noted: ${detectedSeverity}.`);
      const extrasLine = extras.length ? `\n\n${extras.join(" ")}` : "";
      const next =
        updated.length >= 3
          ? "\n\nWhen you're ready, tap Analyze below to get your diagnosis. You can also keep adding symptoms."
          : "\n\nIs there anything else you're feeling?";
      reply = `${intro}: ${detectedList}.${totalLine}${extrasLine}${next}`;
    } else {
      reply = `I already had those noted. Current list (${updated.length}): ${updated.join(", ")}.\n\nAdd anything else, or tap Analyze to continue.`;
    }

    pushBotMessage(reply);
  }

  async function runAnalysis() {
    if (collectedSymptoms.length === 0 || isAnalyzing) return;
    setIsAnalyzing(true);
    pushBotMessage("Analyzing your symptoms now...", 200);

    await new Promise((r) => setTimeout(r, 2000));

    const results = predictDiseases({ symptoms: collectedSymptoms });
    const noteParts: string[] = [];
    if (duration) noteParts.push(`Duration: ${duration}`);
    if (severity) noteParts.push(`Severity: ${severity}`);
    const transcript = messages
      .filter((m) => m.role === "user")
      .map((m) => m.text)
      .join(" | ");
    if (transcript) noteParts.push(`Patient said: ${transcript}`);
    const notes = noteParts.join(" • ");

    if (user) {
      const record = await addRecord({
        userId: user.id,
        symptoms: collectedSymptoms,
        results,
        notes,
      });
      router.replace({ pathname: "/results", params: { recordId: record.id } });
    } else {
      router.replace({
        pathname: "/results",
        params: {
          inline: JSON.stringify({ symptoms: collectedSymptoms, results }),
        },
      });
    }
  }

  function handleReset() {
    setCollectedSymptoms([]);
    setDuration(null);
    setSeverity(null);
    setMessages([
      {
        id: "reset-" + Date.now(),
        role: "bot",
        text: "I've cleared everything. Let's start fresh — describe the symptoms you're experiencing.",
      },
    ]);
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
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Feather name="arrow-left" size={22} color={c.foreground} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <View style={styles.titleRow}>
            <View style={[styles.botAvatar, { backgroundColor: c.primary }]}>
              <Feather name="activity" size={14} color="#fff" />
            </View>
            <View>
              <Text style={[styles.headerTitle, { color: c.foreground }]}>
                HealthSense AI
              </Text>
              <View style={styles.statusRow}>
                <View style={[styles.statusDot, { backgroundColor: c.success }]} />
                <Text style={[styles.statusText, { color: c.mutedForeground }]}>
                  Online · Ready to help
                </Text>
              </View>
            </View>
          </View>
        </View>
        <TouchableOpacity onPress={handleReset} style={styles.backBtn}>
          <Feather name="refresh-cw" size={18} color={c.mutedForeground} />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}
      >
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={styles.chatContent}
          showsVerticalScrollIndicator={false}
        >
          {messages.map((m) => (
            <ChatBubble key={m.id} message={m} />
          ))}

          {isTyping && (
            <View style={styles.botRow}>
              <View style={[styles.botAvatarSmall, { backgroundColor: c.primary }]}>
                <Feather name="activity" size={12} color="#fff" />
              </View>
              <View style={[styles.bubble, styles.botBubble, { backgroundColor: c.card, borderColor: c.border }]}>
                <View style={styles.typingDots}>
                  <View style={[styles.dot, { backgroundColor: c.mutedForeground }]} />
                  <View style={[styles.dot, { backgroundColor: c.mutedForeground }]} />
                  <View style={[styles.dot, { backgroundColor: c.mutedForeground }]} />
                </View>
              </View>
            </View>
          )}
        </ScrollView>

        {collectedSymptoms.length > 0 && (
          <View
            style={[
              styles.symptomsBar,
              { backgroundColor: c.card, borderTopColor: c.border },
            ]}
          >
            <View style={styles.symptomsBarHeader}>
              <Text style={[styles.symptomsBarLabel, { color: c.mutedForeground }]}>
                Detected symptoms ({collectedSymptoms.length})
              </Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {collectedSymptoms.map((s) => (
                <View
                  key={s}
                  style={[
                    styles.symptomChip,
                    { backgroundColor: c.primary + "15", borderColor: c.primary + "40" },
                  ]}
                >
                  <Text style={[styles.symptomChipText, { color: c.primary }]}>
                    {s}
                  </Text>
                </View>
              ))}
            </ScrollView>
            <TouchableOpacity
              style={[
                styles.analyzeBtn,
                {
                  backgroundColor: isAnalyzing ? c.mutedForeground : c.primary,
                  opacity: isAnalyzing ? 0.7 : 1,
                },
              ]}
              onPress={runAnalysis}
              disabled={isAnalyzing}
            >
              <Feather name="cpu" size={15} color="#fff" />
              <Text style={styles.analyzeBtnText}>
                {isAnalyzing ? "Analyzing..." : "Analyze with AI"}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        <View
          style={[
            styles.inputBar,
            {
              backgroundColor: c.background,
              borderTopColor: c.border,
              paddingBottom: insets.bottom + 12,
            },
          ]}
        >
          <View
            style={[
              styles.inputWrap,
              { backgroundColor: c.card, borderColor: c.border },
            ]}
          >
            <TextInput
              style={[styles.textInput, { color: c.foreground }]}
              placeholder="Describe your symptoms..."
              placeholderTextColor={c.mutedForeground}
              value={input}
              onChangeText={setInput}
              onSubmitEditing={handleSend}
              multiline
              editable={!isAnalyzing}
              maxLength={500}
            />
            <TouchableOpacity
              style={[
                styles.sendBtn,
                {
                  backgroundColor:
                    input.trim().length > 0 && !isAnalyzing
                      ? c.primary
                      : c.border,
                },
              ]}
              onPress={handleSend}
              disabled={input.trim().length === 0 || isAnalyzing}
            >
              <Feather name="send" size={16} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

function ChatBubble({ message }: { message: ChatMessage }) {
  const c = colors.light;
  const isBot = message.role === "bot";
  return (
    <View style={isBot ? styles.botRow : styles.userRow}>
      {isBot && (
        <View style={[styles.botAvatarSmall, { backgroundColor: c.primary }]}>
          <Feather name="activity" size={12} color="#fff" />
        </View>
      )}
      <View
        style={[
          styles.bubble,
          isBot
            ? [styles.botBubble, { backgroundColor: c.card, borderColor: c.border }]
            : [styles.userBubble, { backgroundColor: c.primary }],
        ]}
      >
        <Text
          style={[
            styles.bubbleText,
            { color: isBot ? c.foreground : "#fff" },
          ]}
        >
          {message.text}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 8,
  },
  backBtn: { padding: 6 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  botAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontSize: 16, fontFamily: "Inter_700Bold" },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 1 },
  statusDot: { width: 6, height: 6, borderRadius: 3 },
  statusText: { fontSize: 11, fontFamily: "Inter_400Regular" },
  chatContent: { padding: 16, gap: 12 },
  botRow: { flexDirection: "row", alignItems: "flex-end", gap: 8, maxWidth: "90%" },
  userRow: { flexDirection: "row", justifyContent: "flex-end" },
  botAvatarSmall: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  bubble: {
    maxWidth: "85%",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
  },
  botBubble: {
    borderWidth: 1,
    borderBottomLeftRadius: 4,
  },
  userBubble: {
    borderBottomRightRadius: 4,
  },
  bubbleText: { fontSize: 14, fontFamily: "Inter_400Regular", lineHeight: 20 },
  typingDots: { flexDirection: "row", gap: 4, paddingVertical: 4 },
  dot: { width: 6, height: 6, borderRadius: 3, opacity: 0.5 },
  symptomsBar: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
    borderTopWidth: 1,
    gap: 8,
  },
  symptomsBarHeader: { flexDirection: "row", justifyContent: "space-between" },
  symptomsBarLabel: { fontSize: 11, fontFamily: "Inter_600SemiBold" },
  symptomChip: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginRight: 6,
  },
  symptomChipText: { fontSize: 12, fontFamily: "Inter_500Medium" },
  analyzeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 12,
    paddingVertical: 12,
    marginTop: 4,
  },
  analyzeBtnText: { color: "#fff", fontSize: 14, fontFamily: "Inter_600SemiBold" },
  inputBar: {
    paddingHorizontal: 12,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "flex-end",
    borderWidth: 1,
    borderRadius: 22,
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 6,
    gap: 8,
    minHeight: 48,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    paddingVertical: 6,
    maxHeight: 100,
    minHeight: 22,
    ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : {}),
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
});
