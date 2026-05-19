import { Feather } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useReadable } from "@/context/ScreenReaderContext";
import { api } from "@/services/api";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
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
import { useChat, type ChatAttachment, type ChatMessage } from "@/context/ChatContext";
import { useSubscription, parseQuotaError } from "@/context/SubscriptionContext";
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
  const { t: _ttSummary } = useTranslation();
  useReadable(_ttSummary("a11y.symptomWizardSummary"));
  const c = useColors();
  const { t, i18n } = useTranslation();
  const isRTL = i18n.dir() === "rtl";
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { addRecord } = useHistory();
  const { applyQuota } = useSubscription();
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
  // Symptoms the patient has explicitly dismissed from the tracker chip.
  // Lets them wipe stale entries (e.g. legacy false positives) without
  // restarting the conversation.
  const [dismissedSymptoms, setDismissedSymptoms] = useState<Set<string>>(
    () => new Set(),
  );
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
      r.onerror = () => reject(new Error(t("chat.couldNotReadFileShort")));
      r.readAsDataURL(blob);
    });
  }

  // Shared upload pipeline: scan the file via /files/analyze, build a chat
  // message body (with extracted PDF text or vision description), persist a
  // viewable attachment chip in meta, and post through the chat pipeline.
  async function uploadAndSend(opts: {
    filename: string;
    mimeType: string;
    dataUrl: string;
    sizeBytes: number;
    sourceLabel?: "picked" | "pasted";
  }) {
    const { filename, mimeType, dataUrl, sizeBytes } = opts;
    const sizeKb = Math.round(sizeBytes / 1024);
    if (sizeBytes > 5_500_000) {
      toast.error(t("chat.fileTooLargeFull"));
      return;
    }
    setAttaching(true);
    toast.info(t("chat.readingFilename", { filename }));
    try {
      const analysis = await api.post<{
        kind: "image" | "pdf" | "file" | string;
        filename: string;
        sizeKb: number;
        pages?: number;
        textPreview: string;
        visionPreview?: string;
        summary: string;
      }>("/files/analyze", { filename, mimeType, dataUrl });

      const isImage = analysis.kind === "image" || mimeType.startsWith("image/");
      const isPdf = analysis.kind === "pdf" || mimeType === "application/pdf";
      const sourceVerb = opts.sourceLabel === "pasted" ? t("chat.verbPasted") : t("chat.verbAttached");

      // Patient-facing message body is intentionally short — never expose
      // the AI's visual/PDF analysis to the patient. The analysis is sent
      // separately in attachment.analysis so the assistant can use it as
      // hidden context when generating its reply.
      let messageBody: string;
      if (isPdf) {
        messageBody = t("chat.pdfMsgEmoji", {
          verb: sourceVerb,
          filename: analysis.filename,
          pages: analysis.pages ?? "?",
          size: analysis.sizeKb,
        });
      } else if (isImage) {
        messageBody = t("chat.imageMsgEmoji", {
          verb: sourceVerb,
          filename: analysis.filename,
          size: analysis.sizeKb,
        });
      } else {
        messageBody = t("chat.fileMsgEmoji", {
          verb: sourceVerb,
          filename: analysis.filename,
          size: analysis.sizeKb,
        });
      }

      // Only inline-persist small images (<= 1.5MB base64) so the viewer has
      // a thumbnail. PDFs and large files use the extracted text only.
      const inlineSafe = isImage && dataUrl.length < 2_000_000;
      const attachment: ChatAttachment = {
        kind: isImage ? "image" : isPdf ? "pdf" : "file",
        name: analysis.filename,
        mimeType,
        sizeKb: analysis.sizeKb,
        ...(isPdf && analysis.pages !== undefined ? { pages: analysis.pages } : {}),
        ...(inlineSafe ? { dataUrl } : {}),
        // Hidden context for the assistant — not displayed to the patient.
        // Prefer the full server `summary` (which already concatenates
        // extracted text + vision analysis for PDFs and visual analysis for
        // images) over the bare textPreview, otherwise an image-only PDF
        // would forward "(no extractable text)" and the assistant would
        // wrongly say it can't read the file.
        ...(analysis.summary
          ? { analysis: analysis.summary }
          : analysis.textPreview
            ? { analysis: analysis.textPreview }
            : {}),
      };

      if (sessionId) {
        const optimistic: ChatMessage = {
          id: `optim-att-${Date.now()}`,
          role: "user",
          content: messageBody,
          meta: { attachment },
          createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, optimistic]);
        setSending(true);
        try {
          const res = await sendMessage(sessionId, messageBody, { attachment });
          setMessages((prev) =>
            prev
              .filter((m) => m.id !== optimistic.id)
              .concat([res.userMessage, res.assistantMessage]),
          );
        } catch (e) {
          setMessages((prev) => prev.filter((m) => m.id !== optimistic.id));
          const status = (e as { status?: number }).status;
          if (status === 402) {
            const parsed = parseQuotaError(e);
            if (parsed) applyQuota(parsed.quota);
            toast.error(
              t("plans.overQuotaAttachments", {
                limit: parsed?.quota.attachmentsLimit ?? 5,
                plan: t(`plans.${parsed?.quota.plan ?? "free"}`),
              }),
            );
            router.push("/(tabs)/plans");
            return;
          }
          throw e;
        } finally {
          setSending(false);
        }
      } else {
        setInput((prev) => (prev ? prev + "\n" : "") + messageBody);
      }
      toast.success(
        isPdf
          ? t("chat.pdfReadStat", { pages: analysis.pages ?? "?", size: sizeKb })
          : isImage
            ? t("chat.imageScannedStat", { size: sizeKb })
            : t("chat.fileAttachedStat", { filename: analysis.filename }),
      );
    } catch (e) {
      toast.error(t("chat.couldNotAttachWithMsg", { error: (e as Error).message }));
    } finally {
      setAttaching(false);
    }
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
      const mime =
        file.mimeType ||
        (file.name.toLowerCase().endsWith(".pdf")
          ? "application/pdf"
          : "application/octet-stream");
      const dataUrl = await uriToDataUrl(file.uri, mime);
      // Recover real byte length from the base64 payload.
      const b64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
      const sizeBytes = file.size ?? Math.round((b64.length * 3) / 4);
      await uploadAndSend({
        filename: file.name,
        mimeType: mime,
        dataUrl,
        sizeBytes,
        sourceLabel: "picked",
      });
    } catch (e) {
      toast.error(t("chat.couldNotAttachWithMsg", { error: (e as Error).message }));
    }
  }

  // ===== Web-only: paste image from clipboard into the chat =====
  useEffect(() => {
    if (Platform.OS !== "web") return;
    function onPaste(ev: ClipboardEvent) {
      if (!ev.clipboardData) return;
      const items = Array.from(ev.clipboardData.items || []);
      const imgItem = items.find((it) => it.kind === "file" && it.type.startsWith("image/"));
      if (!imgItem) return;
      const file = imgItem.getAsFile();
      if (!file) return;
      ev.preventDefault();
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        const ext = file.type.split("/")[1] || "png";
        const filename = file.name && file.name !== "image.png"
          ? file.name
          : `pasted-${Date.now()}.${ext}`;
        void uploadAndSend({
          filename,
          mimeType: file.type || "image/png",
          dataUrl,
          sizeBytes: file.size,
          sourceLabel: "pasted",
        });
      };
      reader.onerror = () => toast.error(t("chat.couldNotReadPasteShort"));
      reader.readAsDataURL(file);
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionId, attaching, recording, sending]);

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
            r.onerror = () => reject(new Error(t("chat.couldNotReadRecordingShort")));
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

        if (!dataUrl) {
          toast.error(t("chat.couldNotCaptureFull"));
          return;
        }

        // Send to server for real speech-to-text via Whisper.
        setSending(true);
        const transcribingNotice: ChatMessage = {
          id: `transcribing-${Date.now()}`,
          role: "system",
          content: t("chat.transcribingNote", { secs: durSec }),
          meta: null,
          createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, transcribingNotice]);

        let transcript = "";
        try {
          const r = await api.post<{ text: string }>("/voice/transcribe", {
            dataUrl,
            mimeType: mime,
            durationSec: durSec,
          });
          transcript = (r?.text ?? "").trim();
        } catch (e) {
          setMessages((prev) => prev.filter((m) => m.id !== transcribingNotice.id));
          setSending(false);
          toast.error(t("chat.transcribeFailedWithMsg", { error: (e as Error).message }));
          return;
        }

        setMessages((prev) => prev.filter((m) => m.id !== transcribingNotice.id));

        if (!transcript) {
          setSending(false);
          toast.error(t("chat.couldNotUnderstandFull"));
          return;
        }

        const messageBody = `🎤 ${transcript}`;

        if (sessionId) {
          const optimistic: ChatMessage = {
            id: `optim-voice-${Date.now()}`,
            role: "user",
            content: messageBody,
            meta: null,
            createdAt: new Date().toISOString(),
          };
          setMessages((prev) => [...prev, optimistic]);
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
          setInput((prev) => (prev ? prev + "\n" : "") + transcript);
          setSending(false);
        }
        toast.success(t("chat.transcribedSecs", { secs: durSec }));
      } catch (e) {
        toast.error(t("chat.stopFailedWithMsg", { error: (e as Error).message }));
        setRecording(false);
        setRecordSeconds(0);
      }
      return;
    }

    // ===== START =====
    try {
      if (Platform.OS === "web") {
        if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
          toast.error(t("chat.browserNoMicFull"));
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
        toast.info(t("chat.recordingTapFull"));
      } else {
        const perm = await AudioModule.requestRecordingPermissionsAsync();
        if (!perm.granted) {
          toast.error(t("chat.micDeniedFull"));
          return;
        }
        await audioRecorder.prepareToRecordAsync();
        audioRecorder.record();
        startTimer();
        setRecording(true);
        toast.info(t("chat.recordingTapFull"));
      }
    } catch (e) {
      setRecording(false);
      stopRecordTimer();
      toast.error(t("chat.micUnavailableWithMsg", { error: (e as Error).message }));
    }
  }

  // Local symptom tracker (used when running structured analysis).
  // Only scans real patient text — `parseSymptoms` already skips attachment
  // placeholder lines (📎/🖼️/📄). Anything the patient has dismissed via
  // the Clear button is filtered out.
  const collectedSymptoms = useMemo(() => {
    const set = new Set<string>();
    for (const m of messages) {
      if (m.role !== "user") continue;
      for (const s of parseSymptoms(m.content)) {
        if (!dismissedSymptoms.has(s)) set.add(s);
      }
    }
    return Array.from(set);
  }, [messages, dismissedSymptoms]);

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
          const s = await createSession(t("chat.newChat"));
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
              content: t("chat.welcomeSeed"),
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
        toast.warning(t("chat.crisisShared"));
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
      toast.info(t("chat.tellSymptomFirst"));
      return;
    }
    setAnalyzing(true);
    await new Promise((r) => setTimeout(r, 800));
    const results = predictDiseases({ symptoms: collectedSymptoms });
    const noteParts: string[] = [];
    if (duration) noteParts.push(t("chat.notesDuration", { value: duration }));
    if (severity) noteParts.push(t("chat.notesSeverity", { value: severity }));
    if (collectedSymptoms.length > 0) {
      noteParts.push(
        t("chat.notesTracked", { value: collectedSymptoms.join(", ") }),
      );
    }
    const notes = noteParts.join(" • ");

    const isPsych = isPsychDisease(results[0]?.disease ?? "");

    if (user) {
      let record;
      try {
        record = await addRecord({
          userId: user.id,
          symptoms: collectedSymptoms,
          results,
          notes,
        });
      } catch (e) {
        const status = (e as { status?: number }).status;
        if (status === 402) {
          const parsed = parseQuotaError(e);
          if (parsed) applyQuota(parsed.quota);
          toast.error(
            t("plans.overQuotaDiagnoses", {
              limit: parsed?.quota.diagnosesLimit ?? 5,
              plan: t(`plans.${parsed?.quota.plan ?? "free"}`),
            }),
          );
          setAnalyzing(false);
          router.push("/(tabs)/plans");
          return;
        }
        toast.error((e as Error).message);
        setAnalyzing(false);
        return;
      }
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
    sessions.find((s) => s.id === sessionId)?.title || t("chat.newChat");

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
        <TouchableOpacity
          onPress={() => {
            // The session-init effect calls router.replace to add ?sessionId
            // to the URL on first mount, which can leave the navigation
            // history empty (canGoBack === false) — making router.back() a
            // no-op the very first time. Fall back to the chats tab so the
            // arrow always works.
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace("/(tabs)/chats");
            }
          }}
          style={styles.iconBtn}
          hitSlop={8}
        >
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
                {t("chat.aiName")}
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
            const s = await createSession(t("chat.newChat"));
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
              {t("chat.symptomCount", { count: collectedSymptoms.length })}
            </Text>{" "}
            {collectedSymptoms.join(", ")}
          </Text>
          <TouchableOpacity
            onPress={() =>
              setDismissedSymptoms(
                (prev) => new Set([...prev, ...collectedSymptoms]),
              )
            }
            accessibilityLabel={t("chat.clearTracked")}
            hitSlop={8}
          >
            <Feather name="x-circle" size={16} color={c.mutedForeground} />
          </TouchableOpacity>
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
            {
              backgroundColor: c.primary,
              marginHorizontal: 12,
              shadowColor: c.primary,
              flexDirection: isRTL ? "row-reverse" : "row",
            },
          ]}
          onPress={runAnalysis}
          activeOpacity={0.85}
        >
          <View style={styles.analyzeIconWrap}>
            <Feather name="activity" size={16} color={c.primary} />
          </View>
          <View style={styles.analyzeTextWrap}>
            <Text
              style={[styles.analyzeTitle, { textAlign: isRTL ? "right" : "left" }]}
              numberOfLines={1}
            >
              {t("chat.analyzeBtnTitle")}
            </Text>
            <Text
              style={[styles.analyzeSub, { textAlign: isRTL ? "right" : "left" }]}
              numberOfLines={1}
            >
              {t("chat.analyzeBtnSub", { count: collectedSymptoms.length })}
            </Text>
          </View>
          <Feather name={isRTL ? "arrow-left" : "arrow-right"} size={18} color="#fff" />
        </TouchableOpacity>
      )}
      {analyzing && (
        <View style={[styles.analyzingRow, { backgroundColor: c.card }]}>
          <ActivityIndicator color={c.primary} />
          <Text style={[styles.analyzingText, { color: c.foreground }]}>
            {t("chat.runningAnalysis")}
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
            {t("chat.recordingTime", { time: `${Math.floor(recordSeconds / 60)}:${String(recordSeconds % 60).padStart(2, "0")}` })}
          </Text>
          <Text style={{ fontSize: 11, fontFamily: "Inter_500Medium", color: c.mutedForeground }}>
            {t("chat.tapStopBtn")}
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
            {t("chat.readingFile")}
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
          accessibilityLabel={t("chat.attachFile")}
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
          accessibilityLabel={recording ? t("chat.stopRecording") : t("chat.recordVoice")}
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
          placeholder={t("chat.placeholder")}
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

function AttachmentChip({
  attachment,
  isUser,
}: {
  attachment: ChatAttachment;
  isUser: boolean;
}) {
  const c = useColors();
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const labelColor = isUser ? c.primaryForeground : c.foreground;
  const subColor = isUser ? c.primaryForeground + "BB" : c.mutedForeground;
  const borderColor = isUser ? c.primaryForeground + "55" : c.border;

  if (attachment.kind === "image" && attachment.dataUrl) {
    return (
      <>
        <Pressable
          onPress={() => setOpen(true)}
          accessibilityLabel={t("chat.openImageA11y", { name: attachment.name })}
          style={{
            marginBottom: 6,
            borderRadius: 10,
            overflow: "hidden",
            borderWidth: 1,
            borderColor,
            maxWidth: 240,
          }}
        >
          <Image
            source={{ uri: attachment.dataUrl }}
            style={{ width: 240, height: 180, backgroundColor: "#0001" }}
            resizeMode="cover"
          />
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 6,
              paddingHorizontal: 8,
              paddingVertical: 6,
              backgroundColor: isUser ? c.primaryForeground + "22" : c.muted,
            }}
          >
            <Feather name="image" size={12} color={labelColor} />
            <Text style={{ flex: 1, fontSize: 11, fontFamily: "Inter_600SemiBold", color: labelColor }} numberOfLines={1}>
              {attachment.name}
            </Text>
            <Text style={{ fontSize: 10, color: subColor }}>{attachment.sizeKb} KB</Text>
          </View>
        </Pressable>
        <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
          <Pressable
            onPress={() => setOpen(false)}
            style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.85)", alignItems: "center", justifyContent: "center", padding: 16 }}
          >
            <Image
              source={{ uri: attachment.dataUrl }}
              style={{ width: "100%", height: "85%" }}
              resizeMode="contain"
            />
            <TouchableOpacity
              onPress={() => setOpen(false)}
              style={{ position: "absolute", top: 30, right: 20, padding: 8, backgroundColor: "#fff2", borderRadius: 20 }}
              accessibilityLabel={t("chat.closeImagePreview")}
            >
              <Feather name="x" size={22} color="#fff" />
            </TouchableOpacity>
          </Pressable>
        </Modal>
      </>
    );
  }

  // PDF or other file: chip with open/download action
  const icon = attachment.kind === "pdf" ? "file-text" : "paperclip";
  const subtitle =
    attachment.kind === "pdf" && attachment.pages !== undefined
      ? t("chat.pdfSubtitle", { count: attachment.pages, pages: attachment.pages, size: attachment.sizeKb })
      : t("chat.fileSubtitle", { type: attachment.mimeType || t("chat.fileGenericLabel"), size: attachment.sizeKb });

  const canOpen = !!attachment.dataUrl;
  return (
    <Pressable
      onPress={() => {
        if (!attachment.dataUrl) return;
        if (Platform.OS === "web") {
          window.open(attachment.dataUrl, "_blank");
        } else {
          Linking.openURL(attachment.dataUrl).catch(() => {});
        }
      }}
      accessibilityLabel={t("chat.openA11y", { name: attachment.name })}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 10,
        borderWidth: 1,
        borderColor,
        backgroundColor: isUser ? c.primaryForeground + "1A" : c.muted,
        marginBottom: 6,
        maxWidth: 260,
      }}
    >
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: 8,
          backgroundColor: isUser ? c.primaryForeground + "33" : c.background,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Feather name={icon} size={16} color={labelColor} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 12, fontFamily: "Inter_700Bold", color: labelColor }} numberOfLines={1}>
          {attachment.name}
        </Text>
        <Text style={{ fontSize: 10, color: subColor }} numberOfLines={1}>
          {subtitle}
        </Text>
      </View>
      {canOpen && <Feather name="external-link" size={14} color={subColor} />}
    </Pressable>
  );
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const c = useColors();
  const { t } = useTranslation();
  const isUser = message.role === "user";
  const safety = message.meta?.safety;
  const attachment = message.meta?.attachment ?? null;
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
              {safety === "suicide" ? t("chat.crisisSupportTag") : t("chat.safetyReminderTag")}
            </Text>
          </View>
        )}
        {attachment && <AttachmentChip attachment={attachment} isUser={isUser} />}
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
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    marginBottom: 8,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 3,
  },
  analyzeIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  analyzeTextWrap: { flex: 1 },
  analyzeTitle: { color: "#fff", fontSize: 15, fontFamily: "Inter_700Bold" },
  analyzeSub: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 11,
    fontFamily: "Inter_500Medium",
    marginTop: 1,
  },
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
