// Vendor profile editor — logo, cover, description, contact, socials.
import { useCallback, useEffect, useState } from "react";
import { Alert, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";

import { apiFetch } from "@/src/auth";
import { useLang } from "@/src/i18n";
import { colors, radii, spacing } from "@/src/theme";
import { Field, GradientButton, H1, Muted } from "@/src/ui";

async function pickImage(t: (k: any) => string): Promise<string | null> {
  const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!perm.granted) { Alert.alert(t("vp_permission_needed")); return null; }
  const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, base64: true, quality: 0.6 });
  if (res.canceled || !res.assets?.[0]?.base64) return null;
  return `data:image/jpeg;base64,${res.assets[0].base64}`;
}

export default function VendorProfileEdit() {
  const { t } = useLang();
  const router = useRouter();
  const [form, setForm] = useState<any>({});
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await apiFetch<any>("/vendor-portal/leads");
      if (r.vendor) setForm(r.vendor);
    } catch {}
  }, []);
  useEffect(() => { load(); }, [load]);

  const save = async () => {
    setBusy(true);
    try {
      const social = { instagram: form.social?.instagram || "", facebook: form.social?.facebook || "", tiktok: form.social?.tiktok || "" };
      await apiFetch("/vendor-portal/profile", { method: "PUT", body: JSON.stringify({ ...form, social }) });
      Alert.alert("✅", t("vp_profile_saved"));
      router.back();
    } catch (e: any) { Alert.alert(t("vp_error"), e.message); } finally { setBusy(false); }
  };

  const set = (k: string, v: any) => setForm({ ...form, [k]: v });
  const setSocial = (k: string, v: any) => setForm({ ...form, social: { ...(form.social || {}), [k]: v } });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top"]}>
      <View style={{ flexDirection: "row", alignItems: "center", padding: spacing.lg, gap: 12 }}>
        <Pressable onPress={() => router.back()} testID="vp-profile-back"><Ionicons name="chevron-back" size={26} color={colors.textHeading} /></Pressable>
        <H1>{t("vp_tile_profile")}</H1>
      </View>
      <KeyboardAwareScrollView
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 }}
        keyboardShouldPersistTaps="handled"
        bottomOffset={24}
      >
        <Text style={{ fontWeight: "700", color: colors.primary, marginBottom: 6 }}>{t("vp_cover")}</Text>
        <Pressable onPress={async () => { const i = await pickImage(t); if (i) set("cover", i); }} style={s.cover} testID="vp-pick-cover">
          {form.cover ? <Image source={{ uri: form.cover }} style={StyleSheet.absoluteFillObject} /> : <Muted>{t("vp_tap_to_add")}</Muted>}
        </Pressable>

        <Text style={{ fontWeight: "700", color: colors.primary, marginTop: spacing.md, marginBottom: 6 }}>{t("vp_logo")}</Text>
        <Pressable onPress={async () => { const i = await pickImage(t); if (i) set("logo", i); }} style={s.logo} testID="vp-pick-logo">
          {form.logo ? <Image source={{ uri: form.logo }} style={{ width: 100, height: 100, borderRadius: 50 }} /> : <Ionicons name="camera" size={28} color={colors.primary} />}
        </Pressable>

        <View style={{ height: spacing.md }} />
        <Field label={t("name")} value={form.name || ""} onChangeText={(v) => set("name", v)} testID="vp-name" />
        <Field label={t("vp_slogan")} value={form.slogan || ""} onChangeText={(v) => set("slogan", v)} testID="vp-slogan" />
        <Field label={t("description")} value={form.description || ""} onChangeText={(v) => set("description", v)} multiline numberOfLines={5} style={{ minHeight: 110, textAlignVertical: "top" }} testID="vp-desc" />
        <Field label={t("phone")} value={form.phone || ""} onChangeText={(v) => set("phone", v)} keyboardType="phone-pad" testID="vp-phone" />
        <Field label={t("vp_whatsapp")} value={form.whatsapp || ""} onChangeText={(v) => set("whatsapp", v)} keyboardType="phone-pad" testID="vp-wa" />
        <Field label={t("email")} value={form.email || ""} onChangeText={(v) => set("email", v)} keyboardType="email-address" autoCapitalize="none" testID="vp-email" />
        <Field label={t("vp_website")} value={form.website || ""} onChangeText={(v) => set("website", v)} autoCapitalize="none" testID="vp-site" />
        <Field label={t("region")} value={form.region || ""} onChangeText={(v) => set("region", v)} testID="vp-region" />
        <Field label={t("vp_address")} value={form.address || ""} onChangeText={(v) => set("address", v)} testID="vp-address" />
        <Field label={t("vp_price_range")} value={form.price_range || ""} onChangeText={(v) => set("price_range", v)} testID="vp-price" />

        <Text style={{ fontWeight: "700", color: colors.primary, marginTop: spacing.md, marginBottom: 6 }}>{t("vp_socials")}</Text>
        <Field label="Instagram" value={form.social?.instagram || ""} onChangeText={(v) => setSocial("instagram", v)} autoCapitalize="none" testID="vp-ig" />
        <Field label="Facebook" value={form.social?.facebook || ""} onChangeText={(v) => setSocial("facebook", v)} autoCapitalize="none" testID="vp-fb" />
        <Field label="TikTok" value={form.social?.tiktok || ""} onChangeText={(v) => setSocial("tiktok", v)} autoCapitalize="none" testID="vp-tt" />

        <View style={{ height: spacing.md }} />
        <GradientButton label={t("save")} onPress={save} loading={busy} testID="vp-save" />
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  cover: { width: "100%", height: 140, borderRadius: radii.lg, backgroundColor: colors.lightWash, alignItems: "center", justifyContent: "center", overflow: "hidden" },
  logo: { width: 100, height: 100, borderRadius: 50, backgroundColor: colors.lightWash, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#fff" },
});
