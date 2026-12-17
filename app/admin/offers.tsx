// Admin — Special Offers CRUD (used on home carousel + /offers page).
import { useEffect, useState } from "react";
import {
  ActivityIndicator, Alert, Image, Modal, Pressable, ScrollView,
  StyleSheet, Switch, Text, TextInput, View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

import { apiFetch } from "@/src/auth";
import { luxe, spacing } from "@/src/theme";
import { AdminHeader } from "@/src/admin/AdminHeader";

type Offer = {
  offer_id: string;
  sort: number;
  active: boolean;
  title: string;
  subtitle: string;
  discount_label: string;
  category: string;
  image: string;
  valid_until: string;
  code: string;
  description: string;
  conditions: string[];
};

const emptyDraft = (): Partial<Offer> => ({
  active: true,
  sort: 999,
  title: "",
  subtitle: "",
  discount_label: "-10%",
  category: "venues",
  image: "",
  valid_until: "",
  code: "",
  description: "",
  conditions: [],
});

const CATS = [
  { key: "venues", label: "Lieux" },
  { key: "photography", label: "Photo/Vidéo" },
  { key: "catering", label: "Traiteur" },
  { key: "decorations", label: "Décoration" },
  { key: "transportation", label: "Transport" },
  { key: "makeup", label: "Beauté" },
  { key: "entertainment", label: "Animation" },
  { key: "flowers", label: "Fleurs" },
  { key: "cakes", label: "Gâteaux" },
];

export default function AdminOffers() {
  const [items, setItems] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [editing, setEditing] = useState<Partial<Offer> | null>(null);
  const [condsText, setCondsText] = useState("");

  const load = () => {
    setLoading(true);
    apiFetch<{ items: Offer[] }>(`/admin/offers?t=${Date.now()}`)
      .then((r) => setItems(r.items || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const openEdit = (o?: Offer) => {
    if (o) {
      setEditing({ ...o });
      setCondsText((o.conditions || []).join("\n"));
    } else {
      setEditing(emptyDraft());
      setCondsText("");
    }
  };

  const save = async () => {
    if (!editing) return;
    if (!editing.title?.trim()) {
      Alert.alert("Titre requis", "Ajoutez un titre pour l'offre.");
      return;
    }
    setBusy(true); setMsg(null);
    try {
      const payload = {
        ...editing,
        conditions: condsText.split("\n").map((s) => s.trim()).filter(Boolean),
      };
      if (editing.offer_id) {
        await apiFetch(`/admin/offers/${editing.offer_id}`, {
          method: "PUT", body: JSON.stringify(payload),
        });
      } else {
        await apiFetch(`/admin/offers`, {
          method: "POST", body: JSON.stringify(payload),
        });
      }
      setEditing(null);
      setMsg("Offre enregistrée.");
      load();
    } catch (e: any) {
      setMsg(`Erreur : ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (o: Offer) => {
    setBusy(true);
    try {
      await apiFetch(`/admin/offers/${o.offer_id}/toggle-active`, { method: "POST" });
      load();
    } catch (e: any) {
      setMsg(`Erreur : ${e.message}`);
    } finally { setBusy(false); }
  };

  const remove = (o: Offer) => {
    Alert.alert("Supprimer l'offre", `Supprimer "${o.title}" ?`, [
      { text: "Annuler", style: "cancel" },
      { text: "Supprimer", style: "destructive", onPress: async () => {
        setBusy(true);
        try {
          await apiFetch(`/admin/offers/${o.offer_id}`, { method: "DELETE" });
          setMsg("Offre supprimée.");
          load();
        } catch (e: any) {
          setMsg(`Erreur : ${e.message}`);
        } finally { setBusy(false); }
      } },
    ]);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: luxe.bg }} edges={["top"]}>
      <AdminHeader title="Offres & Promotions" subtitle={`${items.length} offres · CRUD complet`} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 60, gap: 12 }}>
        {msg ? <Text style={s.msg}>{msg}</Text> : null}

        <Pressable style={s.addBtn} onPress={() => openEdit()} testID="offer-add">
          <Ionicons name="add-circle" size={18} color="#fff" />
          <Text style={s.addBtnTxt}>Nouvelle offre</Text>
        </Pressable>

        {loading ? (
          <ActivityIndicator color={luxe.rose} style={{ marginTop: 30 }} />
        ) : items.map((o) => (
          <View key={o.offer_id} style={s.card}>
            {o.image ? (
              <Image source={{ uri: o.image }} style={s.cardImg} />
            ) : (
              <View style={[s.cardImg, { alignItems: "center", justifyContent: "center", backgroundColor: luxe.blushWash }]}>
                <Ionicons name="pricetag" size={22} color={luxe.rose} />
              </View>
            )}
            <View style={{ flex: 1, gap: 3 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                <Text style={s.discountPill}>{o.discount_label}</Text>
                {!o.active ? <View style={s.hiddenPill}><Text style={s.hiddenPillTxt}>MASQUÉE</Text></View> : null}
              </View>
              <Text style={s.cardTitle} numberOfLines={1}>{o.title}</Text>
              <Text style={s.cardSub} numberOfLines={1}>{o.subtitle}</Text>
              <Text style={s.cardMeta} numberOfLines={1}>Cat : {o.category} · Code : {o.code || "—"}</Text>
              <View style={{ flexDirection: "row", gap: 6, marginTop: 4 }}>
                <Pressable onPress={() => openEdit(o)} style={s.editBtn} testID={`offer-edit-${o.offer_id}`}>
                  <Ionicons name="create-outline" size={13} color="#fff" />
                  <Text style={s.editBtnTxt}>Modifier</Text>
                </Pressable>
                <Pressable onPress={() => toggleActive(o)} style={s.toggleBtn} testID={`offer-toggle-${o.offer_id}`}>
                  <Ionicons name={o.active ? "eye-off-outline" : "eye-outline"} size={13} color={luxe.textHeading} />
                  <Text style={s.toggleBtnTxt}>{o.active ? "Masquer" : "Afficher"}</Text>
                </Pressable>
                <Pressable onPress={() => remove(o)} style={s.delBtn} testID={`offer-del-${o.offer_id}`}>
                  <Ionicons name="trash-outline" size={13} color="#fff" />
                </Pressable>
              </View>
            </View>
          </View>
        ))}
      </ScrollView>

      <Modal visible={!!editing} animationType="slide" transparent onRequestClose={() => setEditing(null)}>
        <View style={s.modalBg}>
          <View style={s.modalCard}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>{editing?.offer_id ? "Modifier l'offre" : "Nouvelle offre"}</Text>
              <Pressable onPress={() => setEditing(null)}>
                <Ionicons name="close" size={26} color={luxe.textHeading} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
              <Text style={s.fieldLbl}>Titre *</Text>
              <TextInput
                value={editing?.title || ""}
                onChangeText={(v) => setEditing((e) => ({ ...(e || {}), title: v }))}
                style={s.input} placeholderTextColor={luxe.textMuted}
                placeholder="-20% sur les lieux partenaires"
                testID="offer-title"
              />

              <Text style={s.fieldLbl}>Sous-titre</Text>
              <TextInput
                value={editing?.subtitle || ""}
                onChangeText={(v) => setEditing((e) => ({ ...(e || {}), subtitle: v }))}
                style={s.input} placeholderTextColor={luxe.textMuted}
              />

              <Text style={s.fieldLbl}>Étiquette de réduction (ex : -20%)</Text>
              <TextInput
                value={editing?.discount_label || ""}
                onChangeText={(v) => setEditing((e) => ({ ...(e || {}), discount_label: v }))}
                style={s.input} placeholderTextColor={luxe.textMuted}
              />

              <Text style={s.fieldLbl}>Catégorie</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: 4 }}>
                {CATS.map((c) => {
                  const on = editing?.category === c.key;
                  return (
                    <Pressable
                      key={c.key}
                      onPress={() => setEditing((e) => ({ ...(e || {}), category: c.key }))}
                      style={[s.catChip, on && s.catChipOn]}
                    >
                      <Text style={[s.catChipTxt, on && { color: "#fff" }]}>{c.label}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              <Text style={s.fieldLbl}>Image (URL)</Text>
              <TextInput
                value={editing?.image || ""}
                onChangeText={(v) => setEditing((e) => ({ ...(e || {}), image: v }))}
                autoCapitalize="none"
                style={s.input} placeholderTextColor={luxe.textMuted}
                placeholder="https://…"
              />

              <Text style={s.fieldLbl}>Code promo</Text>
              <TextInput
                value={editing?.code || ""}
                onChangeText={(v) => setEditing((e) => ({ ...(e || {}), code: v.toUpperCase() }))}
                autoCapitalize="characters"
                style={s.input} placeholderTextColor={luxe.textMuted}
                placeholder="DAK20LIEUX"
              />

              <Text style={s.fieldLbl}>Valable jusqu'au (YYYY-MM-DD)</Text>
              <TextInput
                value={editing?.valid_until || ""}
                onChangeText={(v) => setEditing((e) => ({ ...(e || {}), valid_until: v }))}
                autoCapitalize="none"
                style={s.input} placeholderTextColor={luxe.textMuted}
                placeholder="2026-12-31"
              />

              <Text style={s.fieldLbl}>Description</Text>
              <TextInput
                value={editing?.description || ""}
                onChangeText={(v) => setEditing((e) => ({ ...(e || {}), description: v }))}
                multiline numberOfLines={4}
                style={[s.input, { minHeight: 100, textAlignVertical: "top" }]}
                placeholderTextColor={luxe.textMuted}
              />

              <Text style={s.fieldLbl}>Conditions (une par ligne)</Text>
              <TextInput
                value={condsText}
                onChangeText={setCondsText}
                multiline numberOfLines={4}
                style={[s.input, { minHeight: 100, textAlignVertical: "top" }]}
                placeholderTextColor={luxe.textMuted}
                placeholder="Réservation au moins 3 mois avant…"
              />

              <Text style={s.fieldLbl}>Ordre d'affichage</Text>
              <TextInput
                value={String(editing?.sort ?? 999)}
                onChangeText={(v) => setEditing((e) => ({ ...(e || {}), sort: parseInt(v) || 999 }))}
                keyboardType="numeric"
                style={s.input} placeholderTextColor={luxe.textMuted}
              />

              <View style={s.activeRow}>
                <View style={{ flex: 1 }}>
                  <Text style={s.fieldLbl}>Offre visible</Text>
                  <Text style={s.hint}>Désactivez pour masquer sans supprimer</Text>
                </View>
                <Switch
                  value={!!editing?.active}
                  onValueChange={(v) => setEditing((e) => ({ ...(e || {}), active: v }))}
                  trackColor={{ true: luxe.rose, false: "#e5d5d5" }}
                  thumbColor="#fff"
                />
              </View>

              <Pressable onPress={save} disabled={busy} style={[s.saveBtn, busy && { opacity: 0.6 }]} testID="offer-save">
                {busy ? <ActivityIndicator color="#fff" /> : (
                  <>
                    <Ionicons name="checkmark" size={16} color="#fff" />
                    <Text style={s.saveBtnTxt}>Enregistrer</Text>
                  </>
                )}
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  msg: { fontSize: 12, color: luxe.rose, textAlign: "center", padding: 8 },
  addBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    height: 46, backgroundColor: luxe.rose, borderRadius: 12,
  },
  addBtnTxt: { color: "#fff", fontSize: 13.5, fontWeight: "700" },
  card: {
    flexDirection: "row", gap: 12, backgroundColor: "#fff",
    borderRadius: 14, borderWidth: 1, borderColor: luxe.borderSoft, padding: 10,
  },
  cardImg: { width: 96, height: 96, borderRadius: 10, backgroundColor: luxe.blushWash },
  cardTitle: { fontSize: 13.5, fontWeight: "800", color: luxe.textHeading },
  cardSub: { fontSize: 11.5, color: luxe.textMuted },
  cardMeta: { fontSize: 10.5, color: luxe.textMuted, fontStyle: "italic" },
  discountPill: {
    fontSize: 10, fontWeight: "800", color: "#fff",
    backgroundColor: luxe.rose,
    paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4,
    overflow: "hidden",
  },
  hiddenPill: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, backgroundColor: "#e5e5e5" },
  hiddenPillTxt: { fontSize: 8, fontWeight: "800", color: "#666", letterSpacing: 0.5 },
  editBtn: {
    flexDirection: "row", alignItems: "center", gap: 4,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: luxe.rose,
  },
  editBtnTxt: { color: "#fff", fontSize: 11, fontWeight: "700" },
  toggleBtn: {
    flexDirection: "row", alignItems: "center", gap: 4,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8,
    backgroundColor: "#fff", borderWidth: 1, borderColor: luxe.borderSoft,
  },
  toggleBtnTxt: { color: luxe.textHeading, fontSize: 11, fontWeight: "700" },
  delBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: "#dc2626" },

  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)", justifyContent: "flex-end" },
  modalCard: {
    backgroundColor: luxe.bg, borderTopLeftRadius: 24, borderTopRightRadius: 24,
    padding: 18, maxHeight: "92%",
  },
  modalHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 12 },
  modalTitle: { fontSize: 17, fontWeight: "800", color: luxe.textHeading },
  fieldLbl: { fontSize: 11, fontWeight: "700", color: luxe.textMuted, marginTop: 12, marginBottom: 4 },
  hint: { fontSize: 10.5, color: luxe.textMuted, marginTop: 1 },
  input: {
    backgroundColor: "#fff", borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: luxe.borderSoft,
    fontSize: 13.5, color: luxe.textHeading,
  },
  catChip: {
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999,
    backgroundColor: "#fff", borderWidth: 1, borderColor: luxe.borderSoft,
  },
  catChipOn: { backgroundColor: luxe.rose, borderColor: luxe.rose },
  catChipTxt: { fontSize: 11, fontWeight: "700", color: luxe.textHeading },
  activeRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: "#fff", padding: 12, marginTop: 12,
    borderRadius: 10, borderWidth: 1, borderColor: luxe.borderSoft,
  },
  saveBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    height: 48, borderRadius: 12, backgroundColor: luxe.rose, marginTop: 18,
  },
  saveBtnTxt: { color: "#fff", fontSize: 14, fontWeight: "800" },
});
