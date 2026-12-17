// Notes — simple sticky-note style CRUD with color tags + pinning.
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet,
  Text, TextInput, View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { apiFetch } from "@/src/auth";
import { luxe, spacing } from "@/src/theme";
import { useLang } from "@/src/i18n";

type Note = { note_id: string; title: string; body: string; color: string; pinned: boolean; updated_at: string };

const COLOR_MAP: Record<string, string> = {
  blush: "#FBEAEC",
  beige: "#F5EFE7",
  mint: "#E0F2E9",
  sky: "#E0F2FE",
  lilac: "#EDE9FE",
  cream: "#FEF3C7",
};

export default function Notes() {
  const router = useRouter();
  const { lang } = useLang();
  const label = (en: string, fr: string) => (lang === "fr" ? fr : en);
  const [items, setItems] = useState<Note[]>([]);
  const [busy, setBusy] = useState(true);
  const [editing, setEditing] = useState<Partial<Note> | null>(null);

  const load = useCallback(async () => {
    try {
      const r = await apiFetch<{ items: Note[] }>("/notes");
      // pinned first
      const sorted = (r.items || []).sort((a, b) => Number(b.pinned) - Number(a.pinned));
      setItems(sorted);
    } catch {}
    setBusy(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const save = async () => {
    if (!editing) return;
    const payload = {
      title: editing.title || "",
      body: editing.body || "",
      color: editing.color || "blush",
      pinned: editing.pinned || false,
    };
    if (editing.note_id) {
      await apiFetch(`/notes/${editing.note_id}`, { method: "PUT", body: JSON.stringify(payload) });
    } else {
      await apiFetch("/notes", { method: "POST", body: JSON.stringify(payload) });
    }
    setEditing(null);
    load();
  };

  const remove = (n: Note) => {
    Alert.alert(label("Delete note?", "Supprimer ?"), n.title || n.body.slice(0, 40), [
      { text: label("Cancel", "Annuler"), style: "cancel" },
      { text: label("Delete", "Supprimer"), style: "destructive", onPress: async () => {
        await apiFetch(`/notes/${n.note_id}`, { method: "DELETE" });
        load();
      } },
    ]);
  };

  const togglePin = async (n: Note) => {
    await apiFetch(`/notes/${n.note_id}`, { method: "PUT", body: JSON.stringify({ pinned: !n.pinned }) });
    load();
  };

  if (busy) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={luxe.rose} /></View>;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: luxe.bg }} edges={["top"]}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} style={s.iconBtn}><Ionicons name="chevron-back" size={20} color={luxe.textHeading} /></Pressable>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>{label("Notes", "Notes")}</Text>
          <Text style={s.subtitle}>{items.length} {label("saved", "enregistrées")}</Text>
        </View>
        <Pressable onPress={() => setEditing({ color: "blush" })} style={[s.iconBtn, { backgroundColor: luxe.rose, borderColor: luxe.rose }]} testID="add-note-btn">
          <Ionicons name="add" size={18} color="#fff" />
        </Pressable>
      </View>

      {items.length === 0 ? (
        <View style={{ alignItems: "center", marginTop: 40, padding: spacing.lg }}>
          <Ionicons name="document-text-outline" size={36} color={luxe.textMuted} />
          <Text style={{ marginTop: 10, color: luxe.textMuted }}>{label("No notes yet. Tap + to add one.", "Aucune note. Touchez + pour ajouter.")}</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={s.grid}>
          {items.map((n) => (
            <Pressable key={n.note_id} onPress={() => setEditing(n)} style={[s.card, { backgroundColor: COLOR_MAP[n.color] || COLOR_MAP.blush }]}>
              <View style={{ flexDirection: "row", alignItems: "flex-start" }}>
                {n.title ? <Text style={s.cardTitle} numberOfLines={2}>{n.title}</Text> : null}
                <View style={{ flex: 1 }} />
                <Pressable onPress={(e) => { e.stopPropagation?.(); togglePin(n); }} hitSlop={6}>
                  <Ionicons name={n.pinned ? "bookmark" : "bookmark-outline"} size={14} color={n.pinned ? luxe.rose : luxe.textMuted} />
                </Pressable>
              </View>
              {n.body ? <Text style={s.cardBody} numberOfLines={6}>{n.body}</Text> : null}
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
                <Text style={s.cardDate}>{new Date(n.updated_at).toLocaleDateString()}</Text>
                <Pressable onPress={(e) => { e.stopPropagation?.(); remove(n); }} hitSlop={6}>
                  <Ionicons name="trash-outline" size={12} color="#9F9398" />
                </Pressable>
              </View>
            </Pressable>
          ))}
        </ScrollView>
      )}

      <Modal visible={!!editing} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setEditing(null)}>
        <View style={{ flex: 1, backgroundColor: luxe.bg, padding: spacing.lg, paddingTop: spacing.xl }}>
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: spacing.lg }}>
            <Text style={{ flex: 1, fontSize: 20, fontWeight: "700" }}>{editing?.note_id ? label("Edit Note", "Modifier") : label("New Note", "Nouvelle note")}</Text>
            <Pressable onPress={() => setEditing(null)}><Ionicons name="close" size={24} color={luxe.textHeading} /></Pressable>
          </View>
          <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 40 }}>
            <TextInput
              value={editing?.title || ""}
              onChangeText={(x) => setEditing({ ...editing!, title: x })}
              placeholder={label("Title (optional)", "Titre (optionnel)")}
              placeholderTextColor={luxe.textMuted}
              style={s.titleInput}
            />
            <TextInput
              value={editing?.body || ""}
              onChangeText={(x) => setEditing({ ...editing!, body: x })}
              placeholder={label("Write your note…", "Écrivez votre note…")}
              placeholderTextColor={luxe.textMuted}
              multiline
              style={s.bodyInput}
              textAlignVertical="top"
            />
            {/* color picker */}
            <Text style={{ fontSize: 10, color: luxe.textMuted, fontWeight: "800", letterSpacing: 0.5, textTransform: "uppercase" }}>{label("Color", "Couleur")}</Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              {Object.keys(COLOR_MAP).map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setEditing({ ...editing!, color: c })}
                  style={[
                    s.colorDot,
                    { backgroundColor: COLOR_MAP[c] },
                    editing?.color === c && { borderColor: luxe.rose, borderWidth: 2 },
                  ]}
                />
              ))}
            </View>
            <Pressable onPress={() => setEditing({ ...editing!, pinned: !editing?.pinned })} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Ionicons name={editing?.pinned ? "bookmark" : "bookmark-outline"} size={18} color={editing?.pinned ? luxe.rose : luxe.textMuted} />
              <Text style={{ color: editing?.pinned ? luxe.rose : luxe.textMuted, fontWeight: "700" }}>{label("Pin to top", "Épingler en haut")}</Text>
            </Pressable>
            <Pressable onPress={save} style={{ marginTop: 16, backgroundColor: luxe.rose, paddingVertical: 14, borderRadius: 14, alignItems: "center" }} testID="save-note-btn">
              <Text style={{ color: "#fff", fontWeight: "700" }}>{editing?.note_id ? label("Save", "Enregistrer") : label("Create", "Créer")}</Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md },
  iconBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: "#fff", borderWidth: 1, borderColor: luxe.borderSoft, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 22, fontWeight: "700", color: luxe.textHeading, letterSpacing: -0.4 },
  subtitle: { fontSize: 12, color: luxe.textMuted, marginTop: 2 },
  grid: { padding: spacing.lg, paddingBottom: 60, flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 10 },
  card: { width: "48.5%", borderRadius: 16, padding: 12, minHeight: 110 },
  cardTitle: { fontSize: 13, fontWeight: "800", color: luxe.textHeading, flex: 1 },
  cardBody: { fontSize: 11, color: luxe.textBody, lineHeight: 15, marginTop: 4 },
  cardDate: { fontSize: 9, color: luxe.textMuted, fontWeight: "600" },
  titleInput: { backgroundColor: "#fff", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderColor: luxe.borderSoft, fontSize: 16, fontWeight: "700", color: luxe.textHeading },
  bodyInput: { backgroundColor: "#fff", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderColor: luxe.borderSoft, fontSize: 14, color: luxe.textHeading, minHeight: 180 },
  colorDot: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: luxe.borderSoft },
});
