import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect } from "react";
import {
  FlatList,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTranslation } from "react-i18next";
import { useReadable } from "@/context/ScreenReaderContext";
import { useChat } from "@/context/ChatContext";
import { useColors } from "@/hooks/useColors";
import { useToast } from "@/components/Toast";
import { confirm } from "@/utils/confirm";

export default function ChatsScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const { t, i18n } = useTranslation();
  useReadable(t("a11y.chatsSummary"));
  const toast = useToast();
  const topPaddingWeb = Platform.OS === "web" ? 67 : 0;
  // The bottom tab bar uses `position: absolute` (see (tabs)/_layout.tsx),
  // so list content scrolls *underneath* it. Without explicit bottom
  // padding equal to the tab bar height, the last conversation rows are
  // hidden behind the tab bar and can't be reached by scrolling. Heights
  // here mirror the tabBarStyle in _layout.tsx (68 native, 84 web).
  const tabBarHeight = Platform.OS === "web" ? 84 : 68;
  const { sessions, refreshSessions, deleteSession, createSession } = useChat();

  useEffect(() => {
    refreshSessions();
  }, [refreshSessions]);

  async function startNew() {
    try {
      const s = await createSession(t("chat.newChat"));
      // Use push (not replace) so the back arrow in the chat screen can
      // return the user to this list. With replace, the chats tab is
      // dropped from history and back appears "glitched".
      router.push({ pathname: "/symptom-wizard", params: { sessionId: s.id } });
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  async function handleDelete(id: string, title: string) {
    const ok = await confirm({
      title: t("chats.deleteConvo"),
      message: t("chats.deleteConvoMsg", { title }),
      destructive: true,
      icon: "trash-2",
      confirmText: t("common.delete"),
    });
    if (!ok) return;
    try {
      await deleteSession(id);
      toast.success(t("chats.convoDeleted"));
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <View style={[styles.flex, { backgroundColor: c.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + topPaddingWeb + 12,
            backgroundColor: c.background,
            borderBottomColor: c.border,
          },
        ]}
      >
        <View style={{ width: 30 }} />
        <Text style={[styles.title, { color: c.foreground }]} numberOfLines={1}>
          {t("chats.myConversations")}
        </Text>
        <TouchableOpacity onPress={startNew} hitSlop={8} style={{ width: 30, alignItems: "flex-end" }}>
          <Feather name="plus" size={22} color={c.primary} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={sessions}
        keyExtractor={(s) => s.id}
        contentContainerStyle={{
          padding: 16,
          paddingBottom: insets.bottom + tabBarHeight + 24,
          gap: 10,
        }}
        showsVerticalScrollIndicator={true}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.row, { backgroundColor: c.card, borderColor: c.border }]}
            onPress={() =>
              router.push({
                pathname: "/symptom-wizard",
                params: { sessionId: item.id },
              })
            }
            activeOpacity={0.85}
          >
            <View style={[styles.iconWrap, { backgroundColor: c.primary + "15" }]}>
              <Feather name="message-circle" size={16} color={c.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: c.foreground }]} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={[styles.rowMeta, { color: c.mutedForeground }]}>
                {new Date(item.updatedAt).toLocaleString(i18n.language === "ar" ? "ar-EG" : "en-US")}
              </Text>
            </View>
            <TouchableOpacity
              hitSlop={8}
              onPress={() => handleDelete(item.id, item.title)}
            >
              <Feather name="trash-2" size={16} color={c.mutedForeground} />
            </TouchableOpacity>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Feather name="message-square" size={42} color={c.border} />
            <Text style={[styles.emptyTitle, { color: c.foreground }]}>
              {t("chats.noConvos")}
            </Text>
            <Text style={[styles.emptySub, { color: c.mutedForeground }]}>
              {t("chats.noConvosSub")}
            </Text>
            <TouchableOpacity
              style={[styles.startBtn, { backgroundColor: c.primary }]}
              onPress={startNew}
            >
              <Text style={[styles.startBtnText, { color: c.primaryForeground }]}>
                {t("chats.newConvo")}
              </Text>
            </TouchableOpacity>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 8,
  },
  title: {
    flex: 1,
    textAlign: "center",
    fontSize: 16,
    fontFamily: "Inter_700Bold",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  rowTitle: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
  rowMeta: { fontSize: 11, fontFamily: "Inter_400Regular", marginTop: 2 },
  empty: { alignItems: "center", paddingTop: 80, gap: 10, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 18, fontFamily: "Inter_700Bold" },
  emptySub: { fontSize: 13, fontFamily: "Inter_400Regular", textAlign: "center" },
  startBtn: {
    marginTop: 12,
    paddingVertical: 11,
    paddingHorizontal: 22,
    borderRadius: 10,
  },
  startBtnText: { fontSize: 14, fontFamily: "Inter_600SemiBold" },
});
