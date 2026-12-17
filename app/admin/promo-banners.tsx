// Admin — Home promo carousel manager.
// CRUD banners shown in the auto-sliding home carousel (image + title +
// subtitle + link target). Stored server-side, applied instantly.
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { SafeAreaView } from "react-native-safe-area-context";

import { apiFetch } from "@/src/auth";
import { luxe, spacing } from "@/src/theme";
import { AdminHeader } from "@/src/admin/AdminHeader";

type Banner = {
  id: string;
  image_base64: string;
  title: string;
  subtitle: string;
  cta: string;
  target: string;
  tint: string;
  active: boolean;
};

const MAX = 8;
const emptyDraft = (): Partial<Banner> => ({
  image_base64: "",
  title: "",
  subtitle: "",
  cta: "Découvrir",
  target: "/offers",
  tint: "rgba(248,215,218,0.55)",
  active: true,
});

export default function AdminPromoBanners() {
  const [items, setItems] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [editing, setEditing] = useState<Partial<Banner> | null>(null);

  const load = () => {
    setLoading(true);
    apiFetch<{ items: Banner[] }>(`/admin/settings/promo-banners?t=${Date.now()}`)
      .then((r) => setItems(r.items || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const pickImage = async (): Promise<string | null> => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permission requise", "Autorisez l'accès à la galerie.");
      return null;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      base64: true,
      quality: 0.55,
      allowsEditing: true,
      aspect: [16, 9],
    });
    if (res.canceled || !res.assets?.[0]?.base64) return null;
    return `data:image/jpeg;base64,${res.assets[0].base64}`;
  };

  const save = async () => {
    if (!editing) return;
    if (!editing.title?.trim()) {
      Alert.alert("Titre requis", "Veuillez saisir un titre pour la bannière.");
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      if (editing.id) {
        const r = await apiFetch<{ items: Banner[] }>(
          `/admin/settings/promo-banners/${editing.id}`,
          { method: "PUT", body: JSON.stringify(editing) },
        );
        setItems(r.items);
      } else {
        const r = await apiFetch<{ items: Banner[] }>(
          `/admin/settings/promo-banners`,
          { method: "POST", body: JSON.stringify(editing) },
        );
        setItems(r.items);
      }
      setMsg("Bannière enregistrée — visible immédiatement sur l'accueil.");
      setEditing(null);
    } catch (e: any) {
      setMsg(`Erreur : ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  const remove = (b: Banner) => {
    Alert.alert(
      "Supprimer",
      `Supprimer "${b.title || "cette bannière"}" ?`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Supprimer",
          style: "destructive",
          onPress: async () => {
            setBusy(true);
            try {
              const r = await apiFetch<{ items: Banner[] }>(
                `/admin/settings/promo-banners/${b.id}`,
                { method: "DELETE" },
              );
              setItems(r.items);
              setMsg("Bannière supprimée.");
            } catch (e: any) {
              setMsg(`Erreur : ${e.message}`);
            } finally {
              setBusy(false);
            }
          },
        },
      ],
    );
  };

  const toggleActive = async (b: Banner) => {
    setBusy(true);
    try {
      const r = await apiFetch<{ items: Banner[] }>(
        `/admin/settings/promo-banners/${b.id}`,
        { method: "PUT", body: JSON.stringify({ ...b, active: !b.active }) },
      );
      setItems(r.items);
    } catch (e: any) {
      setMsg(`Erreur : ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: luxe.bg }} edges={["top"]}>
      <AdminHeader
        title="Carrousel promo (Accueil)"
        subtitle={`${items.length}/${MAX} bannières · glissez pour éditer`}
      />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 60, gap: 12 }}>
        {msg ? <Text style={s.msg}>{msg}</Text> : null}

        <Pressable
          style={[s.addBtn, items.length >= MAX && { opacity: 0.5 }]}
          onPress={() => items.length < MAX && setEditing(emptyDraft())}
          testID="promo-add"
        >
          <Ionicons name="add-circle" size={18} color="#fff" />
          <Text style={s.addBtnTxt}>Ajouter une bannière</Text>
        </Pressable>

        {loading ? (
          <ActivityIndicator color={luxe.rose} style={{ marginTop: 30 }} />
        ) : items.length === 0 ? (
          <View style={s.emptyCard}>
            <Ionicons name="images-outline" size={38} color={luxe.rose} />
            <Text style={s.emptyTxt}>
              Aucune bannière personnalisée. Les 3 bannières par défaut sont affichées jusqu&apos;à ce que vous en ajoutiez.
            </Text>
          </View>
        ) : (
          items.map((b) => (
            <View key={b.id} style={s.card}>
              {b.image_base64 ? (
                <Image source={{ uri: b.image_base64 }} style={s.cardImg} />
              ) : (
                <View style={[s.cardImg, { alignItems: "center", justifyContent: "center", backgroundColor: luxe.blushWash }]}>
                  <Ionicons name="image" size={30} color={luxe.rose} />
                </View>
              )}
              <View style={{ flex: 1, gap: 4 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <Text style={s.cardTitle} numberOfLines={1}>{b.title || "(Sans titre)"}</Text>
                  {!b.active ? <View style={s.hiddenPill}><Text style={s.hiddenPillTxt}>MASQUÉE</Text></View> : null}
                </View>
                <Text style={s.cardSub} numberOfLines={1}>{b.subtitle}</Text>
                <Text style={s.cardMeta} numberOfLines={1}>→ {b.target}</Text>
                <View style={{ flexDirection: "row", gap: 6, marginTop: 4 }}>
                  <Pressable onPress={() => setEditing(b)} style={s.editBtn} testID={`promo-edit-${b.id}`}>
                    <Ionicons name="create-outline" size={13} color="#fff" />
                    <Text style={s.editBtnTxt}>Modifier</Text>
                  </Pressable>
                  <Pressable onPress={() => toggleActive(b)} style={s.toggleBtn} testID={`promo-toggle-${b.id}`}>
                    <Ionicons name={b.active ? "eye-off-outline" : "eye-outline"} size={13} color={luxe.textHeading} />
                    <Text style={s.toggleBtnTxt}>{b.active ? "Masquer" : "Afficher"}</Text>
                  </Pressable>
                  <Pressable onPress={() => remove(b)} style={s.delBtn} testID={`promo-del-${b.id}`}>
                    <Ionicons name="trash-outline" size={13} color="#fff" />
                  </Pressable>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      {/* Editor modal */}
      <Modal visible={!!editing} animationType="slide" transparent onRequestClose={() => setEditing(null)}>
        <View style={s.modalBg}>
          <View style={s.modalCard}>
            <View style={s.modalHeader}>
              <Text style={s.modalTitle}>
                {editing?.id ? "Modifier la bannière" : "Nouvelle bannière"}
              </Text>
              <Pressable onPress={() => setEditing(null)}>
                <Ionicons name="close" size={26} color={luxe.textHeading} />
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={{ paddingBottom: 20 }} showsVerticalScrollIndicator={false}>
              {/* Image picker */}
              <Text style={s.fieldLbl}>Image (16:9)</Text>
              <View style={s.imgPickRow}>
                <View style={s.imgPickPreview}>
                  {editing?.image_base64 ? (
                    <Image source={{ uri: editing.image_base64 }} style={{ width: "100%", height: "100%" }} />
                  ) : (
                    <Ionicons name="image-outline" size={30} color={luxe.rose} />
                  )}
                </View>
                <Pressable
                  onPress={async () => {
                    const uri = await pickImage();
                    if (uri) setEditing((e) => ({ ...(e || {}), image_base64: uri }));
                  }}
                  style={s.imgPickBtn}
                  testID="promo-pick-img"
                >
                  <Ionicons name="cloud-upload" size={16} color="#fff" />
                  <Text style={s.imgPickBtnTxt}>
                    {editing?.image_base64 ? "Changer" : "Choisir"}
                  </Text>
                </Pressable>
              </View>

              <Text style={s.fieldLbl}>Titre *</Text>
              <TextInput
                value={editing?.title || ""}
                onChangeText={(v) => setEditing((e) => ({ ...(e || {}), title: v }))}
                placeholder="Offres exclusives pour votre mariage"
                placeholderTextColor={luxe.textMuted}
                style={s.input}
                testID="promo-title"
              />

              <Text style={s.fieldLbl}>Sous-titre</Text>
              <TextInput
                value={editing?.subtitle || ""}
                onChangeText={(v) => setEditing((e) => ({ ...(e || {}), subtitle: v }))}
                placeholder="Forfaits saisonniers premium"
                placeholderTextColor={luxe.textMuted}
                style={s.input}
                testID="promo-sub"
              />

              <Text style={s.fieldLbl}>Bouton (CTA)</Text>
              <TextInput
                value={editing?.cta || ""}
                onChangeText={(v) => setEditing((e) => ({ ...(e || {}), cta: v }))}
                placeholder="Découvrir"
                placeholderTextColor={luxe.textMuted}
                style={s.input}
                testID="promo-cta"
              />

              <Text style={s.fieldLbl}>Lien (ex : /offers ou /offer/off_venues20)</Text>
              <TextInput
                value={editing?.target || ""}
                onChangeText={(v) => setEditing((e) => ({ ...(e || {}), target: v }))}
                placeholder="/offers"
                placeholderTextColor={luxe.textMuted}
                autoCapitalize="none"
                style={s.input}
                testID="promo-target"
              />

              <View style={s.activeRow}>
                <View style={{ flex: 1 }}>
                  <Text style={s.fieldLbl}>Visible sur l&apos;accueil</Text>
                  <Text style={s.hint}>Désactivez pour masquer sans supprimer</Text>
                </View>
                <Switch
                  value={!!editing?.active}
                  onValueChange={(v) => setEditing((e) => ({ ...(e || {}), active: v }))}
                  trackColor={{ true: luxe.rose, false: "#e5d5d5" }}
                  thumbColor="#fff"
                  testID="promo-active"
                />
              </View>

              <Pressable onPress={save} disabled={busy} style={[s.saveBtn, busy && { opacity: 0.6 }]} testID="promo-save">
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
  emptyCard: {
    alignItems: "center", padding: 30, gap: 10,
    backgroundColor: "#fff", borderRadius: 14, borderWidth: 1, borderColor: luxe.borderSoft,
  },
  emptyTxt: { textAlign: "center", fontSize: 12.5, color: luxe.textMuted, lineHeight: 18 },
  card: {
    flexDirection: "row", gap: 12, backgroundColor: "#fff",
    borderRadius: 14, borderWidth: 1, borderColor: luxe.borderSoft, padding: 10,
  },
  cardImg: { width: 96, height: 96, borderRadius: 10, backgroundColor: luxe.blushWash },
  cardTitle: { fontSize: 14, fontWeight: "800", color: luxe.textHeading, flexShrink: 1 },
  cardSub: { fontSize: 11.5, color: luxe.textMuted },
  cardMeta: { fontSize: 10.5, color: luxe.textMuted, fontStyle: "italic" },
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
  fieldLbl: { fontSize: 11, fontWeight: "700", color: luxe.textMuted, marginTop: 10, marginBottom: 4 },
  hint: { fontSize: 10.5, color: luxe.textMuted, marginTop: 1 },
  input: {
    backgroundColor: "#fff", borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: luxe.borderSoft,
    fontSize: 13.5, color: luxe.textHeading,
  },
  imgPickRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 4 },
  imgPickPreview: {
    width: 96, height: 54, borderRadius: 8, overflow: "hidden",
    backgroundColor: luxe.blushWash,
    alignItems: "center", justifyContent: "center",
  },
  imgPickBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 14, height: 38, borderRadius: 10, backgroundColor: luxe.rose,
  },
  imgPickBtnTxt: { color: "#fff", fontSize: 12.5, fontWeight: "700" },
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
