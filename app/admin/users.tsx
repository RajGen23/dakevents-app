// Admin Users — list with search, role change, block/unblock, delete.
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
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";

import { apiFetch, useAuth } from "@/src/auth";
import { luxe, spacing } from "@/src/theme";
import { AdminHeader } from "@/src/admin/AdminHeader";

type User = {
  user_id: string;
  email: string;
  name?: string;
  picture?: string;
  phone?: string;
  role: "user" | "vendor" | "admin";
  blocked?: boolean;
  created_at?: string;
};

const ROLES: User["role"][] = ["user", "vendor", "admin"];

export default function AdminUsers() {
  const { user: me } = useAuth();
  const [items, setItems] = useState<User[]>([]);
  const [busy, setBusy] = useState(true);
  const [refresh, setRefresh] = useState(false);
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState<"" | User["role"]>("");

  const load = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (q) params.set("q", q);
      if (roleFilter) params.set("role", roleFilter);
      const r = await apiFetch<{ items: User[] }>(`/admin/users${params.toString() ? `?${params}` : ""}`);
      setItems(r.items || []);
    } finally {
      setBusy(false);
      setRefresh(false);
    }
  }, [q, roleFilter]);

  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const updateUser = async (u: User, patch: Partial<User>) => {
    try {
      await apiFetch(`/admin/users/${u.user_id}`, { method: "PUT", body: JSON.stringify(patch) });
      load();
    } catch (e: any) {
      Alert.alert("Erreur", e?.message || "update");
    }
  };

  const changeRole = (u: User) => {
    const next = ROLES[(ROLES.indexOf(u.role) + 1) % ROLES.length];
    Alert.alert(
      "Changer le rôle",
      `${u.email}\n\n${u.role} → ${next}`,
      [
        { text: "Annuler", style: "cancel" },
        { text: "Confirmer", onPress: () => updateUser(u, { role: next }) },
      ],
    );
  };

  const toggleBlock = (u: User) => {
    updateUser(u, { blocked: !u.blocked });
  };

  const removeUser = (u: User) => {
    Alert.alert(
      "Supprimer l'utilisateur ?",
      u.email,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            try {
              await apiFetch(`/admin/users/${u.user_id}`, { method: "DELETE" });
              load();
            } catch (e: any) {
              Alert.alert("Erreur", e?.message || "delete");
            }
          },
        },
      ],
    );
  };

  const filterChips = useMemo(
    () => [
      { v: "", label: "All" },
      { v: "user", label: "Users" },
      { v: "vendor", label: "Vendors" },
      { v: "admin", label: "Admins" },
    ] as { v: "" | User["role"]; label: string }[],
    [],
  );

  if (busy && items.length === 0) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={luxe.rose} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: luxe.bg }}>
      <AdminHeader title="Users" subtitle={`${items.length} users`} />
      <View style={s.searchWrap}>
        <Ionicons name="search" size={16} color={luxe.textMuted} />
        <TextInput
          placeholder="Search by email, name, phone"
          placeholderTextColor={luxe.textMuted}
          value={q}
          onChangeText={setQ}
          onSubmitEditing={() => load()}
          style={s.search}
        />
      </View>
      <View style={s.chipsRow}>
        {filterChips.map((c) => {
          const sel = roleFilter === c.v;
          return (
            <Pressable key={c.v || "all"} onPress={() => setRoleFilter(c.v)} style={[s.chip, sel && s.chipSel]}>
              <Text style={[s.chipTxt, sel && { color: "#fff" }]}>{c.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <FlatList
        data={items}
        keyExtractor={(u) => u.user_id}
        refreshControl={
          <RefreshControl tintColor={luxe.rose} refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} />
        }
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 80, gap: 10 }}
        ListEmptyComponent={<Text style={{ textAlign: "center", color: luxe.textMuted, marginTop: 40 }}>No users</Text>}
        renderItem={({ item }) => {
          const isMe = me?.user_id === item.user_id;
          return (
            <View style={[s.card, item.blocked && { borderColor: "#DC2626", backgroundColor: "#FEF2F2" }]}>
              {item.picture ? (
                <Image source={{ uri: item.picture }} style={s.avatar} />
              ) : (
                <View style={[s.avatar, { backgroundColor: luxe.blushWash, alignItems: "center", justifyContent: "center" }]}>
                  <Ionicons name="person" size={18} color={luxe.rose} />
                </View>
              )}
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <Text style={s.name} numberOfLines={1}>{item.name || item.email.split("@")[0]}</Text>
                  <Text style={[s.roleBadge, roleColor(item.role)]}>{item.role}</Text>
                  {item.blocked ? <Text style={s.blockedBadge}>Blocked</Text> : null}
                  {isMe ? <Text style={s.meBadge}>You</Text> : null}
                </View>
                <Text style={s.email} numberOfLines={1}>{item.email}</Text>
                {item.phone ? <Text style={s.meta}>{item.phone}</Text> : null}
              </View>
              <View style={{ flexDirection: "row", gap: 6 }}>
                <Pressable onPress={() => changeRole(item)} disabled={isMe} style={[s.actionBtn, isMe && { opacity: 0.4 }]}>
                  <Ionicons name="swap-horizontal" size={16} color={luxe.rose} />
                </Pressable>
                <Pressable onPress={() => toggleBlock(item)} disabled={isMe} style={[s.actionBtn, isMe && { opacity: 0.4 }]}>
                  <Ionicons name={item.blocked ? "lock-open" : "lock-closed"} size={16} color={item.blocked ? "#22C55E" : "#F59E0B"} />
                </Pressable>
                <Pressable onPress={() => removeUser(item)} disabled={isMe} style={[s.actionBtn, isMe && { opacity: 0.4 }]}>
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

function roleColor(role: User["role"]) {
  if (role === "admin") return { backgroundColor: "#7C3AED", color: "#fff" };
  if (role === "vendor") return { backgroundColor: "#0EA5E9", color: "#fff" };
  return { backgroundColor: luxe.blushWash, color: luxe.rose };
}

const s = StyleSheet.create({
  searchWrap: {
    flexDirection: "row", alignItems: "center", gap: 8,
    marginHorizontal: spacing.lg, marginBottom: spacing.sm,
    paddingHorizontal: 12, paddingVertical: 10,
    backgroundColor: "#fff",
    borderRadius: 12, borderWidth: 1, borderColor: luxe.borderSoft,
  },
  search: { flex: 1, fontSize: 13, color: luxe.textHeading },
  chipsRow: { flexDirection: "row", gap: 6, paddingHorizontal: spacing.lg, marginBottom: spacing.sm },
  chip: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999,
    backgroundColor: "#fff", borderWidth: 1, borderColor: luxe.borderSoft,
  },
  chipSel: { backgroundColor: luxe.rose, borderColor: luxe.rose },
  chipTxt: { fontSize: 12, fontWeight: "600", color: luxe.textHeading },
  card: {
    flexDirection: "row", alignItems: "center", gap: 10,
    padding: 10, backgroundColor: "#fff",
    borderRadius: 14, borderWidth: 1, borderColor: luxe.borderSoft,
  },
  avatar: { width: 44, height: 44, borderRadius: 22 },
  name: { fontSize: 14, fontWeight: "700", color: luxe.textHeading },
  email: { fontSize: 11, color: luxe.textMuted, marginTop: 2 },
  meta: { fontSize: 11, color: luxe.textMuted },
  roleBadge: { fontSize: 9, fontWeight: "700", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999, overflow: "hidden" },
  blockedBadge: { fontSize: 9, fontWeight: "700", color: "#fff", backgroundColor: "#DC2626", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999, overflow: "hidden" },
  meBadge: { fontSize: 9, fontWeight: "700", color: "#22C55E", backgroundColor: "#DCFCE7", paddingHorizontal: 6, paddingVertical: 2, borderRadius: 999, overflow: "hidden" },
  actionBtn: {
    width: 32, height: 32, borderRadius: 8,
    backgroundColor: luxe.blushWash, alignItems: "center", justifyContent: "center",
  },
});
