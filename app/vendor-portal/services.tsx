// Vendor services / packages management.
import { useCallback, useEffect, useState } from "react";
import { Alert, FlatList, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";

import { apiFetch } from "@/src/auth";
import { useLang } from "@/src/i18n";
import { colors, radii, spacing } from "@/src/theme";
import { Card, Field, GradientButton, H1, H2, Muted, useFabBottomOffset } from "@/src/ui";

type Service = { service_id: string; title: string; category: string; description: string; price: number; price_label: string; images: string[] };

const CATEGORIES = ["service", "product", "package"] as const;

export default function VendorServices() {
  const { t } = useLang();
  const router = useRouter();
  const fabBottom = useFabBottomOffset();
  const [items, setItems] = useState<Service[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Service | null>(null);
  const [form, setForm] = useState<any>({});

  const load = useCallback(async () => {
    try {
      const r = await apiFetch<{ items: Service[] }>("/vendor-portal/services");
      setItems(r.items);
    } catch {}
  }, []);
  useEffect(() => { load(); }, [load]);

  const newOne = () => { setEditing(null); setForm({ title: "", category: "service", description: "", price: 0, price_label: "", images: [] }); setOpen(true); };
  const edit = (s: Service) => { setEditing(s); setForm(s); setOpen(true); };

  const save = async () => {
    if (!form.title?.trim()) return;
    const body = { ...form, price: Number(form.price) || 0, images: form.images || [] };
    try {
      if (editing) await apiFetch(`/vendor-portal/services/${editing.service_id}`, { method: "PUT", body: JSON.stringify(body) });
      else await apiFetch("/vendor-portal/services", { method: "POST", body: JSON.stringify(body) });
      setOpen(false); load();
    } catch (e: any) { Alert.alert(t("vp_error"), e.message); }
  };

  const remove = async (id: string) => { await apiFetch(`/vendor-portal/services/${id}`, { method: "DELETE" }); load(); };

  const pickImg = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, base64: true, quality: 0.6 });
    if (res.canceled || !res.assets?.[0]?.base64) return;
    setForm({ ...form, images: [...(form.images || []), `data:image/jpeg;base64,${res.assets[0].base64}`] });
  };

  const catLabel = (c: string) => c === "product" ? t("vp_type_product") : c === "package" ? t("vp_type_package") : t("vp_type_service");

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top"]}>
      <View style={{ flexDirection: "row", alignItems: "center", padding: spacing.lg, gap: 12 }}>
        <Pressable onPress={() => router.back()} testID="vp-svc-back"><Ionicons name="chevron-back" size={26} color={colors.textHeading} /></Pressable>
        <H1>{t("vp_services_title")}</H1>
      </View>
      <FlatList
        data={items}
        keyExtractor={(i) => i.service_id}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 }}
        ListEmptyComponent={<Card><Muted>{t("vp_no_services")}</Muted></Card>}
        renderItem={({ item }) => (
          <Card style={{ marginBottom: spacing.sm }}>
            {item.images?.[0] ? <Image source={{ uri: item.images[0] }} style={{ width: "100%", height: 140, borderRadius: radii.md, marginBottom: 8 }} /> : null}
            <Text style={{ color: colors.primary, fontSize: 11, fontWeight: "700", letterSpacing: 0.8, textTransform: "uppercase" }}>{catLabel(item.category)}</Text>
            <Text style={{ fontSize: 16, fontWeight: "700", color: colors.textHeading }}>{item.title}</Text>
            {item.description ? <Muted style={{ marginTop: 4 }} numberOfLines={2}>{item.description}</Muted> : null}
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
              <Text style={{ color: colors.primary, fontWeight: "700" }}>{item.price_label || `${item.price.toLocaleString()} ₣`}</Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Pressable onPress={() => edit(item)} testID={`vp-svc-edit-${item.service_id}`}><Ionicons name="pencil" size={18} color={colors.primary} /></Pressable>
                <Pressable onPress={() => remove(item.service_id)} testID={`vp-svc-del-${item.service_id}`}><Ionicons name="trash" size={18} color={colors.error} /></Pressable>
              </View>
            </View>
          </Card>
        )}
      />
      <View style={{ position: "absolute", left: spacing.lg, right: spacing.lg, bottom: fabBottom }}>
        <GradientButton label={t("vp_add_service")} onPress={newOne} testID="vp-svc-add" />
      </View>

      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
          <KeyboardAwareScrollView
            contentContainerStyle={{ padding: spacing.lg }}
            keyboardShouldPersistTaps="handled"
            bottomOffset={24}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: spacing.md }}>
              <H2>{editing ? t("vp_modify") : t("vp_new_service")}</H2>
              <Pressable onPress={() => setOpen(false)}><Ionicons name="close" size={28} color={colors.textHeading} /></Pressable>
            </View>
            <Text style={{ color: colors.primary, fontWeight: "700", marginBottom: 6 }}>{t("vp_type")}</Text>
            <View style={{ flexDirection: "row", gap: 8, marginBottom: spacing.md }}>
              {CATEGORIES.map((c) => (
                <Pressable key={c} onPress={() => setForm({ ...form, category: c })}
                  style={[{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: "#fff", borderWidth: 1, borderColor: colors.borderSubtle },
                    form.category === c && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
                  <Text style={{ color: form.category === c ? "#fff" : colors.textBody, fontWeight: "600", textTransform: "capitalize" }}>{catLabel(c)}</Text>
                </Pressable>
              ))}
            </View>
            <Field label={t("vp_title")} value={form.title || ""} onChangeText={(v) => setForm({ ...form, title: v })} testID="vp-svc-title" />
            <Field label={t("description")} value={form.description || ""} onChangeText={(v) => setForm({ ...form, description: v })} multiline numberOfLines={4} style={{ minHeight: 90, textAlignVertical: "top" }} testID="vp-svc-desc" />
            <Field label={t("vp_price")} value={String(form.price ?? "")} onChangeText={(v) => setForm({ ...form, price: v })} keyboardType="numeric" testID="vp-svc-price" />
            <Field label={t("vp_price_label")} value={form.price_label || ""} onChangeText={(v) => setForm({ ...form, price_label: v })} testID="vp-svc-pricelabel" />

            <Text style={{ color: colors.primary, fontWeight: "700", marginTop: 6, marginBottom: 6 }}>{t("vp_images")}</Text>
            <ScrollView horizontal contentContainerStyle={{ gap: 8 }} showsHorizontalScrollIndicator={false}>
              {(form.images || []).map((u: string, i: number) => (
                <View key={i}>
                  <Image source={{ uri: u }} style={{ width: 90, height: 90, borderRadius: 12 }} />
                  <Pressable onPress={() => setForm({ ...form, images: form.images.filter((_: any, j: number) => j !== i) })}
                    style={{ position: "absolute", top: -6, right: -6 }}>
                    <Ionicons name="close-circle" size={22} color={colors.error} />
                  </Pressable>
                </View>
              ))}
              <Pressable onPress={pickImg} style={{ width: 90, height: 90, borderRadius: 12, backgroundColor: colors.lightWash, alignItems: "center", justifyContent: "center" }} testID="vp-svc-addimg">
                <Ionicons name="add" size={28} color={colors.primary} />
              </Pressable>
            </ScrollView>

            <View style={{ height: spacing.md }} />
            <GradientButton label={t("save")} onPress={save} testID="vp-svc-save" />
          </KeyboardAwareScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}
