// In-app chat screen — user ↔ vendor threaded conversation.
// Polls every 3s for new messages. Works for both user side and vendor side.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAvoidingView } from "react-native-keyboard-controller";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { apiFetch, useAuth } from "@/src/auth";
import { useLang } from "@/src/i18n";
import { colors, radii, spacing } from "@/src/theme";

type ChatRole = "user" | "vendor";

type Message = {
  msg_id: string;
  conv_id: string;
  sender: ChatRole;
  sender_id: string;
  text: string;
  created_at: string;
};

type Conversation = {
  conv_id: string;
  vendor_id: string;
  vendor_name?: string;
  vendor_logo?: string;
  vendor_cover?: string;
  user_id: string;
  user_name?: string;
  user_picture?: string;
  last_text?: string;
  last_at?: string;
  blocked_by?: string | null;
};

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, lang } = useLang();
  const router = useRouter();
  const { user } = useAuth();

  const [conv, setConv] = useState<Conversation | null>(null);
  const [role, setRole] = useState<ChatRole>("user");
  const [items, setItems] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const listRef = useRef<FlatList<Message>>(null);
  const pollRef = useRef<any>(null);

  const load = useCallback(async (silent = false) => {
    if (!id) return;
    try {
      const r = await apiFetch<{ items: Message[]; role: ChatRole; conversation: Conversation }>(
        `/conversations/${id}/messages`,
      );
      setRole(r.role);
      setConv(r.conversation);
      setItems((prev) => {
        // Only update if changed to avoid flicker
        if (prev.length === r.items.length && prev.length > 0
            && prev[prev.length - 1]?.msg_id === r.items[r.items.length - 1]?.msg_id) {
          return prev;
        }
        // Scroll to bottom on new message
        setTimeout(() => listRef.current?.scrollToEnd({ animated: !silent }), 50);
        return r.items;
      });
      // Mark as read
      try {
        await apiFetch(`/conversations/${id}/read`, { method: "PUT" });
      } catch {}
    } catch {
      // ignore
    } finally {
      if (!silent) setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(false); }, [load]);

  // Poll every 3s while screen is focused
  useFocusEffect(useCallback(() => {
    load(true);
    pollRef.current = setInterval(() => load(true), 3000);
    return () => { if (pollRef.current) clearInterval(pollRef.current); };
  }, [load]));

  const send = async () => {
    const value = text.trim();
    if (!value || sending) return;
    setSending(true);
    // Optimistic append
    const optimistic: Message = {
      msg_id: `tmp_${Date.now()}`,
      conv_id: id as string,
      sender: role,
      sender_id: "me",
      text: value,
      created_at: new Date().toISOString(),
    };
    setItems((prev) => [...prev, optimistic]);
    setText("");
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
    try {
      await apiFetch(`/conversations/${id}/messages`, {
        method: "POST",
        body: JSON.stringify({ text: value }),
      });
      load(true);
    } catch (e: any) {
      // Restore text on failure
      setText(value);
      setItems((prev) => prev.filter((m) => m.msg_id !== optimistic.msg_id));
    } finally {
      setSending(false);
    }
  };

  const blocked = !!conv?.blocked_by;
  const blockedByMe = blocked && conv?.blocked_by === user?.user_id;

  const setBlock = async (value: boolean) => {
    try {
      const r = await apiFetch<{ blocked_by: string | null }>(`/conversations/${id}/block`, {
        method: "PUT",
        body: JSON.stringify({ blocked: value }),
      });
      setConv((c) => (c ? { ...c, blocked_by: r.blocked_by } : c));
    } catch (e: any) {
      Alert.alert(lang === "fr" ? "Action impossible" : "Could not do that", e?.message || "");
    }
  };
  const reportConversation = async () => {
    try {
      await apiFetch("/reports", {
        method: "POST",
        body: JSON.stringify({ target_type: "conversation", target_id: id, reason: "chat" }),
      });
      Alert.alert(
        lang === "fr" ? "Signalement envoyé" : "Report sent",
        lang === "fr" ? "Notre équipe va examiner cette conversation." : "Our team will review this conversation.",
      );
    } catch (e: any) {
      Alert.alert(lang === "fr" ? "Signalement non envoyé" : "Report not sent", e?.message || "");
    }
  };
  const openMenu = () => {
    Alert.alert(
      lang === "fr" ? "Cette conversation" : "This conversation",
      undefined,
      [
        { text: lang === "fr" ? "Signaler" : "Report", onPress: reportConversation },
        ...(blocked && !blockedByMe
          ? []
          : [{
              text: blockedByMe ? (lang === "fr" ? "Débloquer" : "Unblock") : (lang === "fr" ? "Bloquer" : "Block"),
              style: "destructive" as const,
              onPress: () => setBlock(!blockedByMe),
            }]),
        { text: lang === "fr" ? "Annuler" : "Cancel", style: "cancel" as const },
      ],
    );
  };

  // Other party display info depends on which side we're on
  const other = useMemo(() => {
    if (!conv) return { name: "", avatar: "" };
    if (role === "user") {
      return { name: conv.vendor_name || "Vendor", avatar: conv.vendor_logo || conv.vendor_cover || "" };
    }
    return { name: conv.user_name || "Client", avatar: conv.user_picture || "" };
  }, [conv, role]);

  const renderMessage = ({ item, index }: { item: Message; index: number }) => {
    const mine = item.sender === role;
    const prev = items[index - 1];
    const showDate = !prev || dayKey(prev.created_at) !== dayKey(item.created_at);
    return (
      <View>
        {showDate ? (
          <Text style={s.dateChip}>{formatDay(item.created_at, lang)}</Text>
        ) : null}
        <View style={[s.row, mine ? { justifyContent: "flex-end" } : { justifyContent: "flex-start" }]}>
          <View style={[s.bubble, mine ? s.bubbleMine : s.bubbleTheirs]}>
            <Text style={[s.bubbleText, mine ? { color: "#fff" } : { color: colors.textHeading }]}>
              {item.text}
            </Text>
            <Text style={[s.timeText, mine ? { color: "rgba(255,255,255,0.75)" } : { color: colors.textMuted }]}>
              {formatTime(item.created_at)}
            </Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top", "bottom"]}>
      {/* Header */}
      <View style={s.header}>
        <Pressable onPress={() => router.back()} hitSlop={10} testID="chat-back">
          <Ionicons name="chevron-back" size={26} color={colors.textHeading} />
        </Pressable>
        <Pressable
          onPress={() => conv && role === "user" && router.push(`/vendor/${conv.vendor_id}`)}
          style={s.headerInfo}
        >
          {other.avatar ? (
            <Image source={{ uri: other.avatar }} style={s.headerAvatar} />
          ) : (
            <View style={[s.headerAvatar, { backgroundColor: colors.lightWash, alignItems: "center", justifyContent: "center" }]}>
              <Ionicons name={role === "user" ? "business" : "person"} size={18} color={colors.primary} />
            </View>
          )}
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={s.headerTitle} numberOfLines={1}>{other.name || t("chat_title")}</Text>
            <Text style={s.headerSub} numberOfLines={1}>
              {role === "vendor" ? (lang === "fr" ? "Client" : "Customer") : (lang === "fr" ? "Prestataire" : "Vendor")}
            </Text>
          </View>
        </Pressable>
        <Pressable
          onPress={openMenu}
          hitSlop={10}
          accessibilityRole="button"
          accessibilityLabel={lang === "fr" ? "Signaler ou bloquer" : "Report or block"}
          testID="chat-menu"
        >
          <Ionicons name="ellipsis-vertical" size={22} color={colors.textHeading} />
        </Pressable>
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : (
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "translate-with-padding"}
          keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 0}
          style={{ flex: 1 }}
        >
          <FlatList
            ref={listRef}
            data={items}
            keyExtractor={(m) => m.msg_id}
            renderItem={renderMessage}
            contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.md, gap: 4 }}
            ListEmptyComponent={
              <View style={{ alignItems: "center", marginTop: 60, paddingHorizontal: spacing.lg }}>
                <View style={s.emptyBubble}>
                  <Ionicons name="chatbubbles" size={28} color={colors.primary} />
                </View>
                <Text style={s.emptyTxt}>{t("chat_empty")}</Text>
              </View>
            }
            onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          />

          {/* Input bar */}
          {blocked ? (
            <View style={[s.inputBar, { alignItems: "center" }]} testID="chat-blocked">
              <Text style={{ flex: 1, color: colors.textBody, fontSize: 14, lineHeight: 20 }}>
                {blockedByMe
                  ? (lang === "fr" ? "Vous avez bloqué cette conversation." : "You blocked this conversation.")
                  : (lang === "fr" ? "Cette conversation est bloquée." : "This conversation is blocked.")}
              </Text>
              {blockedByMe ? (
                <Pressable onPress={() => setBlock(false)} style={{ minHeight: 44, justifyContent: "center" }}>
                  <Text style={{ color: colors.primary, fontWeight: "700" }}>{lang === "fr" ? "Débloquer" : "Unblock"}</Text>
                </Pressable>
              ) : null}
            </View>
          ) : (
          <View style={s.inputBar}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder={t("chat_placeholder")}
              placeholderTextColor={colors.textMuted}
              style={s.input}
              multiline
              maxLength={2000}
              testID="chat-input"
            />
            <Pressable
              onPress={send}
              disabled={!text.trim() || sending}
              style={[s.sendBtn, (!text.trim() || sending) && { opacity: 0.5 }]}
              testID="chat-send"
            >
              <Ionicons name="send" size={18} color="#fff" />
            </Pressable>
          </View>
          )}
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  );
}

