import { useCallback, useEffect, useState } from "react";
import { Alert, Image, Modal, Pressable, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import QRCode from "react-native-qrcode-svg";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import * as ImagePicker from "expo-image-picker";

import { apiFetch } from "@/src/auth";
import { invitationUrl } from "@/src/features";
import { useLang } from "@/src/i18n";
import { colors, radii, spacing } from "@/src/theme";
import { Card, Field, GradientButton, H1, H2, Muted, ui, useFabBottomOffset } from "@/src/ui";

type Invitation = {
  invitation_id: string;
  slug: string;
  title: string;
  message: string;
  cover_image?: string | null;
  event_date?: string;
  venue?: string;
};

export default function InvitationScreen() {
  const { t, lang } = useLang();
  const router = useRouter();
  const fabBottom = useFabBottomOffset();
  const [items, setItems] = useState<Invitation[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<Invitation | null>(null);
  const [form, setForm] = useState<Partial<Invitation>>({});

  const load = useCallback(async () => {
    try {
      const r = await apiFetch<{ items: Invitation[] }>("/invitations");
      setItems(r.items);
    } catch {}
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const newOne = () => {
    setForm({
      title: lang === "fr" ? "Notre mariage" : "Our wedding",
      message: lang === "fr" ? "Vous êtes invité(e) à célébrer notre union 💍" : "You are invited to celebrate our union 💍",
      event_date: "",
      venue: "",
      cover_image: null,
    });
    setOpen(true);
  };

  const pickCover = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(
          lang === "fr" ? "Permission requise" : "Permission required",
          lang === "fr" ? "Autorisez l'accès à la galerie pour choisir une photo." : "Please grant gallery access to pick a photo.",
        );
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        base64: true,
        quality: 0.7,
        allowsEditing: true,
        aspect: [4, 3],
      });
      if (res.canceled || !res.assets?.[0]?.base64) return;
      setForm((f) => ({ ...f, cover_image: `data:image/jpeg;base64,${res.assets![0].base64}` }));
    } catch (e: any) {
      Alert.alert("Erreur", e?.message || "Failed to pick image");
    }
  };

  const save = async () => {
    if (!form.title?.trim() || !form.message?.trim()) return;
    await apiFetch("/invitations", {
      method: "POST",
      body: JSON.stringify({
        title: form.title!,
        message: form.message!,
        cover_image: form.cover_image || null,
        event_date: form.event_date || null,
        venue: form.venue || "",
      }),
    });
    setOpen(false);
    load();
  };

  const remove = async (id: string) => {
    await apiFetch(`/invitations/${id}`, { method: "DELETE" });
    setActive(null);
    load();
  };

  const publicUrl = invitationUrl;

  const share = async (inv: Invitation) => {
    const url = publicUrl(inv.slug);
    await Share.share({
      message: `${inv.message || inv.title}\n\n${url}`,
    });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top"]}>
      <View style={{ flexDirection: "row", alignItems: "center", padding: spacing.lg, gap: 12 }}>
        <Pressable onPress={() => router.back()} testID="invitation-back">
          <Ionicons name="chevron-back" size={26} color={colors.textHeading} />
        </Pressable>
        <H1>{t("invitation")}</H1>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 }}>
        {items.length === 0 ? (
          <Card>
            <Muted>{t("empty_list")}</Muted>
          </Card>
        ) : (
          items.map((inv) => (
            <Pressable key={inv.invitation_id} onPress={() => setActive(inv)} testID={`invitation-${inv.invitation_id}`}>
              <LinearGradient
                colors={colors.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={s.card}
              >
                {inv.cover_image ? (
                  <Image
                    source={{ uri: inv.cover_image }}
                    style={s.cardCover}
                    resizeMode="cover"
                  />
                ) : null}
                <Text style={s.title}>{inv.title}</Text>
                <Text style={s.msg}>{inv.message}</Text>
                {inv.event_date ? <Text style={s.sub}>📅 {new Date(inv.event_date).toLocaleDateString()}</Text> : null}
                {inv.venue ? <Text style={s.sub}>📍 {inv.venue}</Text> : null}
                <Text style={s.tap}>{lang === "fr" ? "Toucher pour voir le QR & partager →" : "Tap to view QR & share →"}</Text>
              </LinearGradient>
            </Pressable>
          ))
        )}
      </ScrollView>

      <View style={[s.fab, { bottom: fabBottom }]}>
        <GradientButton testID="invitation-add-btn" label={`+ ${t("create_invitation")}`} onPress={newOne} />
      </View>

      {/* Create modal */}
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
          <KeyboardAwareScrollView
            contentContainerStyle={{ padding: spacing.lg }}
            keyboardShouldPersistTaps="handled"
            bottomOffset={24}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.lg }}>
              <H2>{t("create_invitation")}</H2>
              <Pressable onPress={() => setOpen(false)}>
                <Ionicons name="close" size={28} color={colors.textHeading} />
              </Pressable>
            </View>
            <Field
              testID="inv-input-title"
              label={t("invitation_title")}
              value={form.title || ""}
              onChangeText={(v) => setForm({ ...form, title: v })}
            />

            {/* Cover image picker */}
            <Text style={s.fieldLabel}>
              {lang === "fr" ? "Photo de couverture (optionnel)" : "Cover photo (optional)"}
            </Text>
            <View style={s.coverPickerRow}>
              <View style={s.coverPreviewWrap}>
                {form.cover_image ? (
                  <Image source={{ uri: form.cover_image }} style={s.coverPreview} resizeMode="cover" />
                ) : (
                  <View style={[s.coverPreview, { alignItems: "center", justifyContent: "center", backgroundColor: colors.lightWash }]}>
                    <Ionicons name="image-outline" size={22} color={colors.primary} />
                  </View>
                )}
              </View>
              <View style={{ flex: 1, gap: 8 }}>
                <Pressable onPress={pickCover} style={s.coverPickBtn} testID="inv-cover-pick">
                  <Ionicons name="cloud-upload" size={16} color="#fff" />
                  <Text style={s.coverPickBtnTxt}>
                    {form.cover_image
                      ? (lang === "fr" ? "Changer la photo" : "Change photo")
                      : (lang === "fr" ? "Ajouter une photo" : "Add a photo")}
                  </Text>
                </Pressable>
                {form.cover_image ? (
                  <Pressable
                    onPress={() => setForm((f) => ({ ...f, cover_image: null }))}
                    style={s.coverClearBtn}
                    testID="inv-cover-clear"
                  >
                    <Ionicons name="trash-outline" size={14} color={colors.primary} />
                    <Text style={s.coverClearBtnTxt}>
                      {lang === "fr" ? "Retirer" : "Remove"}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>

            <Field
              testID="inv-input-message"
              label={t("invitation_message")}
              value={form.message || ""}
              onChangeText={(v) => setForm({ ...form, message: v })}
              multiline
              numberOfLines={4}
            />
            <Field
              testID="inv-input-date"
              label={t("wedding_date") + " (YYYY-MM-DD)"}
              value={form.event_date || ""}
              onChangeText={(v) => setForm({ ...form, event_date: v })}
              autoCapitalize="none"
            />
            <Field
              testID="inv-input-venue"
              label={t("venue")}
              value={form.venue || ""}
              onChangeText={(v) => setForm({ ...form, venue: v })}
            />
            <GradientButton testID="inv-save-btn" label={t("save")} onPress={save} />
          </KeyboardAwareScrollView>
        </SafeAreaView>
      </Modal>

      {/* QR / share modal */}
      <Modal visible={!!active} animationType="fade" transparent onRequestClose={() => setActive(null)}>
        <View style={s.modalBg}>
          <View style={s.modalCard}>
            <Pressable onPress={() => setActive(null)} style={{ alignSelf: "flex-end" }}>
              <Ionicons name="close" size={26} color={colors.textHeading} />
            </Pressable>
            <H2 style={{ textAlign: "center" }}>{active?.title}</H2>
            <View style={{ alignItems: "center", marginVertical: spacing.lg }}>
              {active ? <QRCode value={publicUrl(active.slug)} size={220} color={colors.primary} /> : null}
            </View>
            <Muted style={{ textAlign: "center" }} numberOfLines={2}>
              {active ? publicUrl(active.slug) : ""}
            </Muted>
            <View style={{ height: spacing.md }} />
            <GradientButton
              testID="inv-share-btn"
              label={t("share_whatsapp")}
              onPress={() => active && share(active)}
              icon={<Ionicons name="logo-whatsapp" size={18} color="#fff" />}
            />
            <View style={{ height: spacing.sm }} />
            <Pressable
              onPress={() => active && remove(active.invitation_id)}
              style={{ padding: 12, alignItems: "center" }}
              testID="inv-del-btn"
            >
              <Text style={{ color: colors.error, fontWeight: "600" }}>{t("delete")}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  card: { borderRadius: radii.xl, padding: spacing.lg, marginBottom: spacing.md },
  cardCover: {
    width: "100%",
    height: 140,
    borderRadius: radii.lg,
    marginBottom: spacing.md,
    backgroundColor: "rgba(255,255,255,0.15)",
  },
  title: { color: "#fff", fontSize: 22, fontWeight: "700" },
  msg: { color: "rgba(255,255,255,0.95)", fontSize: 15, marginTop: 6 },
  sub: { color: "rgba(255,255,255,0.85)", fontSize: 13, marginTop: 6 },
  tap: { color: "rgba(255,255,255,0.85)", fontSize: 12, marginTop: 12, fontWeight: "600" },
  fab: { position: "absolute", left: spacing.lg, right: spacing.lg, bottom: spacing.lg },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", padding: spacing.lg },
  modalCard: { backgroundColor: "#fff", borderRadius: radii.xl, padding: spacing.lg },

  // Cover image picker (create/edit form)
  fieldLabel: { fontSize: 11, fontWeight: "700", color: colors.textMuted, marginBottom: 6, marginTop: 4 },
  coverPickerRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: "#fff", padding: 10,
    borderWidth: 1, borderColor: colors.borderSubtle, borderRadius: radii.md,
    marginBottom: spacing.md,
  },
  coverPreviewWrap: { width: 84, height: 64, borderRadius: 10, overflow: "hidden", backgroundColor: colors.lightWash },
  coverPreview: { width: "100%", height: "100%" },
  coverPickBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
    height: 38, borderRadius: 10, backgroundColor: colors.primary, paddingHorizontal: 12,
  },
  coverPickBtnTxt: { color: "#fff", fontSize: 12.5, fontWeight: "700" },
  coverClearBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4,
    paddingVertical: 4,
  },
  coverClearBtnTxt: { color: colors.primary, fontSize: 11.5, fontWeight: "600" },
});
