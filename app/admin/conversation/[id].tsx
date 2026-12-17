// Admin Conversation Viewer — read-only chat with delete-per-message.
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams } from "expo-router";

import { apiFetch } from "@/src/auth";
import { luxe, spacing } from "@/src/theme";
import { AdminHeader } from "@/src/admin/AdminHeader";

type Conv = { conv_id: string; vendor_name?: string; user_name?: string; vendor_logo?: string; user_picture?: string };
type Msg = { msg_id: string; conv_id: string; sender: "user" | "vendor"; text: string; created_at: string };

export default function AdminConversationView() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [conv, setConv] = useState<Conv | null>(null);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [busy, setBusy] = useState(true);

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const r = await apiFetch<{ conversation: Conv; messages: Msg[] }>(`/admin/conversations/${id}`);
      setConv(r.conversation);
      setMsgs(r.messages || []);
    } finally { setBusy(false); }
  }, [id]);

  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const deleteMsg = (m: Msg) => {
    Alert.alert(
      "Supprimer ce message ?",
      `"${m.text.slice(0, 60)}..."`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            try {
              await apiFetch(`/admin/messages/${m.msg_id}`, { method: "DELETE" });
              load();
            } catch (e: any) {
              Alert.alert("Erreur", e?.message || "delete");
            }
          },
        },
      ],
    );
  };

  if (busy) {
    return <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={luxe.rose} /></View>;
  }

  return (
    <View style={{ flex: 1, backgroundColor: luxe.bg }}>
      <AdminHeader
        title="Conversation"
        subtitle={conv ? `${conv.user_name || "User"} ↔ ${conv.vendor_name || "Vendor"} • ${msgs.length} messages` : ""}
      />
      <FlatList
        data={msgs}
        keyExtractor={(m) => m.msg_id}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 60, gap: 6 }}
        ListEmptyComponent={<Text style={{ textAlign: "center", color: luxe.textMuted, marginTop: 40 }}>No messages</Text>}
        renderItem={({ item }) => {
          const isVendor = item.sender === "vendor";
          return (
            <View style={[s.row, isVendor ? { justifyContent: "flex-start" } : { justifyContent: "flex-end" }]}>
              {isVendor && (conv?.vendor_logo ? <Image source={{ uri: conv.vendor_logo }} style={s.avatar} /> : <View style={[s.avatar, s.placeholder]}><Ionicons name="storefront" size={11} color={luxe.rose} /></View>)}
              <View style={[s.bubble, isVendor ? s.bubbleVendor : s.bubbleUser]}>
                <Text style={[s.txt, isVendor ? { color: luxe.textHeading } : { color: "#fff" }]}>{item.text}</Text>
                <View style={s.bubbleMeta}>
                  <Text style={[s.time, isVendor ? { color: luxe.textMuted } : { color: "rgba(255,255,255,0.75)" }]}>
                    {new Date(item.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                  </Text>
                  <Pressable onPress={() => deleteMsg(item)} style={s.delMsg}>
                    <Ionicons name="trash" size={11} color={isVendor ? "#DC2626" : "#fff"} />
                  </Pressable>
                </View>
              </View>
              {!isVendor && (conv?.user_picture ? <Image source={{ uri: conv.user_picture }} style={s.avatar} /> : <View style={[s.avatar, s.placeholder]}><Ionicons name="person" size={11} color={luxe.rose} /></View>)}
            </View>
          );
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "flex-end", gap: 6 },
  avatar: { width: 24, height: 24, borderRadius: 12 },
  placeholder: { backgroundColor: luxe.blushWash, alignItems: "center", justifyContent: "center" },
  bubble: { maxWidth: "75%", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16 },
  bubbleVendor: { backgroundColor: "#fff", borderWidth: 1, borderColor: luxe.borderSoft, borderBottomLeftRadius: 4 },
  bubbleUser: { backgroundColor: luxe.rose, borderBottomRightRadius: 4 },
  txt: { fontSize: 13, lineHeight: 18 },
  bubbleMeta: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4, justifyContent: "flex-end" },
  time: { fontSize: 9 },
  delMsg: { padding: 2 },
});
