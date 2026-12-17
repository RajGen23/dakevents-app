// Admin Vendors list — search, filters, status toggles, edit/delete.
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";

import { apiFetch } from "@/src/auth";
import { luxe, spacing } from "@/src/theme";
import { AdminHeader } from "@/src/admin/AdminHeader";

type Vendor = {
  vendor_id: string;
  name: string;
  category: string;
  city?: string;
  country?: string;
  logo?: string;
  cover?: string;
  active?: boolean;
  featured?: boolean;
  premium?: boolean;
  approved?: boolean;
  starting_price?: number;
  rating?: number;
};

type Category = { key: string; en: string; fr: string };

export default function AdminVendors() {
  const router = useRouter();
  const params = useLocalSearchParams<{ category?: string }>();
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [cats, setCats] = useState<Category[]>([]);
  const [q, setQ] = useState("");
  const [activeCat, setActiveCat] = useState<string | undefined>(params.category);
  const [filter, setFilter] = useState<"all" | "featured" | "premium" | "inactive">("all");
  const [busy, setBusy] = useState(true);

  const load = useCallback(async () => {
    setBusy(true);
    const search = new URLSearchParams();
    if (q.trim()) search.append("q", q.trim());
    if (activeCat) search.append("category", activeCat);
    if (filter === "featured") search.append("featured", "true");
    if (filter === "inactive") search.append("active", "false");
    try {
      const r = await apiFetch<{ items: Vendor[] }>(
        `/admin/vendors${search.toString() ? "?" + search.toString() : ""}`,
      );
      let items = r.items || [];
      if (filter === "premium") items = items.filter((v) => v.premium);
      setVendors(items);
    } finally {
      setBusy(false);
    }
  }, [q, activeCat, filter]);

  useEffect(() => {
    apiFetch<{ items: Category[] }>("/admin/categories").then((r) => setCats(r.items || []));
  }, []);
  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const toggleFlag = async (v: Vendor, flag: "active" | "featured" | "premium" | "approved") => {
    try {
      await apiFetch(`/admin/vendors/${v.vendor_id}/toggle/${flag}`, { method: "POST" });
      load();
    } catch (e: any) {
      Alert.alert("Error", String(e?.message || e));
    }
  };

  const remove = (v: Vendor) => {
    Alert.alert(`Delete “${v.name}”?`, "This also removes their services and products.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete", style: "destructive",
        onPress: async () => {
          await apiFetch(`/admin/vendors/${v.vendor_id}`, { method: "DELETE" });
          load();
        },
      },
    ]);
  };

  return (
    <>
      <AdminHeader
        title="Vendors"
        subtitle={`${vendors.length} • ${activeCat ? cats.find((c) => c.key === activeCat)?.en || activeCat : "All"}`}
        right={
          <Pressable
            onPress={() => router.push(activeCat ? `/admin/vendor/new?category=${activeCat}` : "/admin/vendor/new")}
            style={s.addBtn}
            testID="add-vendor-btn"
          >
            <Ionicons name="add" size={18} color="#fff" />
          </Pressable>
        }
      />

      {/* search */}
      <View style={s.searchWrap}>
        <Ionicons name="search" size={16} color={luxe.textMuted} />
        <TextInput
          value={q}
          onChangeText={setQ}
          onSubmitEditing={load}
          returnKeyType="search"
          placeholder="Search vendors…"
          placeholderTextColor={luxe.textMuted}
          style={{ flex: 1, color: luxe.textHeading, fontSize: 14, paddingVertical: 0 }}
          testID="vendor-search"
        />
        {q ? (
          <Pressable onPress={() => { setQ(""); }} hitSlop={8}>
            <Ionicons name="close-circle" size={16} color={luxe.textMuted} />
          </Pressable>
        ) : null}
      </View>

      {/* category chips */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: 6, paddingBottom: 8 }}>
        <Pressable onPress={() => setActiveCat(undefined)} style={[s.chip, !activeCat && s.chipActive]}>
          <Text style={[s.chipTxt, !activeCat && { color: "#fff" }]}>All</Text>
        </Pressable>
        {cats.map((c) => (
          <Pressable key={c.key} onPress={() => setActiveCat(c.key)} style={[s.chip, activeCat === c.key && s.chipActive]}>
            <Text style={[s.chipTxt, activeCat === c.key && { color: "#fff" }]} numberOfLines={1}>{c.en}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* filters */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: 6, paddingBottom: spacing.md }}>
        {([
          ["all", "All"], ["featured", "★ Featured"], ["premium", "◆ Premium"], ["inactive", "Hidden"],
        ] as const).map(([k, label]) => (
          <Pressable key={k} onPress={() => setFilter(k)} style={[s.chip, filter === k && s.chipActive]}>
            <Text style={[s.chipTxt, filter === k && { color: "#fff" }]}>{label}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {busy ? (
        <ActivityIndicator color={luxe.rose} style={{ marginTop: 40 }} />
      ) : vendors.length === 0 ? (
        <View style={{ alignItems: "center", padding: spacing.xl, marginTop: 40 }}>
          <Ionicons name="storefront-outline" size={36} color={luxe.textMuted} />
          <Text style={{ marginTop: 10, color: luxe.textMuted }}>No vendors found.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 60, gap: 10 }}>
          {vendors.map((v) => (
            <Pressable
              key={v.vendor_id}
              style={s.row}
              onPress={() => router.push(`/admin/vendor/${v.vendor_id}`)}
              testID={`vendor-row-${v.vendor_id}`}
            >
              <View style={s.thumb}>
                {v.logo || v.cover ? (
                  <Image source={{ uri: v.logo || v.cover }} style={{ width: "100%", height: "100%" }} />
                ) : (
                  <Ionicons name="storefront" size={22} color={luxe.rose} />
                )}
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <Text style={s.rowTitle} numberOfLines={1}>{v.name}</Text>
                  {v.featured ? <Text style={s.badgeFeat}>★</Text> : null}
                  {v.premium ? <Text style={s.badgePrem}>◆</Text> : null}
                </View>
                <Text style={s.rowSub} numberOfLines={1}>
                  {v.category}{v.city ? ` • ${v.city}` : ""}
                </Text>
                <View style={{ flexDirection: "row", gap: 6, marginTop: 6 }}>
                  <Toggle on={!!v.active} onPress={() => toggleFlag(v, "active")} label={v.active ? "Active" : "Hidden"} />
                  <Toggle on={!!v.featured} onPress={() => toggleFlag(v, "featured")} label="Feat." />
                  <Toggle on={!!v.premium} onPress={() => toggleFlag(v, "premium")} label="Prem." />
                </View>
              </View>
              <Pressable onPress={() => remove(v)} hitSlop={8} style={{ padding: 6 }}>
                <Ionicons name="trash-outline" size={18} color="#DC2626" />
              </Pressable>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </>
  );
}

function Toggle({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={(e) => { e.stopPropagation?.(); onPress(); }}
      style={{
        paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999,
        backgroundColor: on ? luxe.rose + "22" : "#F3F4F6",
      }}
      hitSlop={4}
    >
      <Text style={{ fontSize: 9, fontWeight: "700", color: on ? luxe.rose : luxe.textMuted }}>
        {label}
      </Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  addBtn: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: luxe.rose,
    alignItems: "center", justifyContent: "center",
  },
  searchWrap: {
    marginHorizontal: spacing.lg, marginBottom: spacing.md,
    flexDirection: "row", alignItems: "center", gap: 8,
    backgroundColor: "#fff", borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10,
    borderWidth: 1, borderColor: luxe.borderSoft,
  },
  chip: {
    paddingHorizontal: 12, paddingVertical: 6,
    borderRadius: 999, backgroundColor: "#fff",
    borderWidth: 1, borderColor: luxe.borderSoft,
    maxWidth: 160,
  },
  chipActive: { backgroundColor: luxe.rose, borderColor: luxe.rose },
  chipTxt: { fontSize: 11, fontWeight: "600", color: luxe.textHeading },
  row: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: "#fff", borderRadius: 14, padding: 10,
    borderWidth: 1, borderColor: luxe.borderSoft,
  },
  thumb: {
    width: 54, height: 54, borderRadius: 12, overflow: "hidden",
    backgroundColor: luxe.blushWash,
    alignItems: "center", justifyContent: "center",
  },
  rowTitle: { fontSize: 14, fontWeight: "700", color: luxe.textHeading, flexShrink: 1 },
  rowSub: { fontSize: 11, color: luxe.textMuted, marginTop: 2 },
  badgeFeat: { color: luxe.goldSoft, fontSize: 14 },
  badgePrem: { color: "#7C3AED", fontSize: 14 },
});
