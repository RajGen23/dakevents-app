// Admin Tickets — reservations dashboard (sales, revenue, by event).
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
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

type Ticket = {
  ticket_id: string;
  event_id: string;
  event_title: string;
  event_date: string;
  event_city: string;
  user_id: string;
  buyer_email?: string;
  buyer_name?: string;
  tier_name: string;
  quantity: number;
  total: number;
  payment_status: "paid" | "pending" | "refunded" | "cancelled";
  payment_provider?: string;
  created_at: string;
  qr_code?: string;
};

const STATUS_FILTERS: { v: "" | Ticket["payment_status"]; label: string }[] = [
  { v: "", label: "All" },
  { v: "paid", label: "Paid" },
  { v: "pending", label: "Pending" },
  { v: "refunded", label: "Refunded" },
  { v: "cancelled", label: "Cancelled" },
];

export default function AdminTickets() {
  const [items, setItems] = useState<Ticket[]>([]);
  const [revenue, setRevenue] = useState(0);
  const [busy, setBusy] = useState(true);
  const [refresh, setRefresh] = useState(false);
  const [status, setStatus] = useState<"" | Ticket["payment_status"]>("");

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (status) params.set("status", status);
      const r = await apiFetch<{ items: Ticket[]; revenue: number; count: number }>(`/admin/tickets${params.toString() ? `?${params}` : ""}`);
      setItems(r.items || []);
      setRevenue(r.revenue || 0);
    } finally {
      setBusy(false);
      setRefresh(false);
    }
  }, [status]);

  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const byEvent = useMemo(() => {
    const m: Record<string, { title: string; qty: number; revenue: number }> = {};
    for (const t of items) {
      const cur = m[t.event_id] || { title: t.event_title, qty: 0, revenue: 0 };
      cur.qty += t.quantity || 0;
      if (t.payment_status === "paid") cur.revenue += t.total || 0;
      m[t.event_id] = cur;
    }
    return Object.entries(m).sort((a, b) => b[1].revenue - a[1].revenue).slice(0, 5);
  }, [items]);

  const refund = (t: Ticket) => {
    Alert.alert(
      "Marquer comme remboursé ?",
      `${t.event_title} • ${t.quantity}x ${t.tier_name}`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Rembourser",
          onPress: async () => {
            try {
              await apiFetch(`/admin/tickets/${t.ticket_id}`, {
                method: "PUT",
                body: JSON.stringify({ payment_status: "refunded" }),
              });
              load();
            } catch (e: any) {
              Alert.alert("Erreur", e?.message || "refund");
            }
          },
        },
      ],
    );
  };

  if (busy && items.length === 0) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={luxe.rose} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: luxe.bg }}>
      <AdminHeader title="Tickets" subtitle={`${items.length} reservations • ${revenue.toLocaleString()} F CFA revenue`} />
      <View style={s.chipsRow}>
        {STATUS_FILTERS.map((c) => {
          const sel = status === c.v;
          return (
            <Pressable key={c.v || "all"} onPress={() => setStatus(c.v)} style={[s.chip, sel && s.chipSel]}>
              <Text style={[s.chipTxt, sel && { color: "#fff" }]}>{c.label}</Text>
            </Pressable>
          );
        })}
      </View>
      {byEvent.length > 0 ? (
        <View style={s.topEvents}>
          <Text style={s.topTitle}>Top events</Text>
          {byEvent.map(([eid, agg]) => (
            <View key={eid} style={s.topRow}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={s.topName} numberOfLines={1}>{agg.title}</Text>
                <Text style={s.topMeta}>{agg.qty} tickets • {agg.revenue.toLocaleString()} F CFA</Text>
              </View>
            </View>
          ))}
        </View>
      ) : null}
      <FlatList
        data={items}
        keyExtractor={(t) => t.ticket_id}
        refreshControl={<RefreshControl tintColor={luxe.rose} refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} />}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 80, gap: 10 }}
        ListEmptyComponent={<Text style={{ textAlign: "center", color: luxe.textMuted, marginTop: 40 }}>No tickets</Text>}
        renderItem={({ item }) => (
          <View style={s.card}>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={s.title} numberOfLines={1}>{item.event_title}</Text>
              <Text style={s.meta} numberOfLines={1}>{item.event_date} • {item.event_city}</Text>
              <Text style={s.meta} numberOfLines={1}>{item.buyer_email || item.user_id}</Text>
              <View style={s.badges}>
                <Text style={s.tierBadge}>{item.quantity}x {item.tier_name}</Text>
                <Text style={s.totalBadge}>{(item.total || 0).toLocaleString()} F CFA</Text>
                <Text style={[s.statusBadge, statusColor(item.payment_status)]}>{item.payment_status}</Text>
              </View>
            </View>
            {item.payment_status === "paid" ? (
              <Pressable onPress={() => refund(item)} style={s.actionBtn} testID={`tkt-refund-${item.ticket_id}`}>
                <Ionicons name="return-up-back" size={16} color={luxe.rose} />
              </Pressable>
            ) : null}
          </View>
        )}
      />
    </View>
  );
}

function statusColor(st: Ticket["payment_status"]) {
  if (st === "paid") return { backgroundColor: "#22C55E", color: "#fff" };
  if (st === "pending") return { backgroundColor: "#F59E0B", color: "#fff" };
  if (st === "refunded") return { backgroundColor: "#94A3B8", color: "#fff" };
  return { backgroundColor: "#DC2626", color: "#fff" };
}

const s = StyleSheet.create({
  chipsRow: { flexDirection: "row", gap: 6, paddingHorizontal: spacing.lg, marginBottom: spacing.sm, flexWrap: "wrap" },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: "#fff", borderWidth: 1, borderColor: luxe.borderSoft },
  chipSel: { backgroundColor: luxe.rose, borderColor: luxe.rose },
  chipTxt: { fontSize: 12, fontWeight: "600", color: luxe.textHeading },
  topEvents: { marginHorizontal: spacing.lg, marginBottom: spacing.sm, padding: 12, backgroundColor: "#fff", borderRadius: 14, borderWidth: 1, borderColor: luxe.borderSoft },
  topTitle: { fontSize: 11, fontWeight: "700", color: luxe.textHeading, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.4 },
  topRow: { flexDirection: "row", paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: luxe.borderSoft },
  topName: { fontSize: 12, fontWeight: "700", color: luxe.textHeading },
  topMeta: { fontSize: 10, color: luxe.textMuted, marginTop: 1 },
  card: { flexDirection: "row", alignItems: "center", gap: 8, padding: 12, backgroundColor: "#fff", borderRadius: 14, borderWidth: 1, borderColor: luxe.borderSoft },
  title: { fontSize: 13, fontWeight: "700", color: luxe.textHeading },
  meta: { fontSize: 11, color: luxe.textMuted, marginTop: 1 },
  badges: { flexDirection: "row", flexWrap: "wrap", gap: 4, marginTop: 6 },
  tierBadge: { fontSize: 9, fontWeight: "700", color: luxe.rose, backgroundColor: luxe.blushWash, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999 },
  totalBadge: { fontSize: 9, fontWeight: "700", color: luxe.textHeading, backgroundColor: "#F1F5F9", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999 },
  statusBadge: { fontSize: 9, fontWeight: "700", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999, overflow: "hidden" },
  actionBtn: { width: 32, height: 32, borderRadius: 8, backgroundColor: luxe.blushWash, alignItems: "center", justifyContent: "center" },
});
