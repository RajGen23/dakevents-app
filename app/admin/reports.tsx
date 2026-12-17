// Admin Reports — content flagged by users (chats, reviews, vendor listings).
import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { useFocusEffect, useRouter } from "expo-router";

import { apiFetch } from "@/src/auth";
import { luxe, spacing } from "@/src/theme";
import { AdminHeader } from "@/src/admin/AdminHeader";

type Report = {
  report_id: string;
  target_type: "conversation" | "review" | "vendor";
  target_id: string;
  reason: string;
  excerpt: string;
  status: "open" | "closed";
  reporter_email?: string | null;
  created_at: string;
};

const TYPE_LABEL = { conversation: "Conversation", review: "Review", vendor: "Vendor" } as const;

export default function AdminReports() {
  const router = useRouter();
  const [items, setItems] = useState<Report[]>([]);
  const [busy, setBusy] = useState(true);

  const load = useCallback(async () => {
    try {
      const r = await apiFetch<{ items: Report[] }>("/admin/reports");
      setItems(r.items || []);
    } catch (e: any) {
      Alert.alert("Erreur", e?.message || "");
    } finally {
      setBusy(false);
    }
  }, []);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const open = (r: Report) => {
    if (r.target_type === "conversation") router.push(`/admin/conversation/${r.target_id}` as any);
    else if (r.target_type === "vendor") router.push(`/admin/vendor/${r.target_id}` as any);
    else router.push("/admin/reviews" as any);
  };
  const toggle = async (r: Report) => {
    try {
      await apiFetch(`/admin/reports/${r.report_id}`, {
        method: "PUT",
        body: JSON.stringify({ status: r.status === "open" ? "closed" : "open" }),
      });
      load();
    } catch (e: any) {
      Alert.alert("Erreur", e?.message || "");
    }
  };

  const openCount = items.filter((r) => r.status === "open").length;
  return (
    <View style={{ flex: 1, backgroundColor: luxe.bg }}>
      <AdminHeader title="Reports" subtitle={`${openCount} open`} />
      {busy ? (
        <ActivityIndicator color={luxe.rose} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(r) => r.report_id}
          refreshControl={<RefreshControl tintColor={luxe.rose} refreshing={false} onRefresh={load} />}
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: 80, gap: 10 }}
          ListEmptyComponent={<Text style={s.empty}>No reports</Text>}
          renderItem={({ item }) => (
            <View style={[s.card, item.status === "closed" && { opacity: 0.6 }]}>
              <Text style={s.title}>{TYPE_LABEL[item.target_type]} · {item.reason}</Text>
              <Text style={s.body} numberOfLines={4}>{item.excerpt || "—"}</Text>
              <Text style={s.meta}>
                {new Date(item.created_at).toLocaleDateString()} · {item.reporter_email || "deleted account"}
              </Text>
              <View style={s.row}>
                <Pressable onPress={() => open(item)} style={s.btn}><Text style={s.btnTxt}>Open</Text></Pressable>
                <Pressable onPress={() => toggle(item)} style={s.btn}>
                  <Text style={s.btnTxt}>{item.status === "open" ? "Mark as handled" : "Reopen"}</Text>
                </Pressable>
              </View>
            </View>
          )}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  empty: { textAlign: "center", color: luxe.textMuted, marginTop: 40 },
  card: { backgroundColor: "#fff", borderRadius: 14, borderWidth: 1, borderColor: luxe.borderSoft, padding: 14, gap: 6 },
  title: { fontSize: 14, fontWeight: "700", color: luxe.textHeading },
  body: { fontSize: 14, lineHeight: 20, color: luxe.textBody },
  meta: { fontSize: 12, color: luxe.textMuted },
  row: { flexDirection: "row", gap: 20 },
  btn: { minHeight: 44, justifyContent: "center" },
  btnTxt: { color: luxe.rose, fontSize: 14, fontWeight: "700" },
});
