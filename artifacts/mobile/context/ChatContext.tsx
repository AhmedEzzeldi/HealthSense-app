import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { api } from "@/services/api";
import { useAuth } from "@/context/AuthContext";

export interface ChatSession {
  id: string;
  userId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChatAttachment {
  kind: "image" | "pdf" | "file";
  name: string;
  mimeType: string;
  sizeKb: number;
  pages?: number;
  dataUrl?: string | null;
  // Server-only analysis text (vision/PDF). Sent to the server in meta so the
  // assistant can use it as context, but not displayed in the chat bubble.
  analysis?: string | null;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  meta:
    | {
        safety?: "suicide" | "nsfw";
        attachment?: ChatAttachment | null;
      }
    | null;
  createdAt: string;
}

interface SendResult {
  userMessage: ChatMessage;
  assistantMessage: ChatMessage;
  safety: "suicide" | "nsfw" | null;
}

interface ChatContextValue {
  sessions: ChatSession[];
  isLoadingSessions: boolean;
  refreshSessions: () => Promise<void>;
  createSession: (title?: string) => Promise<ChatSession>;
  renameSession: (id: string, title: string) => Promise<void>;
  deleteSession: (id: string) => Promise<void>;
  loadMessages: (sessionId: string) => Promise<ChatMessage[]>;
  sendMessage: (
    sessionId: string,
    content: string,
    options?: { attachment?: ChatAttachment | null },
  ) => Promise<SendResult>;
}

const ChatContext = createContext<ChatContextValue | null>(null);

export function useChat() {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChat must be used inside ChatProvider");
  return ctx;
}

export function ChatProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState(false);

  const refreshSessions = useCallback(async () => {
    if (!user) {
      setSessions([]);
      return;
    }
    setIsLoadingSessions(true);
    try {
      const res = await api.get<{ sessions: ChatSession[] }>(
        `/chat/sessions?userId=${encodeURIComponent(user.id)}`,
      );
      setSessions(res.sessions);
    } catch (e) {
      console.warn("[chat] refreshSessions failed", (e as Error).message);
    } finally {
      setIsLoadingSessions(false);
    }
  }, [user]);

  useEffect(() => {
    refreshSessions();
  }, [refreshSessions]);

  const createSession = useCallback(
    async (title?: string): Promise<ChatSession> => {
      if (!user) throw new Error("Not authenticated");
      const res = await api.post<{ session: ChatSession }>("/chat/sessions", {
        userId: user.id,
        title: title || "New chat",
      });
      setSessions((prev) => [res.session, ...prev]);
      return res.session;
    },
    [user],
  );

  const renameSession = useCallback(
    async (id: string, title: string) => {
      const res = await api.patch<{ session: ChatSession }>(
        `/chat/sessions/${encodeURIComponent(id)}`,
        { title },
      );
      setSessions((prev) =>
        prev.map((s) => (s.id === id ? res.session : s)),
      );
    },
    [],
  );

  const deleteSession = useCallback(async (id: string) => {
    await api.delete(`/chat/sessions/${encodeURIComponent(id)}`);
    setSessions((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const loadMessages = useCallback(
    async (sessionId: string): Promise<ChatMessage[]> => {
      const res = await api.get<{ messages: ChatMessage[] }>(
        `/chat/sessions/${encodeURIComponent(sessionId)}/messages`,
      );
      return res.messages;
    },
    [],
  );

  const sendMessage = useCallback(
    async (
      sessionId: string,
      content: string,
      options?: { attachment?: ChatAttachment | null },
    ): Promise<SendResult> => {
      if (!user) throw new Error("Not authenticated");
      const meta = options?.attachment
        ? { attachment: options.attachment }
        : undefined;
      const res = await api.post<SendResult>(
        `/chat/sessions/${encodeURIComponent(sessionId)}/messages`,
        { userId: user.id, userName: user.name, content, meta },
      );
      // Refresh session list to push the active session to the top
      refreshSessions();
      return res;
    },
    [user, refreshSessions],
  );

  return (
    <ChatContext.Provider
      value={{
        sessions,
        isLoadingSessions,
        refreshSessions,
        createSession,
        renameSession,
        deleteSession,
        loadMessages,
        sendMessage,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
}
