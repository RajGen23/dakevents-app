// Admin — Events listing + manage (CRUD wrapper).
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

type Tier = { name: string; price: number; available: number };
type PublicEvent = {
  event_id: string;
  title: string;
  description?: string;
  date: string;
  time: string;
  venue: string;
  city: string;
  category: string;
  capacity: number;
  image?: string;
  tiers: Tier[];
  active: boolean;
};

export default function AdminEvents() {
  const router = useRouter();
  const [items, setItems] = useState<PublicEvent[]>([]);
  const [busy, setBusy] = useState(true);
  const [refresh, setRefresh] = useState(false);
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    try {
      const r = await apiFetch<{ items: PublicEvent[] }>("/admin/events");
      setItems(r.items || []);
    } finally {
      setBusy(false);
      setRefresh(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const toggleActive = async (id: string) => {
    try {
      await apiFetch(`/admin/events/${id}/toggle-active`, { method: "POST" });
      load();
    } catch (e: any) {
      Alert.alert("Erreur", e?.message || "toggle");
    }
  };

  const removeEvent = async (id: string, title: string) => {
    const ok = await new Promise<boolean>((resolve) =>
      Alert.alert(
        "Supprimer l'événement ?",
        title,
        [
          { text: "Annuler", style: "cancel", onPress: () => resolve(false) },
          { text: "Supprimer", style: "destructive", onPress: () => resolve(true) },
        ],
      ),
    );
    if (!ok) return;
    try {
      await apiFetch(`/admin/events/${id}`, { method: "DELETE" });
      load();
    } catch (e: any) {
      Alert.alert("Erreur", e?.message || "delete");
    }
  };

  const filtered = items.filter((e) => {
    if (!q) return true;
    const haystack = `${e.title} ${e.city} ${e.venue} ${e.category}`.toLowerCase();
    return haystack.includes(q.toLowerCase());
  });

  if (busy && items.length === 0) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={luxe.rose} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: luxe.bg }}>
      <AdminHeader
        title="Events"
        subtitle={`${items.length} events • ${items.filter((e) => e.active).length} active`}
        right={
          <Pressable
            onPress={() => router.push("/admin/event/new")}
            style={s.addBtn}
            testID="admin-add-event"
          >
            <Ionicons name="add" size={20} color="#fff" />
          </Pressable>
        }
      />
      <View style={s.searchWrap}>
        <Ionicons name="search" size={16} color={luxe.textMuted} />
        <TextInput
          placeholder="Search events, city, venue..."
          placeholderTextColor={luxe.textMuted}
          value={q}
          onChangeText={setQ}
          style={s.search}
        />
      </View>
      <FlatList
        data={filtered}
        keyExtractor={(e) => e.event_id}
        refreshControl={
          <RefreshControl tintColor={luxe.rose} refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} />
        }
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 80, gap: 10 }}
        ListEmptyComponent={<Text style={{ textAlign: "center", color: luxe.textMuted, marginTop: 40 }}>No events</Text>}
        renderItem={({ item }) => {
          const totalAvail = (item.tiers || []).reduce((a, t) => a + (t.available || 0), 0);
          const lowestPrice = Math.min(...(item.tiers || []).map((t) => t.price));
          return (
            <View style={[s.card, !item.active && { opacity: 0.55 }]}>
              <Pressable
                onPress={() => router.push(`/admin/event/${item.event_id}`)}
                style={{ flexDirection: "row", gap: 10, flex: 1 }}
              >
                {item.image ? (
                  <Image source={{ uri: item.image }} style={s.img} />
                ) : (
                  <View style={[s.img, { backgroundColor: luxe.blushWash, alignItems: "center", justifyContent: "center" }]}>
                    <Ionicons name="calendar" size={20} color={luxe.rose} />
                  </View>
                )}
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={s.title} numberOfLines={1}>{item.title}</Text>
                  <Text style={s.meta} numberOfLines={1}>
                    <Ionicons name="location" size={11} color={luxe.textMuted} /> {item.city} • {item.venue}
                  </Text>
                  <Text style={s.meta}>
                    {item.date} • {item.time} • {totalAvail} seats left
                  </Text>
                  <View style={s.badges}>
                    <Text style={s.catBadge}>{item.category}</Text>
                    <Text style={s.priceBadge}>{lowestPrice > 0 ? `From ${lowestPrice.toLocaleString()} F CFA` : "Free"}</Text>
                    {item.active ? <Text style={s.activeBadge}>Active</Text> : <Text style={s.inactiveBadge}>Hidden</Text>}
                  </View>
                </View>
              </Pressable>
              <View style={{ flexDirection: "row", gap: 6 }}>
                <Pressable onPress={() => toggleActive(item.event_id)} style={s.actionBtn} testID={`evt-toggle-${item.event_id}`}>
                  <Ionicons name={item.active ? "eye-off" : "eye"} size={16} color={luxe.rose} />
                </Pressable>
                <Pressable onPress={() => removeEvent(item.event_id, item.title)} style={s.actionBtn} testID={`evt-delete-${item.event_id}`}>
                  <Ionicons name="trash" size={16} color="#DC2626" />
                </Pressable>
              </View>
            </View>
          );
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  addBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: luxe.rose,
    alignItems: "center", justifyContent: "center",
  },
  searchWrap: {
    flexDirection: "row", alignItems: "center", gap: 8,
    marginHorizontal: spacing.lg, marginBottom: spacing.sm,
    paddingHorizontal: 12, paddingVertical: 10,
    backgroundColor: "#fff",
    borderRadius: 12, borderWidth: 1, borderColor: luxe.borderSoft,
  },
  search: { flex: 1, fontSize: 13, color: luxe.textHeading },
  card: {
    flexDirection: "row", alignItems: "center", gap: 8,
    padding: 10, backgroundColor: "#fff",
    borderRadius: 14, borderWidth: 1, borderColor: luxe.borderSoft,
  },
  img: { width: 72, height: 72, borderRadius: 10 },
  title: { fontSize: 14, fontWeight: "700", color: luxe.textHeading, marginBottom: 2 },
  meta: { fontSize: 11, color: luxe.textMuted, marginTop: 1 },
  badges: { flexDirection: "row", gap: 4, flexWrap: "wrap", marginTop: 6 },
  catBadge: { fontSize: 9, fontWeight: "700", color: "#fff", backgroundColor: luxe.rose, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999 },
  priceBadge: { fontSize: 9, fontWeight: "700", color: luxe.rose, backgroundColor: luxe.blushWash, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999 },
  activeBadge: { fontSize: 9, fontWeight: "700", color: "#fff", backgroundColor: "#22C55E", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999 },
  inactiveBadge: { fontSize: 9, fontWeight: "700", color: "#fff", backgroundColor: "#94A3B8", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999 },
  actionBtn: {
    width: 32, height: 32, borderRadius: 8,
    backgroundColor: luxe.blushWash, alignItems: "center", justifyContent: "center",
  },
});