function dayKey(iso: string) {
  return new Date(iso).toDateString();
}

function formatDay(iso: string, lang: string) {
  const d = new Date(iso);
  const today = new Date();
  const yest = new Date(); yest.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return lang === "fr" ? "Aujourd'hui" : "Today";
  if (d.toDateString() === yest.toDateString()) return lang === "fr" ? "Hier" : "Yesterday";
  return d.toLocaleDateString(lang === "fr" ? "fr-FR" : "en-US", { day: "2-digit", month: "short", year: "numeric" });
}

function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

const s = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
    backgroundColor: "#fff",
  },
  headerInfo: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 4 },
  headerAvatar: { width: 40, height: 40, borderRadius: 20 },
  headerTitle: { fontSize: 16, fontWeight: "700", color: colors.textHeading },
  headerSub: { fontSize: 11, color: colors.textMuted, marginTop: 1 },

  dateChip: {
    alignSelf: "center",
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "600",
    backgroundColor: colors.lightWash,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    marginVertical: 12,
    overflow: "hidden",
  },

  row: { flexDirection: "row", marginVertical: 3 },
  bubble: {
    maxWidth: "80%",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 18,
  },
  bubbleMine: {
    backgroundColor: colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleTheirs: {
    backgroundColor: "#fff",
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  bubbleText: { fontSize: 14, lineHeight: 20 },
  timeText: { fontSize: 10, marginTop: 3, alignSelf: "flex-end" },

  emptyBubble: {
    width: 64, height: 64, borderRadius: 32,
    backgroundColor: colors.lightWash, alignItems: "center", justifyContent: "center",
    marginBottom: 12,
  },
  emptyTxt: { fontSize: 13, color: colors.textMuted, textAlign: "center", lineHeight: 19, maxWidth: 280 },

  inputBar: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    backgroundColor: "#fff",
  },
  input: {
    flex: 1,
    minHeight: 40,
    maxHeight: 120,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radii.lg,
    backgroundColor: colors.lightWash,
    fontSize: 14,
    color: colors.textHeading,
  },
  sendBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: colors.primary, alignItems: "center", justifyContent: "center",
  },
});
