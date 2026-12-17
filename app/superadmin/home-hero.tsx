// Super Admin — Home hero slideshow manager.
// Add / remove / reorder the photos shown in the auto-sliding hero at the
// top of the user home screen. Stored server-side, applied instantly on
// every device (with a bundled-photo fallback when the list is empty).
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";

import { apiFetch } from "@/src/auth";
import { luxe, spacing } from "@/src/theme";

type HeroImg = { id: string; image_base64: string };
const MAX_IMAGES = 6;

export default function HomeHeroManager() {
  const router = useRouter();
  const [images, setImages] = useState<HeroImg[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ images: HeroImg[] }>(`/settings/home-hero?t=${Date.now()}`)
      .then((r) => setImages(r.images || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const add = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permission requise", "Autorisez l'accès à la galerie pour choisir une image.");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      base64: true,
      quality: 0.5,
    });
    if (res.canceled || !res.assets?.[0]?.base64) return;
    setBusy(true);
    setMsg(null);
    try {
      const r = await apiFetch<{ images: HeroImg[] }>("/admin/settings/home-hero/images", {
        method: "POST",
        body: JSON.stringify({ image_base64: res.assets[0].base64 }),
      });
      setImages(r.images);
      setMsg("Photo ajoutée — visible immédiatement sur l'écran d'accueil.");
    } catch (e: any) {
      setMsg(`Erreur : ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    setBusy(true);
    setMsg(null);
    try {
      const r = await apiFetch<{ images: HeroImg[] }>(`/admin/settings/home-hero/images/${id}`, {
        method: "DELETE",
      });
      setImages(r.images);
      setMsg("Photo supprimée.");
    } catch (e: any) {
      setMsg(`Erreur : ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  const move = async (index: number, dir: -1 | 1) => {
    const to = index + dir;
    if (to < 0 || to >= images.length) return;
    const next = [...images];
    [next[index], next[to]] = [next[to], next[index]];
    setImages(next);
    try {
      await apiFetch("/admin/settings/home-hero/order", {
        method: "PUT",
        body: JSON.stringify({ ids: next.map((i) => i.id) }),
      });
    } catch (e: any) {
      setMsg(`Erreur : ${e.message}`);
    }
  };

  const resetAll = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await apiFetch("/admin/settings/home-hero", { method: "DELETE" });
      setImages([]);
      setMsg("Réinitialisé — l'accueil utilise à nouveau les photos par défaut.");
    } catch (e: any) {
      setMsg(`Erreur : ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={luxe.rose} />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} style={s.iconBtn} testID="home-hero-back">
          <Ionicons name="chevron-back" size={20} color={luxe.textHeading} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>Images d’accueil</Text>
          <Text style={s.subtitle}>Diaporama en haut de l’écran d’accueil</Text>
        </View>
      </View>

      <View style={{ paddingHorizontal: spacing.lg }}>
        <Text style={s.hint}>
          Ces photos défilent automatiquement en haut de l’accueil de
          l’application. Si la liste est vide, les photos par défaut de
          l’application sont utilisées. Maximum {MAX_IMAGES} photos.
        </Text>

        {images.length === 0 ? (
          <View style={s.empty}>
            <Ionicons name="images-outline" size={28} color={luxe.textMuted} />
            <Text style={s.emptyTxt}>
              Aucune photo personnalisée — l’accueil affiche les photos par défaut.
            </Text>
          </View>
        ) : (
          images.map((img, i) => (
            <View key={img.id} style={s.row} testID={`home-hero-row-${i}`}>
              <Image
                source={{ uri: `data:image/jpeg;base64,${img.image_base64}` }}
                style={s.thumb}
                resizeMode="cover"
              />
              <View style={s.rowActions}>
                <Pressable
                  onPress={() => move(i, -1)}
                  disabled={i === 0 || busy}
                  style={[s.smallBtn, (i === 0 || busy) && { opacity: 0.35 }]}
                  testID={`home-hero-up-${i}`}
                >
                  <Ionicons name="arrow-up" size={16} color={luxe.textHeading} />
                </Pressable>
                <Pressable
                  onPress={() => move(i, 1)}
                  disabled={i === images.length - 1 || busy}
                  style={[s.smallBtn, (i === images.length - 1 || busy) && { opacity: 0.35 }]}
                  testID={`home-hero-down-${i}`}
                >
                  <Ionicons name="arrow-down" size={16} color={luxe.textHeading} />
                </Pressable>
                <Pressable
                  onPress={() => remove(img.id)}
                  disabled={busy}
                  style={[s.smallBtn, { borderColor: "#FECACA" }]}
                  testID={`home-hero-delete-${i}`}
                >
                  <Ionicons name="trash-outline" size={16} color="#B91C1C" />
                </Pressable>
              </View>
            </View>
          ))
        )}

        <Pressable
          onPress={add}
          disabled={busy || images.length >= MAX_IMAGES}
          style={[s.addBtn, (busy || images.length >= MAX_IMAGES) && { opacity: 0.5 }]}
          testID="home-hero-add"
        >
          {busy ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <>
              <Ionicons name="add" size={18} color="#fff" />
              <Text style={s.addTxt}>Ajouter une photo</Text>
            </>
          )}
        </Pressable>

        {images.length > 0 ? (
          <Pressable onPress={resetAll} disabled={busy} style={s.resetBtn} testID="home-hero-reset">
            <Text style={{ color: luxe.rose, fontWeight: "700", fontSize: 13 }}>
              Réinitialiser (photos par défaut)
            </Text>
          </Pressable>
        ) : null}

        {msg ? (
          <Text
            testID="home-hero-msg"
            style={[s.msg, msg.startsWith("Erreur") && { color: "#B91C1C" }]}
          >
            {msg}
          </Text>
        ) : null}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  iconBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: "#fff",
    borderWidth: 1, borderColor: luxe.borderSoft,
    alignItems: "center", justifyContent: "center",
  },
  title: { fontSize: 22, fontWeight: "700", color: luxe.textHeading, letterSpacing: -0.4 },
  subtitle: { fontSize: 12, color: luxe.textMuted, marginTop: 2 },
  hint: { fontSize: 12, color: luxe.textMuted, marginBottom: spacing.md, lineHeight: 18 },
  empty: {
    alignItems: "center",
    gap: 8,
    padding: spacing.xl,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: luxe.borderSoft,
    backgroundColor: "#fff",
  },
  emptyTxt: { fontSize: 12, color: luxe.textMuted, textAlign: "center", lineHeight: 18 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#fff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: luxe.borderSoft,
    padding: 8,
    marginBottom: spacing.sm,
  },
  thumb: { flex: 1, height: 92, borderRadius: 10, backgroundColor: luxe.blushWash },
  rowActions: { gap: 6 },
  smallBtn: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: "#fff",
    borderWidth: 1, borderColor: luxe.borderSoft,
    alignItems: "center", justifyContent: "center",
  },
  addBtn: {
    marginTop: spacing.md,
    flexDirection: "row",
    gap: 8,
    height: 48,
    borderRadius: 24,
    backgroundColor: luxe.rose,
    alignItems: "center",
    justifyContent: "center",
  },
  addTxt: { color: "#fff", fontWeight: "700", fontSize: 14 },
  resetBtn: { marginTop: spacing.md, alignItems: "center", padding: 8 },
  msg: { marginTop: spacing.md, fontSize: 12, color: "#15803D", textAlign: "center" },
});
