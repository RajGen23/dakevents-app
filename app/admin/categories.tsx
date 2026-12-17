// Admin Categories — grid view of all categories with counts + CRUD.
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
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

type Cat = {
  category_id: string;
  key: string;
  en: string;
  fr: string;
  icon: string;
  image: string;
  order: number;
  active: boolean;
  total_vendors: number;
  active_vendors: number;
};

export default function AdminCategories() {
  const router = useRouter();
  const [cats, setCats] = useState<Cat[]>([]);
  const [busy, setBusy] = useState(true);
  const [editing, setEditing] = useState<Partial<Cat> | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await apiFetch<{ items: Cat[] }>("/admin/categories");
      setCats(r.items || []);
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const save = async () => {
    if (!editing) return;
    if (!editing.en || !editing.key) {
      Alert.alert("Required", "Key and English name are required");
      return;
    }
    try {
      if (editing.category_id) {
        await apiFetch(`/admin/categories/${editing.category_id}`, {
          method: "PUT",
          body: JSON.stringify(editing),
        });
      } else {
        await apiFetch("/admin/categories", {
          method: "POST",
          body: JSON.stringify(editing),
        });
      }
      setEditing(null);
      load();
    } catch (e: any) {
      Alert.alert("Error", String(e?.message || e));
    }
  };

  const remove = async (id: string) => {
    Alert.alert("Delete category?", "Vendors in this category will keep working but the category card disappears.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete", style: "destructive",
        onPress: async () => {
          await apiFetch(`/admin/categories/${id}`, { method: "DELETE" });
          load();
        },
      },
    ]);
  };

  return (
    <>
      <AdminHeader
        title="Categories"
        subtitle={`${cats.length} total`}
        right={
          <Pressable
            onPress={() => setEditing({ active: true, icon: "apps", order: cats.length })}
            style={s.addBtn}
            testID="add-category-btn"
          >
            <Ionicons name="add" size={18} color="#fff" />
          </Pressable>
        }
      />

      {busy ? (
        <ActivityIndicator color={luxe.rose} style={{ marginTop: 40 }} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 60 }}>
          <View style={s.grid}>
            {cats.map((c) => (
              <View key={c.category_id} style={s.card}>
                <View style={s.imgWrap}>
                  {c.image ? (
                    <Image source={{ uri: c.image }} style={{ width: "100%", height: "100%" }} />
                  ) : (
                    <View style={[s.imgWrap, { backgroundColor: luxe.blushWash, alignItems: "center", justifyContent: "center" }]}>
                      <Ionicons name={c.icon as any} size={28} color={luxe.rose} />
                    </View>
                  )}
                  {!c.active ? (
                    <View style={s.inactiveBadge}><Text style={s.inactiveTxt}>HIDDEN</Text></View>
                  ) : null}
                </View>
                <View style={{ padding: 12 }}>
                  <Text style={s.catName} numberOfLines={1}>{c.en}</Text>
                  <Text style={s.catFr} numberOfLines={1}>{c.fr}</Text>
                  <View style={s.countsRow}>
                    <View style={s.countPill}>
                      <Text style={s.countNum}>{c.total_vendors}</Text>
                      <Text style={s.countLbl}>vendors</Text>
                    </View>
                    <View style={[s.countPill, { backgroundColor: "#E8F5E9" }]}>
                      <Text style={[s.countNum, { color: "#16A34A" }]}>{c.active_vendors}</Text>
                      <Text style={s.countLbl}>active</Text>
                    </View>
                  </View>
                  <View style={s.actionsRow}>
                    <Pressable
                      style={[s.actionBtn, { backgroundColor: luxe.rose }]}
                      onPress={() => router.push(`/admin/vendor/new?category=${c.key}`)}
                      testID={`cat-add-vendor-${c.key}`}
                    >
                      <Ionicons name="add" size={12} color="#fff" />
                      <Text style={[s.actionTxt, { color: "#fff" }]}>Vendor</Text>
                    </Pressable>
                    <Pressable
                      style={s.actionBtn}
                      onPress={() => router.push(`/admin/vendors?category=${c.key}`)}
                    >
                      <Ionicons name="eye-outline" size={12} color={luxe.textHeading} />
                      <Text style={s.actionTxt}>View</Text>
                    </Pressable>
                  </View>
                  <View style={s.actionsRow}>
                    <Pressable style={s.actionBtn} onPress={() => setEditing(c)}>
                      <Ionicons name="pencil-outline" size={12} color={luxe.textHeading} />
                      <Text style={s.actionTxt}>Edit</Text>
                    </Pressable>
                    <Pressable style={s.actionBtn} onPress={() => remove(c.category_id)}>
                      <Ionicons name="trash-outline" size={12} color="#DC2626" />
                      <Text style={[s.actionTxt, { color: "#DC2626" }]}>Delete</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
      )}

      {/* edit / create modal */}
      <Modal
        visible={!!editing}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setEditing(null)}
      >
        <View style={{ flex: 1, backgroundColor: luxe.bg, padding: spacing.lg, paddingTop: spacing.xl }}>
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: spacing.lg }}>
            <Text style={{ flex: 1, fontSize: 20, fontWeight: "700" }}>
              {editing?.category_id ? "Edit Category" : "New Category"}
            </Text>
            <Pressable onPress={() => setEditing(null)}>
              <Ionicons name="close" size={24} color={luxe.textHeading} />
            </Pressable>
          </View>
          <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 40 }}>
            <Field label="Key (e.g. photography)" value={editing?.key || ""} onChange={(v) => setEditing({ ...editing!, key: v })} disabled={!!editing?.category_id} />
            <Field label="English name" value={editing?.en || ""} onChange={(v) => setEditing({ ...editing!, en: v })} />
            <Field label="French name" value={editing?.fr || ""} onChange={(v) => setEditing({ ...editing!, fr: v })} />
            <Field label="Icon (Ionicons name)" value={editing?.icon || ""} onChange={(v) => setEditing({ ...editing!, icon: v })} />
            <Field label="Image URL" value={editing?.image || ""} onChange={(v) => setEditing({ ...editing!, image: v })} multiline />
            <Pressable
              style={{
                marginTop: 8, paddingVertical: 10, paddingHorizontal: 14,
                backgroundColor: editing?.active ? "#E8F5E9" : "#FEE2E2",
                borderRadius: 12, alignSelf: "flex-start",
              }}
              onPress={() => setEditing({ ...editing!, active: !editing?.active })}
            >
              <Text style={{ fontWeight: "600", color: editing?.active ? "#16A34A" : "#DC2626" }}>
                {editing?.active ? "● Visible" : "○ Hidden"}
              </Text>
            </Pressable>
            <Pressable
              onPress={save}
              style={{
                marginTop: 20, paddingVertical: 14, borderRadius: 14,
                backgroundColor: luxe.rose, alignItems: "center",
              }}
              testID="save-category-btn"
            >
              <Text style={{ color: "#fff", fontWeight: "700", fontSize: 14 }}>
                {editing?.category_id ? "Save Changes" : "Create Category"}
              </Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

