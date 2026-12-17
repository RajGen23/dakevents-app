// Vendor gallery management — add / remove photos.
import { useCallback, useEffect, useState } from "react";
import { Alert, Dimensions, FlatList, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";

import { apiFetch } from "@/src/auth";
import { useLang } from "@/src/i18n";
import { colors, radii, spacing } from "@/src/theme";
import { Card, GradientButton, H1, Muted, useFabBottomOffset } from "@/src/ui";

const W = Dimensions.get("window").width;
const TILE = (W - spacing.lg * 2 - 12) / 2;

export default function VendorGallery() {
  const { t } = useLang();
  const router = useRouter();
  const fabBottom = useFabBottomOffset();
  const [gallery, setGallery] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await apiFetch<any>("/vendor-portal/leads");
      setGallery(r.vendor?.gallery || []);
    } catch {}
  }, []);
  useEffect(() => { load(); }, [load]);

  const pick = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) { Alert.alert(t("vp_permission_needed")); return; }
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, base64: true, quality: 0.6 });
    if (res.canceled || !res.assets?.[0]?.base64) return;
    setBusy(true);
    try {
      await apiFetch("/vendor-portal/gallery", { method: "POST", body: JSON.stringify({ image: `data:image/jpeg;base64,${res.assets[0].base64}` }) });
      load();
    } catch (e: any) { Alert.alert(t("vp_error"), e.message); } finally { setBusy(false); }
  };

  const remove = async (i: number) => {
    await apiFetch(`/vendor-portal/gallery?index=${i}`, { method: "DELETE" });
    load();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top"]}>
      <View style={{ flexDirection: "row", alignItems: "center", padding: spacing.lg, gap: 12 }}>
        <Pressable onPress={() => router.back()} testID="vp-gal-back"><Ionicons name="chevron-back" size={26} color={colors.textHeading} /></Pressable>
        <H1>{t("vp_gallery_title")}</H1>
      </View>
      <FlatList
        data={gallery.map((u, i) => ({ u, i }))}
        keyExtractor={(it) => `${it.i}-${it.u.slice(0, 30)}`}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={{ padding: spacing.lg, gap: 12, paddingBottom: 120 }}
        ListEmptyComponent={<Card><Muted>{t("vp_no_photos")}</Muted></Card>}
        renderItem={({ item }) => (
          <View style={{ width: TILE, height: TILE, borderRadius: radii.lg, overflow: "hidden", backgroundColor: colors.lightWash }}>
            <Image source={{ uri: item.u }} style={StyleSheet.absoluteFillObject} />
            <Pressable onPress={() => remove(item.i)} style={{ position: "absolute", top: 6, right: 6 }} testID={`vp-gal-del-${item.i}`}>
              <Ionicons name="close-circle" size={28} color="#fff" />
            </Pressable>
          </View>
        )}
      />
      <View style={{ position: "absolute", left: spacing.lg, right: spacing.lg, bottom: fabBottom }}>
        <GradientButton label={t("vp_add_photo")} onPress={pick} loading={busy} testID="vp-gal-add" icon={<Ionicons name="image" size={18} color="#fff" />} />
      </View>
    </SafeAreaView>
  );
}
