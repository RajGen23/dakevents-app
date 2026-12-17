// Conversations inbox — list of all in-app chat threads for the current user
// (or for the vendor account, depending on role).
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { apiFetch } from "@/src/auth";
import { useLang } from "@/src/i18n";
import { colors, radii, spacing } from "@/src/theme";
import { Card, H1, Muted } from "@/src/ui";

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
  last_sender?: "user" | "vendor" | null;
  unread_user?: number;
  unread_vendor?: number;
};

export default function Messages() {
  const { t, lang } = useLang();
  const router = useRouter();
  const [items, setItems] = useState<Conversation[]>([]);
  const [role, setRole] = useState<"user" | "vendor">("user");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const r = await apiFetch<{ items: Conversation[]; role: "user" | "vendor"; unread: number }>(
        "/conversations",
      );
      setItems(r.items || []);
      setRole(r.role);
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const formatTime = (iso?: string) => {
    if (!iso) return "";
    const d = new Date(iso);
    const today = new Date();
    if (d.toDateString() === today.toDateString()) {
      return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }
    const yest = new Date(); yest.setDate(today.getDate() - 1);
    if (d.toDateString() === yest.toDateString()) return lang === "fr" ? "Hier" : "Yesterday";
    return d.toLocaleDateString(lang === "fr" ? "fr-FR" : "en-US", { day: "2-digit", month: "short" });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top"]}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} hitSlop={10} testID="msg-back">
          <Ionicons name="chevron-back" size={26} color={colors.textHeading} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <H1>{t("my_messages")}</H1>
          <Muted>
            {role === "vendor"
              ? (lang === "fr" ? "Messages des clients" : "Customer messages")
              : (lang === "fr" ? "Vos discussions avec les prestataires" : "Your conversations with vendors")}
          </Muted>
        </View>
      </View>

      {loading ? (
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={items}
          keyExtractor={(c) => c.conv_id}
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: 100, gap: spacing.sm }}
          ListEmptyComponent={
            <Card>
              <Muted>{t("chat_no_conversations")}</Muted>
            </Card>
          }
          renderItem={({ item }) => {
            const isVendorSide = role === "vendor";
            const unread = isVendorSide ? (item.unread_vendor || 0) : (item.unread_user || 0);
            const name = isVendorSide ? (item.user_name || "Client") : (item.vendor_name || "Vendor");
            const avatar = isVendorSide ? item.user_picture : (item.vendor_logo || item.vendor_cover);
            return (
              <Pressable
                onPress={() => router.push(`/chat/${item.conv_id}`)}
                style={s.row}
                testID={`msg-conv-${item.conv_id}`}
              >
                {avatar ? (
                  <Image source={{ uri: avatar }} style={s.avatar} />
                ) : (
                  <View style={[s.avatar, { backgroundColor: colors.lightWash, alignItems: "center", justifyContent: "center" }]}>
                    <Ionicons name={isVendorSide ? "person" : "business"} size={20} color={colors.primary} />
                  </View>
                )}
                <View style={{ flex: 1, minWidth: 0 }}>
                  <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                    <Text style={s.name} numberOfLines={1}>{name}</Text>
                    <Text style={s.time}>{formatTime(item.last_at)}</Text>
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 3 }}>
                    <Text
                      style={[s.preview, unread > 0 && { color: colors.textHeading, fontWeight: "700" }]}
                      numberOfLines={1}
                    >
                      {item.last_text || (lang === "fr" ? "Aucun message" : "No message yet")}
                    </Text>
                    {unread > 0 ? (
                      <View style={s.unreadDot}>
                        <Text style={s.unreadTxt}>{unread > 9 ? "9+" : unread}</Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              </Pressable>
            );
          }}
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", padding: spacing.lg, gap: 12 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: spacing.md,
    backgroundColor: "#fff",
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  name: { flex: 1, fontSize: 15, fontWeight: "700", color: colors.textHeading },
  time: { fontSize: 11, color: colors.textMuted },
  preview: { flex: 1, fontSize: 13, color: colors.textMuted },
  unreadDot: {
    minWidth: 22, height: 22, paddingHorizontal: 6,
    borderRadius: 11, backgroundColor: colors.primary,
    alignItems: "center", justifyContent: "center",
  },
  unreadTxt: { color: "#fff", fontSize: 11, fontWeight: "800" },
});
