// Admin Reviews — moderation list across all vendors.
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";

import { apiFetch } from "@/src/auth";
import { luxe, spacing } from "@/src/theme";
import { AdminHeader } from "@/src/admin/AdminHeader";

type Review = {
  review_id: string;
  vendor_id: string;
  vendor_name?: string;
  vendor_logo?: string;
  user_name?: string;
  user_picture?: string;
  rating: number;
  comment: string;
  created_at: string;
};

export default function AdminReviews() {
  const [items, setItems] = useState<Review[]>([]);
  const [busy, setBusy] = useState(true);
  const [refresh, setRefresh] = useState(false);
  const [filter, setFilter] = useState<0 | 1 | 2>(0); // 0=all, 1=low(<=3), 2=high(>=4)

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (filter === 1) params.set("max_rating", "3");
      if (filter === 2) params.set("min_rating", "4");
      const r = await apiFetch<{ items: Review[] }>(`/admin/reviews${params.toString() ? `?${params}` : ""}`);
      setItems(r.items || []);
    } finally {
      setBusy(false);
      setRefresh(false);
    }
  }, [filter]);

  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const remove = (r: Review) => {
    Alert.alert(
      "Supprimer cet avis ?",
      `${r.rating}★ — "${r.comment.slice(0, 60)}..."`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            try {
              await apiFetch(`/admin/reviews/${r.review_id}`, { method: "DELETE" });
              load();
            } catch (e: any) {
              Alert.alert("Erreur", e?.message || "delete");
            }
          },
        },
      ],
    );
  };

  const summary = useMemo(() => {
    if (items.length === 0) return { avg: 0, low: 0 };
    const sum = items.reduce((a, b) => a + b.rating, 0);
    const low = items.filter((r) => r.rating <= 3).length;
    return { avg: (sum / items.length).toFixed(1), low };
  }, [items]);

  if (busy && items.length === 0) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={luxe.rose} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: luxe.bg }}>
      <AdminHeader title="Reviews" subtitle={`${items.length} reviews • avg ${summary.avg}★ • ${summary.low} low`} />
      <View style={s.chipsRow}>
        {[
          { v: 0, label: "All" },
          { v: 1, label: "≤ 3★" },
          { v: 2, label: "≥ 4★" },
        ].map((c) => {
          const sel = filter === c.v;
          return (
            <Pressable key={c.v} onPress={() => setFilter(c.v as 0 | 1 | 2)} style={[s.chip, sel && s.chipSel]}>
              <Text style={[s.chipTxt, sel && { color: "#fff" }]}>{c.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <FlatList
        data={items}
        keyExtractor={(r) => r.review_id}
        refreshControl={
          <RefreshControl tintColor={luxe.rose} refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} />
        }
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 80, gap: 10 }}
        ListEmptyComponent={<Text style={{ textAlign: "center", color: luxe.textMuted, marginTop: 40 }}>No reviews</Text>}
        renderItem={({ item }) => (
          <View style={s.card}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              {item.vendor_logo ? (
                <Image source={{ uri: item.vendor_logo }} style={s.vendorLogo} />
              ) : (
                <View style={[s.vendorLogo, { backgroundColor: luxe.blushWash, alignItems: "center", justifyContent: "center" }]}>
                  <Ionicons name="storefront" size={14} color={luxe.rose} />
                </View>
              )}
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={s.vendorName} numberOfLines={1}>{item.vendor_name || item.vendor_id}</Text>
                <Text style={s.meta}>{item.user_name || "Anonymous"} • {new Date(item.created_at).toLocaleDateString()}</Text>
              </View>
              <View style={s.rating}>
                {[1, 2, 3, 4, 5].map((k) => (
                  <Ionicons key={k} name={k <= item.rating ? "star" : "star-outline"} size={11} color="#F59E0B" />
                ))}
              </View>
            </View>
            <Text style={s.comment}>{item.comment || "(no comment)"}</Text>
            <Pressable onPress={() => remove(item)} style={s.deleteRow}>
              <Ionicons name="trash" size={14} color="#DC2626" />
              <Text style={{ color: "#DC2626", fontSize: 12, fontWeight: "700" }}>Delete review</Text>
            </Pressable>
          </View>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  chipsRow: { flexDirection: "row", gap: 6, paddingHorizontal: spacing.lg, marginBottom: spacing.sm },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: "#fff", borderWidth: 1, borderColor: luxe.borderSoft },
  chipSel: { backgroundColor: luxe.rose, borderColor: luxe.rose },
  chipTxt: { fontSize: 12, fontWeight: "600", color: luxe.textHeading },
  card: {
    padding: 12, backgroundColor: "#fff",
    borderRadius: 14, borderWidth: 1, borderColor: luxe.borderSoft,
  },
  vendorLogo: { width: 32, height: 32, borderRadius: 8 },
  vendorName: { fontSize: 13, fontWeight: "700", color: luxe.textHeading },
  meta: { fontSize: 10, color: luxe.textMuted, marginTop: 1 },
  rating: { flexDirection: "row", gap: 1 },
  comment: { fontSize: 12, color: luxe.textHeading, marginTop: 8, lineHeight: 17 },
  deleteRow: {
    flexDirection: "row", alignItems: "center", gap: 6,
    marginTop: 10, alignSelf: "flex-start",
    paddingHorizontal: 10, paddingVertical: 6,
    backgroundColor: "#FEF2F2", borderRadius: 999,
  },
});
