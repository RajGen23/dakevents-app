// Admin Conversations — moderation list of all user↔vendor chat threads.
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";

import { apiFetch } from "@/src/auth";
import { luxe, spacing } from "@/src/theme";
import { AdminHeader } from "@/src/admin/AdminHeader";

type Conversation = {
  conv_id: string;
  vendor_id: string;
  vendor_name?: string;
  vendor_logo?: string;
  user_id: string;
  user_name?: string;
  user_picture?: string;
  last_text?: string;
  last_at?: string;
  unread_user?: number;
  unread_vendor?: number;
};

export default function AdminConversations() {
  const router = useRouter();
  const [items, setItems] = useState<Conversation[]>([]);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(true);
  const [refresh, setRefresh] = useState(false);

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      const r = await apiFetch<{ items: Conversation[] }>(`/admin/conversations${params.toString() ? `?${params}` : ""}`);
      setItems(r.items || []);
    } finally {
      setBusy(false);
      setRefresh(false);
    }
  }, [q]);

  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const remove = (c: Conversation) => {
    Alert.alert(
      "Supprimer la conversation ?",
      `${c.user_name || c.user_id} ↔ ${c.vendor_name || c.vendor_id}`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            try {
              await apiFetch(`/admin/conversations/${c.conv_id}`, { method: "DELETE" });
              load();
            } catch (e: any) {
              Alert.alert("Erreur", e?.message || "delete");
            }
          },
        },
      ],
    );
  };

  const formatTime = (iso?: string) => {
    if (!iso) return "";
    const d = new Date(iso);
    const today = new Date();
    if (d.toDateString() === today.toDateString()) return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    return d.toLocaleDateString();
  };

  if (busy && items.length === 0) {
    return <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={luxe.rose} /></View>;
  }

  return (
    <View style={{ flex: 1, backgroundColor: luxe.bg }}>
      <AdminHeader title="Conversations" subtitle={`${items.length} threads`} />
      <View style={s.searchWrap}>
        <Ionicons name="search" size={16} color={luxe.textMuted} />
        <TextInput
          placeholder="Search by user or vendor name"
          placeholderTextColor={luxe.textMuted}
          value={q}
          onChangeText={setQ}
          onSubmitEditing={() => load()}
          style={s.search}
        />
      </View>
      <FlatList
        data={items}
        keyExtractor={(c) => c.conv_id}
        refreshControl={<RefreshControl tintColor={luxe.rose} refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} />}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 80, gap: 10 }}
        ListEmptyComponent={<Text style={{ textAlign: "center", color: luxe.textMuted, marginTop: 40 }}>No conversations</Text>}
        renderItem={({ item }) => (
          <Pressable onPress={() => router.push(`/admin/conversation/${item.conv_id}`)} style={s.card} testID={`adm-conv-${item.conv_id}`}>
            <View style={s.avatars}>
              {item.user_picture ? <Image source={{ uri: item.user_picture }} style={s.avatar} /> : <View style={[s.avatar, s.placeholder]}><Ionicons name="person" size={14} color={luxe.rose} /></View>}
              <View style={s.linkLine} />
              {item.vendor_logo ? <Image source={{ uri: item.vendor_logo }} style={s.avatar} /> : <View style={[s.avatar, s.placeholder]}><Ionicons name="storefront" size={14} color={luxe.rose} /></View>}
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={s.title} numberOfLines={1}>{item.user_name || "User"} <Text style={{ color: luxe.textMuted, fontWeight: "400" }}>↔</Text> {item.vendor_name || "Vendor"}</Text>
              <Text style={s.preview} numberOfLines={1}>{item.last_text || "—"}</Text>
              <View style={s.badges}>
                <Text style={s.timeBadge}>{formatTime(item.last_at)}</Text>
                {(item.unread_user || 0) + (item.unread_vendor || 0) > 0 ? (
                  <Text style={s.unreadBadge}>{(item.unread_user || 0) + (item.unread_vendor || 0)} unread</Text>
                ) : null}
              </View>
            </View>
            <Pressable onPress={() => remove(item)} style={s.del} testID={`adm-conv-del-${item.conv_id}`}>
              <Ionicons name="trash" size={16} color="#DC2626" />
            </Pressable>
          </Pressable>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  searchWrap: { flexDirection: "row", alignItems: "center", gap: 8, marginHorizontal: spacing.lg, marginBottom: spacing.sm, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: "#fff", borderRadius: 12, borderWidth: 1, borderColor: luxe.borderSoft },
  search: { flex: 1, fontSize: 13, color: luxe.textHeading },
  card: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, backgroundColor: "#fff", borderRadius: 14, borderWidth: 1, borderColor: luxe.borderSoft },
  avatars: { width: 60, alignItems: "center", justifyContent: "center" },
  avatar: { width: 28, height: 28, borderRadius: 14 },
  placeholder: { backgroundColor: luxe.blushWash, alignItems: "center", justifyContent: "center" },
  linkLine: { width: 2, height: 8, backgroundColor: luxe.borderSoft, marginVertical: 2 },
  title: { fontSize: 13, fontWeight: "700", color: luxe.textHeading },
  preview: { fontSize: 11, color: luxe.textMuted, marginTop: 2 },
  badges: { flexDirection: "row", gap: 5, marginTop: 5 },
  timeBadge: { fontSize: 9, fontWeight: "700", color: luxe.textMuted, backgroundColor: "#F1F5F9", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999 },
  unreadBadge: { fontSize: 9, fontWeight: "700", color: "#fff", backgroundColor: luxe.rose, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999 },
  del: { width: 32, height: 32, borderRadius: 8, backgroundColor: "#FEF2F2", alignItems: "center", justifyContent: "center" },
});
