// Admin Invitation Templates — unified view of builtin + custom designs.
// Admins can: (a) hide/show any builtin, (b) edit/delete custom templates.
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";

import { apiFetch } from "@/src/auth";
import { luxe, spacing } from "@/src/theme";
import { AdminHeader } from "@/src/admin/AdminHeader";
import { CATEGORY_META, TEMPLATES, type InvitationTemplate, type TemplateCategory } from "@/src/data/templates";

type Row = InvitationTemplate & { source: "builtin" | "custom"; disabled?: boolean; active?: boolean };

export default function AdminTemplates() {
  const router = useRouter();
  const [customs, setCustoms] = useState<InvitationTemplate[]>([]);
  const [disabledBuiltins, setDisabledBuiltins] = useState<string[]>([]);
  const [busy, setBusy] = useState(true);
  const [refresh, setRefresh] = useState(false);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<"" | TemplateCategory>("");

  const load = useCallback(async () => {
    try {
      const [c, o] = await Promise.all([
        apiFetch<{ items: InvitationTemplate[] }>("/admin/templates/custom"),
        apiFetch<{ disabled_ids: string[] }>("/admin/templates/overrides"),
      ]);
      setCustoms(c.items || []);
      setDisabledBuiltins(o.disabled_ids || []);
    } finally {
      setBusy(false);
      setRefresh(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const rows: Row[] = useMemo(() => {
    const disabled = new Set(disabledBuiltins);
    const builtinRows: Row[] = TEMPLATES.map((t) => ({ ...t, source: "builtin" as const, disabled: disabled.has(t.id) }));
    const customRows: Row[] = customs.map((t) => ({ ...t, source: "custom" as const, active: (t as any).active !== false }));
    let merged: Row[] = [...customRows, ...builtinRows];
    if (cat) merged = merged.filter((r) => r.category === cat);
    if (q) {
      const ql = q.toLowerCase();
      merged = merged.filter((r) => `${r.name_fr} ${r.name_en} ${r.id}`.toLowerCase().includes(ql));
    }
    return merged;
  }, [customs, disabledBuiltins, q, cat]);

  const toggleBuiltin = async (template_id: string, makeDisabled: boolean) => {
    const next = makeDisabled
      ? Array.from(new Set([...disabledBuiltins, template_id]))
      : disabledBuiltins.filter((id) => id !== template_id);
    setDisabledBuiltins(next); // optimistic
    try {
      await apiFetch("/admin/templates/overrides", {
        method: "PUT",
        body: JSON.stringify({ disabled_ids: next }),
      });
    } catch (e: any) {
      Alert.alert("Erreur", e?.message || "update");
      load();
    }
  };

  const toggleCustom = async (t: Row) => {
    try {
      await apiFetch(`/admin/templates/custom/${t.id}`, {
        method: "PUT",
        body: JSON.stringify({ active: !(t.active ?? true) }),
      });
      load();
    } catch (e: any) {
      Alert.alert("Erreur", e?.message || "toggle");
    }
  };

  const removeCustom = (t: Row) => {
    Alert.alert(
      "Supprimer ce modèle ?",
      t.name_fr,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            try {
              await apiFetch(`/admin/templates/custom/${t.id}`, { method: "DELETE" });
              load();
            } catch (e: any) {
              Alert.alert("Erreur", e?.message || "delete");
            }
          },
        },
      ],
    );
  };

  const catChips = [{ v: "", label: "All" }, ...Object.entries(CATEGORY_META).map(([key, m]) => ({ v: key, label: m.en }))];

  if (busy && customs.length === 0 && disabledBuiltins.length === 0) {
    return <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={luxe.rose} /></View>;
  }

  return (
    <View style={{ flex: 1, backgroundColor: luxe.bg }}>
      <AdminHeader
        title="Templates"
        subtitle={`${TEMPLATES.length} builtin • ${customs.length} custom • ${disabledBuiltins.length} hidden`}
        right={
          <Pressable onPress={() => router.push("/admin/template/new")} style={s.addBtn} testID="adm-tpl-new">
            <Ionicons name="add" size={20} color="#fff" />
          </Pressable>
        }
      />
      <View style={s.searchWrap}>
        <Ionicons name="search" size={16} color={luxe.textMuted} />
        <TextInput
          placeholder="Search by name or id"
          placeholderTextColor={luxe.textMuted}
          value={q}
          onChangeText={setQ}
          style={s.search}
        />
      </View>
      <FlatList
        horizontal
        showsHorizontalScrollIndicator={false}
        data={catChips}
        keyExtractor={(c) => c.v || "all"}
        contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: 6 }}
        style={{ maxHeight: 40 }}
        renderItem={({ item: c }) => {
          const sel = cat === c.v;
          return (
            <Pressable onPress={() => setCat(c.v as any)} style={[s.chip, sel && s.chipSel]}>
              <Text style={[s.chipTxt, sel && { color: "#fff" }]}>{c.label}</Text>
            </Pressable>
          );
        }}
      />
      <FlatList
        data={rows}
        keyExtractor={(r) => `${r.source}:${r.id}`}
        refreshControl={<RefreshControl tintColor={luxe.rose} refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} />}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 80, gap: 10 }}
        ListEmptyComponent={<Text style={{ textAlign: "center", color: luxe.textMuted, marginTop: 40 }}>No templates</Text>}
        renderItem={({ item }) => {
          const isCustom = item.source === "custom";
          const visible = isCustom ? (item.active ?? true) : !item.disabled;
          return (
            <View style={[s.card, !visible && { opacity: 0.5 }]}>
              <Image source={{ uri: item.thumbnail }} style={s.thumb} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
                  <Text style={s.title} numberOfLines={1}>{item.name_fr}</Text>
                  {isCustom ? <Text style={s.customBadge}>Custom</Text> : <Text style={s.builtinBadge}>Builtin</Text>}
                  {item.is_premium ? <Text style={s.premBadge}>Premium</Text> : null}
                </View>
                <Text style={s.meta}>{CATEGORY_META[item.category]?.en || item.category} • {item.id}</Text>
              </View>
              <View style={{ flexDirection: "column", alignItems: "center", gap: 4 }}>
                <Switch
                  value={visible}
                  onValueChange={(v) => isCustom ? toggleCustom(item) : toggleBuiltin(item.id, !v)}
                  testID={`tpl-switch-${item.id}`}
                />
                {isCustom ? (
                  <View style={{ flexDirection: "row", gap: 4 }}>
                    <Pressable onPress={() => router.push(`/admin/template/${item.id}`)} style={s.actionBtn}>
                      <Ionicons name="create" size={14} color={luxe.rose} />
                    </Pressable>
                    <Pressable onPress={() => removeCustom(item)} style={s.actionBtn}>
                      <Ionicons name="trash" size={14} color="#DC2626" />
                    </Pressable>
                  </View>
                ) : null}
              </View>
            </View>
          );
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  addBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: luxe.rose, alignItems: "center", justifyContent: "center" },
  searchWrap: { flexDirection: "row", alignItems: "center", gap: 8, marginHorizontal: spacing.lg, marginBottom: spacing.sm, paddingHorizontal: 12, paddingVertical: 10, backgroundColor: "#fff", borderRadius: 12, borderWidth: 1, borderColor: luxe.borderSoft },
  search: { flex: 1, fontSize: 13, color: luxe.textHeading },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: "#fff", borderWidth: 1, borderColor: luxe.borderSoft, height: 32 },
  chipSel: { backgroundColor: luxe.rose, borderColor: luxe.rose },
  chipTxt: { fontSize: 11, fontWeight: "600", color: luxe.textHeading },
  card: { flexDirection: "row", alignItems: "center", gap: 10, padding: 10, backgroundColor: "#fff", borderRadius: 14, borderWidth: 1, borderColor: luxe.borderSoft },
  thumb: { width: 56, height: 72, borderRadius: 8, backgroundColor: luxe.blushWash },
  title: { fontSize: 13, fontWeight: "700", color: luxe.textHeading, flex: 1 },
  meta: { fontSize: 10, color: luxe.textMuted, marginTop: 2 },
  customBadge: { fontSize: 8, fontWeight: "800", color: "#fff", backgroundColor: "#0EA5E9", paddingHorizontal: 5, paddingVertical: 2, borderRadius: 999, overflow: "hidden" },
  builtinBadge: { fontSize: 8, fontWeight: "800", color: luxe.textMuted, backgroundColor: "#F1F5F9", paddingHorizontal: 5, paddingVertical: 2, borderRadius: 999, overflow: "hidden" },
  premBadge: { fontSize: 8, fontWeight: "800", color: "#fff", backgroundColor: "#A347B5", paddingHorizontal: 5, paddingVertical: 2, borderRadius: 999, overflow: "hidden" },
  actionBtn: { width: 26, height: 26, borderRadius: 6, backgroundColor: luxe.blushWash, alignItems: "center", justifyContent: "center" },
});
