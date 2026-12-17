import { useCallback, useEffect, useState } from "react";
import { Alert, Dimensions, FlatList, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { apiFetch } from "@/src/auth";
import { useLang } from "@/src/i18n";
import { colors, radii, spacing } from "@/src/theme";
import { Card, GradientButton, H1, Muted, useFabBottomOffset } from "@/src/ui";

type Photo = {
  photo_id: string;
  album: string;
  image_base64: string;
  caption?: string;
};

const W = Dimensions.get("window").width;
const TILE = (W - spacing.lg * 2 - 12) / 2;

export default function Gallery() {
  const { t } = useLang();
  const router = useRouter();
  const fabBottom = useFabBottomOffset();
  const [items, setItems] = useState<Photo[]>([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await apiFetch<{ items: Photo[] }>("/gallery");
      setItems(r.items);
    } catch {}
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const pick = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permission requise", "Veuillez autoriser l'accès aux photos");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      base64: true,
      quality: 0.6,
    });
    if (res.canceled || !res.assets?.[0]?.base64) return;
    setBusy(true);
    try {
      await apiFetch("/gallery", {
        method: "POST",
        body: JSON.stringify({
          album: "Main",
          image_base64: `data:image/jpeg;base64,${res.assets[0].base64}`,
          caption: "",
        }),
      });
      load();
    } catch (e: any) {
      Alert.alert("Erreur", e.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id: string) => {
    await apiFetch(`/gallery/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top"]}>
      <View style={{ flexDirection: "row", alignItems: "center", padding: spacing.lg, gap: 12 }}>
        <Pressable onPress={() => router.back()} testID="gallery-back">
          <Ionicons name="chevron-back" size={26} color={colors.textHeading} />
        </Pressable>
        <H1>{t("gallery")}</H1>
      </View>

      <FlatList
        data={items}
        keyExtractor={(i) => i.photo_id}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={{ padding: spacing.lg, gap: 12, paddingBottom: 120 }}
        ListEmptyComponent={
          <Card>
            <Muted>{t("empty_list")}</Muted>
          </Card>
        }
        renderItem={({ item }) => (
          <View style={[s.tile, { width: TILE, height: TILE }]}>
            <Image source={{ uri: item.image_base64 }} style={StyleSheet.absoluteFillObject} />
            <Pressable onPress={() => remove(item.photo_id)} style={s.delBtn} testID={`photo-del-${item.photo_id}`}>
              <Ionicons name="close-circle" size={26} color="#fff" />
            </Pressable>
          </View>
        )}
      />

      <View style={[s.fab, { bottom: fabBottom }]}>
        <GradientButton
          testID="gallery-add-btn"
          label={t("upload_photo")}
          onPress={pick}
          loading={busy}
          icon={<Ionicons name="image" size={18} color="#fff" />}
        />
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  tile: { borderRadius: radii.lg, backgroundColor: colors.lightWash, overflow: "hidden" },
  delBtn: { position: "absolute", top: 6, right: 6, padding: 4 },
  fab: { position: "absolute", left: spacing.lg, right: spacing.lg, bottom: spacing.lg },
});
