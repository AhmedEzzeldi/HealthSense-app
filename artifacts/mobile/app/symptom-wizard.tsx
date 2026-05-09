import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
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
import { useChat, type ChatMessage } from "@/context/ChatContext";
import { useSettings } from "@/context/SettingsContext";
import { useColors } from "@/hooks/useColors";
import { useToast } from "@/components/Toast";
import { predictDiseases } from "@/services/predictionService";
import * as DocumentPicker from "expo-document-picker";
import {
  AudioModule,
  RecordingPresets,
  useAudioRecorder,
} from "expo-audio";
import {
  extractDuration,
  extractSeverity,
  parseSymptoms,
} from "@/services/symptomParser";
import { notifyAnalysisComplete } from "@/services/notificationService";

export default function SymptomWizardScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { addRecord } = useHistory();
  const { settings } = useSettings();
  const { createSession, loadMessages, sendMessage, sessions } = useChat();
  const toast = useToast();
  const params = useLocalSearchParams<{ sessionId?: string }>();

  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;
  const scrollRef = useRef<ScrollView>(null);

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [recording, setRecording] = useState(false);
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  // Stop recording on unmount so the mic doesn't stay hot.
  useEffect(() => {
    return () => {
      audioRecorder.stop().catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleAttachFile() {
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ["image/*", "application/pdf"],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (res.canceled || !res.assets?.[0]) return;
      const file = res.assets[0];
      setInput((prev) =>
        (prev ? prev + "\n" : "") + `📎 Attached: ${file.name} (${Math.round((file.size ?? 0) / 1024)}KB)`,
      );
      toast.success("File attached — describe what it shows then send");
    } catch (e) {
      toast.error("Could not attach file");
    }
  }

  async function handleVoiceToggle() {
    try {
      if (!recording) {
        if (Platform.OS !== "web") {
          const perm = await AudioModule.requestRecordingPermissionsAsync();
          if (!perm.granted) {
            toast.error("Microphone permission denied");
            return;
          }
        }
        await audioRecorder.prepareToRecordAsync();
        audioRecorder.record();
        setRecording(true);
        toast.info("Recording… tap mic again to stop");
      } else {
        await audioRecorder.stop();
        setRecording(false);
        const dur = Math.max(1, Math.round((audioRecorder.currentTime ?? 0)));
        setInput((prev) =>
          (prev ? prev + "\n" : "") + `🎤 Voice note (${dur}s) — please type a brief description.`,
        );
        toast.success("Voice note saved — add a description and send");
      }
    } catch (e) {
      setRecording(false);
      toast.error("Voice recording unavailable");
    }
  }

  // Local symptom tracker (used when running structured analysis)
  const collectedSymptoms = useMemo(() => {
    const set = new Set<string>();
    for (const m of messages) {
      if (m.role !== "user") continue;
      for (const s of parseSymptoms(m.content)) set.add(s);
    }
    return Array.from(set);
  }, [messages]);

  const duration = useMemo(() => {
    for (const m of messages) {
      if (m.role !== "user") continue;
      const d = extractDuration(m.content);
      if (d) return d;
    }
    return null;
  }, [messages]);

  const severity = useMemo(() => {
    for (const m of messages) {
      if (m.role !== "user") continue;
      const s = extractSeverity(m.content);
      if (s) return s;
    }
    return null;
  }, [messages]);

  // Initialize the session: use one passed via params, or create a fresh session
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!user) return;
      try {
        let sid = (params.sessionId as string | undefined) ?? null;
        if (!sid) {
          const s = await createSession();
          sid = s.id;
        }
        if (cancelled) return;
        setSessionId(sid);
        const msgs = await loadMessages(sid);
        if (cancelled) return;
        if (msgs.length === 0) {
          setMessages([
            {
              id: "init-greeting",
              role: "assistant",
              content:
                "Hi, I'm HealthSense. 👋 Tell me what's bothering you in your own words — no medical jargon needed. For example: \"I've had a fever and headache for two days and I feel really tired.\"",
              meta: null,
              createdAt: new Date().toISOString(),
            },
          ]);
        } else {
          setMessages(msgs);
        }
      } catch (e) {
        toast.error((e as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, params.sessionId]);

  useEffect(() => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);
  }, [messages, sending]);

  async function handleSend() {
    const text = input.trim();
    if (!text || sending || analyzing || !sessionId) return;
    setInput("");
    setSending(true);

    // Optimistic user message
    const optimistic: ChatMessage = {
      id: `optim-${Date.now()}`,
      role: "user",
      content: text,
      meta: null,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);

    try {
      const res = await sendMessage(sessionId, text);
      setMessages((prev) =>
        prev
          .filter((m) => m.id !== optimistic.id)
          .concat([res.userMessage, res.assistantMessage]),
      );
      if (res.safety === "suicide") {
        toast.warning("Crisis support resources have been shared with you.");
      }
    } catch (e) {
      // Roll back the optimistic message and surface the error
      setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
      toast.error((e as Error).message);
    } finally {
      setSending(false);
    }
  }

  async function runAnalysis() {
    if (collectedSymptoms.length === 0 || analyzing) {
      toast.info("Tell me at least one symptom first");
      return;
    }
    setAnalyzing(true);
    await new Promise((r) => setTimeout(r, 800));
    const results = predictDiseases({ symptoms: collectedSymptoms });
    const noteParts: string[] = [];
    if (duration) noteParts.push(`Duration: ${duration}`);
    if (severity) noteParts.push(`Severity: ${severity}`);
    const transcript = messages
      .filter((m) => m.role === "user")
      .map((m) => m.content)
      .join(" | ");
    if (transcript) noteParts.push(`Patient said: ${transcript}`);
    const notes = noteParts.join(" • ");

    const isPsych = isPsychDisease(results[0]?.disease ?? "");

    if (user) {
      const record = await addRecord({
        userId: user.id,
        symptoms: collectedSymptoms,
        results,
        notes,
      });
      if (settings.pushEnabled && results[0]) {
        notifyAnalysisComplete({
          disease: results[0].disease,
          confidence: results[0].confidence,
          urgency: results[0].urgencyLevel,
        });
      }
      router.replace({
        pathname: "/results",
        params: { recordId: record.id, ...(isPsych ? { psych: "1" } : {}) },
      });
    } else {
      router.replace({
        pathname: "/results",
        params: {
          inline: JSON.stringify({ symptoms: collectedSymptoms, results }),
          ...(isPsych ? { psych: "1" } : {}),
        },
      });
    }
  }

  if (loading) {
    return (
      <View style={[styles.flex, styles.center, { backgroundColor: c.background }]}>
        <ActivityIndicator color={c.primary} />
      </View>
    );
  }

  const currentSessionTitle =
    sessions.find((s) => s.id === sessionId)?.title || "New chat";

  return (
    <KeyboardAvoidingView
      style={[styles.flex, { backgroundColor: c.background }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={0}
    >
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
        <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn} hitSlop={8}>
          <Feather name="arrow-left" size={22} color={c.foreground} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <View style={styles.titleRow}>
            <View style={[styles.botAvatar, { backgroundColor: c.primary }]}>
              <Feather name="cpu" size={14} color={c.primaryForeground} />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={[styles.headerTitle, { color: c.foreground }]}
                numberOfLines={1}
              >
                HealthSense AI
              </Text>
              <Text
                style={[styles.headerSub, { color: c.mutedForeground }]}
                numberOfLines={1}
              >
                {currentSessionTitle}
              </Text>
            </View>
          </View>
        </View>
        <TouchableOpacity
          onPress={() => router.push("/(tabs)/chats")}
          style={styles.iconBtn}
          hitSlop={8}
        >
          <Feather name="message-square" size={20} color={c.foreground} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={async () => {
            const s = await createSession();
            router.replace({
              pathname: "/symptom-wizard",
              params: { sessionId: s.id },
            });
          }}
          style={styles.iconBtn}
          hitSlop={8}
        >
          <Feather name="plus-square" size={20} color={c.foreground} />
        </TouchableOpacity>
      </View>

      {collectedSymptoms.length > 0 && (
        <View
          style={[
            styles.symptomsBar,
            { backgroundColor: c.muted, borderBottomColor: c.border },
          ]}
        >
          <Feather name="check-circle" size={13} color={c.success} />
          <Text
            style={[styles.symptomsBarText, { color: c.foreground }]}
            numberOfLines={2}
          >
            <Text style={{ fontFamily: "Inter_700Bold" }}>
              {collectedSymptoms.length} symptom
              {collectedSymptoms.length !== 1 ? "s" : ""}:
            </Text>{" "}
            {collectedSymptoms.join(", ")}
          </Text>
        </View>
      )}

      <ScrollView
        ref={scrollRef}
        style={styles.flex}
        contentContainerStyle={[styles.chatBody, { paddingBottom: 16 }]}
        showsVerticalScrollIndicator={false}
      >
        {messages.map((m) => (
          <MessageBubble key={m.id} message={m} />
        ))}
        {sending && <TypingIndicator />}
      </ScrollView>

      {collectedSymptoms.length >= 2 && !analyzing && (
        <TouchableOpacity
          style={[
            styles.analyzeBtn,
            { backgroundColor: c.success, marginHorizontal: 12 },
          ]}
          onPress={runAnalysis}
        >
          <Feather name="cpu" size={16} color={c.successForeground} />
          <Text style={[styles.analyzeText, { color: c.successForeground }]}>
            Analyze My Symptoms ({collectedSymptoms.length})
          </Text>
        </TouchableOpacity>
      )}
      {analyzing && (
        <View style={[styles.analyzingRow, { backgroundColor: c.card }]}>
          <ActivityIndicator color={c.primary} />
          <Text style={[styles.analyzingText, { color: c.foreground }]}>
            Running analysis…
          </Text>
        </View>
      )}

      <View
        style={[
          styles.inputBar,
          {
            backgroundColor: c.card,
            borderTopColor: c.border,
            paddingBottom: Math.max(insets.bottom, 8),
          },
        ]}
      >
        <TouchableOpacity
          onPress={handleAttachFile}
          style={[styles.iconBtn, { padding: 8 }]}
          disabled={analyzing || recording}
          accessibilityLabel="Attach file"
          hitSlop={6}
        >
          <Feather name="paperclip" size={20} color={c.mutedForeground} />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={handleVoiceToggle}
          style={[styles.iconBtn, { padding: 8 }]}
          disabled={analyzing}
          accessibilityLabel={recording ? "Stop recording" : "Record voice"}
          hitSlop={6}
        >
          <Feather
            name={recording ? "stop-circle" : "mic"}
            size={20}
            color={recording ? c.destructive : c.mutedForeground}
          />
        </TouchableOpacity>
        <TextInput
          style={[
            styles.input,
            {
              color: c.foreground,
              backgroundColor: c.background,
              borderColor: c.border,
            },
          ]}
          value={input}
          onChangeText={setInput}
          placeholder="Describe how you're feeling…"
          placeholderTextColor={c.mutedForeground}
          multiline
          maxLength={500}
          editable={!analyzing}
          onSubmitEditing={handleSend}
          blurOnSubmit
        />
        <TouchableOpacity
          style={[
            styles.sendBtn,
            {
              backgroundColor: input.trim() && !sending ? c.primary : c.muted,
            },
          ]}
          onPress={handleSend}
          disabled={!input.trim() || sending || analyzing}
        >
          <Feather
            name="send"
            size={16}
            color={input.trim() && !sending ? c.primaryForeground : c.mutedForeground}
          />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const c = useColors();
  const isUser = message.role === "user";
  const safety = message.meta?.safety;
  const accent =
    safety === "suicide"
      ? c.destructive
      : safety === "nsfw"
        ? c.warning
        : null;

  return (
    <View
      style={[
        styles.bubbleRow,
        isUser ? styles.userRow : styles.botRow,
      ]}
    >
      {!isUser && (
        <View style={[styles.bubbleAvatar, { backgroundColor: c.primary }]}>
          <Feather name="cpu" size={11} color={c.primaryForeground} />
        </View>
      )}
      <View
        style={[
          styles.bubble,
          isUser
            ? { backgroundColor: c.primary, borderBottomRightRadius: 4 }
            : {
                backgroundColor: c.card,
                borderBottomLeftRadius: 4,
                borderWidth: 1,
                borderColor: accent ?? c.border,
              },
          accent ? { borderWidth: 2 } : null,
        ]}
      >
        {accent && (
          <View style={styles.safetyTagRow}>
            <Feather
              name={safety === "suicide" ? "heart" : "shield"}
              size={11}
              color={accent}
            />
            <Text style={[styles.safetyTagText, { color: accent }]}>
              {safety === "suicide" ? "Crisis support" : "Safety reminder"}
            </Text>
          </View>
        )}
        <Text
          style={[
            styles.bubbleText,
            {
              color: isUser ? c.primaryForeground : c.foreground,
            },
          ]}
        >
          {message.content}
        </Text>
      </View>
    </View>
  );
}

const PSYCH_DISEASES = [
  "depression",
  "anxiety",
  "bipolar",
  "schizophrenia",
  "ptsd",
  "ocd",
  "panic",
  "psychosis",
  "mood disorder",
  "eating disorder",
  "addiction",
  "substance use",
  "burnout",
];

function isPsychDisease(name: string): boolean {
  const n = name.toLowerCase();
  return PSYCH_DISEASES.some((k) => n.includes(k));
}

function TypingIndicator() {
  const c = useColors();
  return (
    <View style={[styles.bubbleRow, styles.botRow]}>
      <View style={[styles.bubbleAvatar, { backgroundColor: c.primary }]}>
        <Feather name="cpu" size={11} color={c.primaryForeground} />
      </View>
      <View
        style={[
          styles.bubble,
          { backgroundColor: c.card, borderWidth: 1, borderColor: c.border },
        ]}
      >
        <View style={styles.typingDots}>
          <View style={[styles.dot, { backgroundColor: c.mutedForeground }]} />
          <View style={[styles.dot, { backgroundColor: c.mutedForeground }]} />
          <View style={[styles.dot, { backgroundColor: c.mutedForeground }]} />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  center: { alignItems: "center", justifyContent: "center" },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 4,
  },
  iconBtn: { padding: 6, alignItems: "center", justifyContent: "center" },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  botAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: { fontSize: 14, fontFamily: "Inter_700Bold" },
  headerSub: { fontSize: 11, fontFamily: "Inter_500Medium" },
  symptomsBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  symptomsBarText: {
    flex: 1,
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    lineHeight: 16,
  },
  chatBody: { padding: 12, gap: 10 },
  bubbleRow: { flexDirection: "row", alignItems: "flex-end", gap: 6 },
  userRow: { justifyContent: "flex-end" },
  botRow: { justifyContent: "flex-start" },
  bubbleAvatar: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  bubble: {
    maxWidth: "82%",
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 14,
    gap: 4,
  },
  bubbleText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
    lineHeight: 19,
  },
  safetyTagRow: { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: 2 },
  safetyTagText: { fontSize: 10, fontFamily: "Inter_700Bold", textTransform: "uppercase", letterSpacing: 0.6 },
  typingDots: { flexDirection: "row", gap: 4, paddingVertical: 2 },
  dot: { width: 6, height: 6, borderRadius: 3, opacity: 0.6 },
  analyzeBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 8,
  },
  analyzeText: { fontSize: 14, fontFamily: "Inter_700Bold" },
  analyzingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    marginHorizontal: 12,
    marginBottom: 8,
    borderRadius: 12,
  },
  analyzingText: { fontSize: 13, fontFamily: "Inter_500Medium" },
  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    paddingHorizontal: 10,
    paddingTop: 8,
    borderTopWidth: 1,
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 110,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 9,
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  sendBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
});
