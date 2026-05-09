import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/services/api";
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
  const [attaching, setAttaching] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  // Web recorder refs (MediaRecorder + stream) — kept out of state to avoid re-renders.
  const webRecorderRef = useRef<{
    rec: MediaRecorder;
    stream: MediaStream;
    chunks: Blob[];
    startedAt: number;
  } | null>(null);
  const recordTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function stopRecordTimer() {
    if (recordTimerRef.current) {
      clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
  }

  // Stop recording on unmount so the mic doesn't stay hot.
  useEffect(() => {
    return () => {
      stopRecordTimer();
      if (webRecorderRef.current) {
        try {
          webRecorderRef.current.rec.stop();
          webRecorderRef.current.stream.getTracks().forEach((t) => t.stop());
        } catch {}
        webRecorderRef.current = null;
      }
      audioRecorder.stop().catch(() => {});
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Convert a file URI (or blob URL on web) to a base64 data URL.
  async function uriToDataUrl(uri: string, fallbackMime: string): Promise<string> {
    const resp = await fetch(uri);
    const blob = await resp.blob();
    const mime = blob.type || fallbackMime;
    return await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => {
        const result = r.result as string;
        // Some platforms produce "data:application/octet-stream;base64,..." for
        // PDFs. Patch the mime if so.
        if (result.startsWith("data:application/octet-stream") && mime !== "application/octet-stream") {
          resolve(result.replace("data:application/octet-stream", `data:${mime}`));
        } else {
          resolve(result);
        }
      };
      r.onerror = () => reject(new Error("Could not read file"));
      r.readAsDataURL(blob);
    });
  }

  async function handleAttachFile() {
    if (attaching || recording) return;
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ["image/*", "application/pdf", "text/*"],
        copyToCacheDirectory: true,
        multiple: false,
      });
      if (picked.canceled || !picked.assets?.[0]) return;
      const file = picked.assets[0];
      const sizeKb = Math.round((file.size ?? 0) / 1024);
      if (file.size && file.size > 5_500_000) {
        toast.error("File is too large (max ~5 MB)");
        return;
      }
      setAttaching(true);
      toast.info(`Reading ${file.name}…`);
      const mime = file.mimeType || (file.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "application/octet-stream");
      const dataUrl = await uriToDataUrl(file.uri, mime);

      const analysis = await api.post<{
        kind: string;
        filename: string;
        sizeKb: number;
        pages?: number;
        textPreview: string;
        summary: string;
      }>("/files/analyze", {
        filename: file.name,
        mimeType: mime,
        dataUrl,
      });

      // Compose a chat message that the assistant can react to.
      let messageBody: string;
      if (analysis.kind === "pdf") {
        messageBody =
          `📎 I attached a PDF: "${analysis.filename}" (${analysis.pages ?? "?"} pages, ${analysis.sizeKb} KB).\n\n` +
          `Extracted text:\n${analysis.textPreview}`;
      } else if (analysis.kind === "image") {
        messageBody = `📎 I attached an image: "${analysis.filename}" (${analysis.sizeKb} KB). It may show a rash, X-ray, lab report, or skin concern related to my symptoms.`;
      } else {
        messageBody = `📎 I attached a file: "${analysis.filename}" (${analysis.sizeKb} KB).\n\n${analysis.textPreview}`;
      }

      // Send through the chat pipeline so the assistant can respond.
      if (sessionId) {
        const optimistic: ChatMessage = {
          id: `optim-att-${Date.now()}`,
          role: "user",
          content: messageBody,
          meta: null,
          createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, optimistic]);
        setSending(true);
        try {
          const res = await sendMessage(sessionId, messageBody);
          setMessages((prev) =>
            prev
              .filter((m) => m.id !== optimistic.id)
              .concat([res.userMessage, res.assistantMessage]),
          );
        } catch (e) {
          setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
          throw e;
        } finally {
          setSending(false);
        }
      } else {
        setInput((prev) => (prev ? prev + "\n" : "") + messageBody);
      }
      toast.success(
        analysis.kind === "pdf"
          ? `PDF read — ${analysis.pages ?? "?"} pages, ${sizeKb} KB`
          : `${analysis.filename} attached`,
      );
    } catch (e) {
      toast.error(`Could not attach file: ${(e as Error).message}`);
    } finally {
      setAttaching(false);
    }
  }

  function startTimer() {
    setRecordSeconds(0);
    const startedAt = Date.now();
    stopRecordTimer();
    recordTimerRef.current = setInterval(() => {
      setRecordSeconds(Math.floor((Date.now() - startedAt) / 1000));
    }, 250);
  }

  async function handleVoiceToggle() {
    // ===== STOP =====
    if (recording) {
      try {
        stopRecordTimer();
        let dataUrl: string | null = null;
        let mime = "audio/webm";
        let durSec = recordSeconds;

        if (Platform.OS === "web" && webRecorderRef.current) {
          const w = webRecorderRef.current;
          await new Promise<void>((resolve) => {
            w.rec.onstop = () => resolve();
            try {
              w.rec.stop();
            } catch {
              resolve();
            }
          });
          w.stream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(w.chunks, { type: w.rec.mimeType || "audio/webm" });
          mime = blob.type;
          durSec = Math.max(1, Math.round((Date.now() - w.startedAt) / 1000));
          dataUrl = await new Promise<string>((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => resolve(r.result as string);
            r.onerror = () => reject(new Error("Could not read recording"));
            r.readAsDataURL(blob);
          });
          webRecorderRef.current = null;
        } else {
          await audioRecorder.stop();
          durSec = Math.max(1, Math.round((audioRecorder.currentTime ?? recordSeconds) || recordSeconds));
          const uri = audioRecorder.uri;
          if (uri) {
            try {
              dataUrl = await uriToDataUrl(uri, "audio/m4a");
              mime = "audio/m4a";
            } catch {}
          }
        }

        setRecording(false);
        setRecordSeconds(0);

        const sizeKb = dataUrl ? Math.round((dataUrl.length * 3) / 4 / 1024) : 0;
        const messageBody =
          `🎤 Voice note (${durSec}s, ${mime}, ~${sizeKb} KB) — recording captured. ` +
          `Speech-to-text is not enabled in this build, so please add a short description of what you said.`;

        if (sessionId) {
          const optimistic: ChatMessage = {
            id: `optim-voice-${Date.now()}`,
            role: "user",
            content: messageBody,
            meta: null,
            createdAt: new Date().toISOString(),
          };
          setMessages((prev) => [...prev, optimistic]);
          setSending(true);
          try {
            const res = await sendMessage(sessionId, messageBody);
            setMessages((prev) =>
              prev
                .filter((m) => m.id !== optimistic.id)
                .concat([res.userMessage, res.assistantMessage]),
            );
          } catch (e) {
            setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
            throw e;
          } finally {
            setSending(false);
          }
        } else {
          setInput((prev) => (prev ? prev + "\n" : "") + messageBody);
        }
        toast.success(`Voice note recorded (${durSec}s)`);
      } catch (e) {
        toast.error(`Stop failed: ${(e as Error).message}`);
        setRecording(false);
        setRecordSeconds(0);
      }
      return;
    }

    // ===== START =====
    try {
      if (Platform.OS === "web") {
        if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
          toast.error("Browser does not support microphone recording");
          return;
        }
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        const mimeCandidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", ""];
        let chosenMime = "";
        for (const m of mimeCandidates) {
          if (!m || (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(m))) {
            chosenMime = m;
            break;
          }
        }
        const rec = chosenMime ? new MediaRecorder(stream, { mimeType: chosenMime }) : new MediaRecorder(stream);
        const chunks: Blob[] = [];
        rec.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };
        rec.start(250);
        webRecorderRef.current = { rec, stream, chunks, startedAt: Date.now() };
        startTimer();
        setRecording(true);
        toast.info("Recording… tap stop when done");
      } else {
        const perm = await AudioModule.requestRecordingPermissionsAsync();
        if (!perm.granted) {
          toast.error("Microphone permission denied");
          return;
        }
        await audioRecorder.prepareToRecordAsync();
        audioRecorder.record();
        startTimer();
        setRecording(true);
        toast.info("Recording… tap stop when done");
      }
    } catch (e) {
      setRecording(false);
      stopRecordTimer();
      toast.error(`Mic unavailable: ${(e as Error).message}`);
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

      {recording && (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            paddingHorizontal: 14,
            paddingVertical: 8,
            marginHorizontal: 12,
            marginBottom: 8,
            borderRadius: 10,
            backgroundColor: c.destructive + "15",
            borderWidth: 1,
            borderColor: c.destructive,
          }}
        >
          <View
            style={{
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: c.destructive,
            }}
          />
          <Text style={{ flex: 1, fontFamily: "Inter_600SemiBold", fontSize: 13, color: c.destructive }}>
            Recording… {Math.floor(recordSeconds / 60)}:{String(recordSeconds % 60).padStart(2, "0")}
          </Text>
          <Text style={{ fontSize: 11, fontFamily: "Inter_500Medium", color: c.mutedForeground }}>
            Tap stop button to finish
          </Text>
        </View>
      )}
      {attaching && (
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            paddingHorizontal: 14,
            paddingVertical: 8,
            marginHorizontal: 12,
            marginBottom: 8,
            borderRadius: 10,
            backgroundColor: c.primary + "15",
            borderWidth: 1,
            borderColor: c.primary,
          }}
        >
          <ActivityIndicator size="small" color={c.primary} />
          <Text style={{ flex: 1, fontFamily: "Inter_500Medium", fontSize: 13, color: c.primary }}>
            Reading file and extracting text…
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
          disabled={analyzing || recording || attaching}
          accessibilityLabel="Attach file"
          hitSlop={6}
        >
          <Feather
            name="paperclip"
            size={20}
            color={attaching ? c.primary : c.mutedForeground}
          />
        </TouchableOpacity>
        <TouchableOpacity
          onPress={handleVoiceToggle}
          style={[styles.iconBtn, { padding: 8 }]}
          disabled={analyzing || attaching}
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
