// Admin — Bottom promotional banner (single image + title + subtitle + link).
import { useEffect, useState } from "react";
import {
  ActivityIndicator, Alert, Image, Pressable, ScrollView,
  StyleSheet, Text, TextInput, View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { SafeAreaView } from "react-native-safe-area-context";

import { apiFetch } from "@/src/auth";
import { luxe, spacing } from "@/src/theme";
import { AdminHeader } from "@/src/admin/AdminHeader";

type BottomPromo = {
  image_base64: string;
  title: string;
  subtitle: string;
  target: string;
};

export default function AdminBottomPromo() {
  const [state, setState] = useState<BottomPromo>({ image_base64: "", title: "", subtitle: "", target: "/offers" });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<BottomPromo>(`/settings/bottom-promo?t=${Date.now()}`)
      .then((r) => setState({
        image_base64: r.image_base64 || "",
        title: r.title || "",
        subtitle: r.subtitle || "",
        target: r.target || "/offers",
      }))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const pick = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permission requise", "Autorisez l'accès à la galerie.");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      base64: true, quality: 0.55, allowsEditing: true, aspect: [16, 9],
    });
    if (res.canceled || !res.assets?.[0]?.base64) return;
    setState((s) => ({ ...s, image_base64: `data:image/jpeg;base64,${res.assets![0].base64}` }));
  };

  const save = async () => {
    setBusy(true); setMsg(null);
    try {
      await apiFetch(`/admin/settings/bottom-promo`, {
        method: "PUT",
        body: JSON.stringify(state),
      });
      setMsg("Bannière enregistrée — visible sur l'accueil.");
    } catch (e: any) {
      setMsg(`Erreur : ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    Alert.alert("Rétablir par défaut", "Supprimer l'image personnalisée ?", [
      { text: "Annuler", style: "cancel" },
      { text: "Rétablir", style: "destructive", onPress: async () => {
        setBusy(true);
        try {
          await apiFetch(`/admin/settings/bottom-promo`, { method: "DELETE" });
          setState({ image_base64: "", title: "", subtitle: "", target: "/offers" });
          setMsg("Réinitialisée à l'image par défaut.");
        } catch (e: any) {
          setMsg(`Erreur : ${e.message}`);
        } finally { setBusy(false); }
      } },
    ]);
  };

  if (loading) return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <ActivityIndicator color={luxe.rose} />
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: luxe.bg }} edges={["top"]}>
      <AdminHeader
        title="Bannière promo (bas d'accueil)"
        subtitle="Grande image sponsorisée sous les tendances"
      />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 60 }}>
        {msg ? <Text style={s.msg}>{msg}</Text> : null}

        <Text style={s.fieldLbl}>Image (16:9 recommandé)</Text>
        <Pressable onPress={pick} style={s.preview} testID="bottom-promo-pick">
          {state.image_base64 ? (
            <Image source={{ uri: state.image_base64 }} style={s.previewImg} />
          ) : (
            <View style={s.previewEmpty}>
              <Ionicons name="image-outline" size={40} color={luxe.rose} />
              <Text style={s.previewEmptyTxt}>Toucher pour choisir une image</Text>
            </View>
          )}
          <View style={s.previewOverlay}>
            <Ionicons name="cloud-upload" size={16} color="#fff" />
            <Text style={s.previewOverlayTxt}>
              {state.image_base64 ? "Changer l'image" : "Ajouter une image"}
            </Text>
          </View>
        </Pressable>

        <Text style={s.fieldLbl}>Titre</Text>
        <TextInput
          value={state.title}
          onChangeText={(v) => setState((s) => ({ ...s, title: v }))}
          placeholder="Offres exclusives pour votre mariage"
          placeholderTextColor={luxe.textMuted}
          style={s.input}
          testID="bottom-promo-title"
        />

        <Text style={s.fieldLbl}>Sous-titre</Text>
        <TextInput
          value={state.subtitle}
          onChangeText={(v) => setState((s) => ({ ...s, subtitle: v }))}
          placeholder="Forfaits saisonniers premium"
          placeholderTextColor={luxe.textMuted}
          style={s.input}
          testID="bottom-promo-sub"
        />

        <Text style={s.fieldLbl}>Lien</Text>
        <TextInput
          value={state.target}
          onChangeText={(v) => setState((s) => ({ ...s, target: v }))}
          placeholder="/offers"
          placeholderTextColor={luxe.textMuted}
          autoCapitalize="none"
          style={s.input}
          testID="bottom-promo-target"
        />

        <Pressable onPress={save} disabled={busy} style={[s.saveBtn, busy && { opacity: 0.6 }]} testID="bottom-promo-save">
          {busy ? <ActivityIndicator color="#fff" /> : (
            <>
              <Ionicons name="checkmark" size={16} color="#fff" />
              <Text style={s.saveBtnTxt}>Enregistrer</Text>
            </>
          )}
        </Pressable>

        <Pressable onPress={reset} style={s.resetBtn} testID="bottom-promo-reset">
          <Ionicons name="refresh" size={14} color={luxe.rose} />
          <Text style={s.resetBtnTxt}>Rétablir la bannière par défaut</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  msg: { fontSize: 12, color: luxe.rose, textAlign: "center", padding: 8 },
  fieldLbl: { fontSize: 11, fontWeight: "700", color: luxe.textMuted, marginTop: 14, marginBottom: 6 },
  input: {
    backgroundColor: "#fff", borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: luxe.borderSoft,
    fontSize: 13.5, color: luxe.textHeading,
  },
  preview: {
    width: "100%", height: 180, borderRadius: 14, overflow: "hidden",
    borderWidth: 1, borderColor: luxe.borderSoft, backgroundColor: luxe.blushWash,
    position: "relative",
  },
  previewImg: { width: "100%", height: "100%" },
  previewEmpty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8 },
  previewEmptyTxt: { fontSize: 12, color: luxe.textMuted },
  previewOverlay: {
    position: "absolute", bottom: 10, right: 10,
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  previewOverlayTxt: { color: "#fff", fontSize: 11, fontWeight: "700" },
  saveBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    height: 48, borderRadius: 12, backgroundColor: luxe.rose, marginTop: 20,
  },
  saveBtnTxt: { color: "#fff", fontSize: 14, fontWeight: "800" },
  resetBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
    marginTop: 12, padding: 10,
  },
  resetBtnTxt: { color: luxe.rose, fontSize: 12, fontWeight: "700" },
});