function Field({ label, value, onChange, multiline, disabled }: {
  label: string; value: string; onChange: (v: string) => void; multiline?: boolean; disabled?: boolean;
}) {
  return (
    <View>
      <Text style={{ fontSize: 11, color: luxe.textMuted, fontWeight: "700", marginBottom: 4, letterSpacing: 0.4 }}>
        {label.toUpperCase()}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        editable={!disabled}
        multiline={multiline}
        placeholderTextColor={luxe.textMuted}
        style={{
          backgroundColor: disabled ? "#F5F5F5" : "#fff",
          borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10,
          borderWidth: 1, borderColor: luxe.borderSoft,
          fontSize: 14, color: luxe.textHeading,
          minHeight: multiline ? 60 : undefined,
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  addBtn: {
    width: 36, height: 36, borderRadius: 18, backgroundColor: luxe.rose,
    alignItems: "center", justifyContent: "center",
  },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 12 },
  card: {
    width: "48.5%",
    backgroundColor: "#fff", borderRadius: 16, overflow: "hidden",
    borderWidth: 1, borderColor: luxe.borderSoft,
  },
  imgWrap: { width: "100%", height: 110, backgroundColor: luxe.blushSoft },
  inactiveBadge: {
    position: "absolute", top: 8, left: 8,
    paddingHorizontal: 8, paddingVertical: 3,
    backgroundColor: "rgba(0,0,0,0.65)", borderRadius: 999,
  },
  inactiveTxt: { color: "#fff", fontSize: 9, fontWeight: "700", letterSpacing: 0.5 },
  catName: { fontSize: 13, fontWeight: "700", color: luxe.textHeading },
  catFr: { fontSize: 11, color: luxe.textMuted, marginTop: 1 },
  countsRow: { flexDirection: "row", gap: 6, marginTop: 8 },
  countPill: {
    flex: 1, alignItems: "center", paddingVertical: 6,
    backgroundColor: luxe.blushWash, borderRadius: 8,
  },
  countNum: { fontSize: 13, fontWeight: "700", color: luxe.rose },
  countLbl: { fontSize: 8, color: luxe.textMuted, fontWeight: "600" },
  actionsRow: { flexDirection: "row", gap: 6, marginTop: 8 },
  actionBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center",
    gap: 3, paddingVertical: 6, borderRadius: 8,
    backgroundColor: luxe.blushWash,
  },
  actionTxt: { fontSize: 10, fontWeight: "700", color: luxe.textHeading },
});
