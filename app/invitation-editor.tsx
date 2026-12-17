// Invitation template editor — live HTML preview + form + PDF / share.
import { useEffect, useMemo, useState } from "react";
import { Alert, Image, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, Platform } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import * as ImagePicker from "expo-image-picker";
import * as Clipboard from "expo-clipboard";
import QRCode from "react-native-qrcode-svg";

import { apiFetch } from "@/src/auth";
import { invitationUrl } from "@/src/features";
import { useLang } from "@/src/i18n";
import { luxe, spacing } from "@/src/theme";
import { ScreenHeader, HeaderActionBtn } from "@/src/ui";
import { exportHtmlAsPdf } from "@/src/utils/pdf";
import { renderTemplateHtml, type InvitationTemplate } from "@/src/data/templates";
import { getTemplateAsync } from "@/src/data/templates-runtime";

export default function InvitationEditor() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { lang } = useLang();
  const [template, setTemplate] = useState<InvitationTemplate | null>(null);
  const [loading, setLoading] = useState(true);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [qrLink, setQrLink] = useState<string | null>(null);

  // Async load (custom DB templates or builtin)
  useEffect(() => {
    let cancelled = false;
    getTemplateAsync(String(id))
      .then((t) => {
        if (cancelled) return;
        setTemplate(t || null);
        if (t) {
          const init: Record<string, string> = {};
          for (const f of t.fields) init[f.key] = f.default;
          setValues(init);
        }
      })
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [id]);

  if (loading) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: luxe.bg }}>
        <ScreenHeader title="" onBack={() => router.back()} />
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ color: luxe.textMuted }}>{lang === "fr" ? "Chargement..." : "Loading..."}</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!template) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: luxe.bg }}>
        <ScreenHeader title="" onBack={() => router.back()} />
        <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: spacing.lg, gap: 12 }}>
          <Ionicons name="alert-circle" size={56} color={luxe.textMuted} />
          <Text style={{ fontSize: 16, fontWeight: "700", color: luxe.textHeading }}>{lang === "fr" ? "Template introuvable" : "Template not found"}</Text>
          <Pressable onPress={() => router.replace("/invitation-templates" as any)} style={{ paddingHorizontal: 20, paddingVertical: 10, borderRadius: 999, backgroundColor: luxe.rose }}>
            <Text style={{ color: "#fff", fontWeight: "700" }}>{lang === "fr" ? "Retour aux templates" : "Back to templates"}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const renderedHtml = renderTemplateHtml(template, values);

  const saveAndShare = async (action: "pdf" | "whatsapp" | "link" | "qr" | "save") => {
    setBusy(true);
    try {
      // Save to the invitations collection
      const fileName = `${template.id}-${Date.now().toString(36)}.pdf`;
      let link = "";
      const title = lang === "fr" ? template.name_fr : template.name_en;
      try {
        const saved = await apiFetch<{ invitation: { slug: string } }>("/invitations", {
          method: "POST",
          body: JSON.stringify({
            title,
            event_date: values.date || null,
            location: values.venue || null,
            description: values.message || null,
            cover_image: null,
            theme: template.id,
            custom: values,
          }),
        });
        link = invitationUrl(saved.invitation.slug);
      } catch (e) {
        // A PDF can still be exported offline; links need the saved invitation.
        if (action !== "pdf") throw e;
      }

      if (action === "pdf") {
        await exportHtmlAsPdf(renderedHtml, fileName);
      } else if (action === "whatsapp") {
        const text = encodeURIComponent(`${title}\n\n${values.message || ""}\n\n${values.date || ""}\n${values.venue || ""}\n\n${link}`);
        if (Platform.OS === "web") window.open(`https://wa.me/?text=${text}`, "_blank");
        else await Linking.openURL(`https://wa.me/?text=${text}`);
      } else if (action === "link") {
        await Clipboard.setStringAsync(link);
        Alert.alert(lang === "fr" ? "Lien copié" : "Link copied", link);
      } else if (action === "qr") {
        setQrLink(link);
      } else if (action === "save") {
        Alert.alert(lang === "fr" ? "Enregistré" : "Saved", lang === "fr" ? "Votre invitation est dans Mes invitations." : "Your invitation is saved.");
      }
    } catch (e: any) {
      Alert.alert("Erreur", e.message || "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: luxe.bg }} edges={["top"]}>
      <ScreenHeader
        title={lang === "fr" ? template.name_fr : template.name_en}
        subtitle={lang === "fr" ? "Personnalisation en direct" : "Live customization"}
        onBack={() => router.back()}
        actions={
          <HeaderActionBtn icon="share-social" label={lang === "fr" ? "Partager" : "Share"} color={luxe.rose} onPress={() => saveAndShare("pdf")} testID="tmpl-share" />
        }
      />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 100 }}>
        {/* Preview */}
        <View style={s.previewWrap} testID="tmpl-preview">
          {Platform.OS === "web" ? (
            // Use an iframe on web for proper HTML rendering
            // @ts-ignore
            <iframe srcDoc={renderedHtml} style={{ width: "100%", height: 560, border: 0, borderRadius: 16, background: "#fff" }} title="preview" />
          ) : (
            <View style={{ height: 560, borderRadius: 16, overflow: "hidden", backgroundColor: "#fff" }}>
              <WebView originWhitelist={["*"]} source={{ html: renderedHtml }} style={{ flex: 1 }} />
            </View>
          )}
        </View>

        {/* Form */}
        <View style={{ marginTop: spacing.lg, gap: 12 }}>
          <Text style={s.formLabel}>{lang === "fr" ? "Personnaliser" : "Customize"}</Text>
          {template.fields.map((f) => {
            if (f.type === "image") {
              const uri = values[f.key] ?? f.default;
              const pickImage = async () => {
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
                    aspect: [4, 5],
                  });
                  if (res.canceled || !res.assets?.[0]?.base64) return;
                  const dataUri = `data:image/jpeg;base64,${res.assets[0].base64}`;
                  setValues((prev) => ({ ...prev, [f.key]: dataUri }));
                } catch (e: any) {
                  Alert.alert("Erreur", e?.message || "Failed to pick image");
                }
              };
              const clearImage = () => setValues((prev) => ({ ...prev, [f.key]: "" }));
              return (
                <View key={f.key}>
                  <Text style={s.fieldLabel}>{lang === "fr" ? f.label_fr : f.label_en}</Text>
                  <View style={s.imgPickerRow}>
                    <View style={s.imgPreviewWrap}>
                      {uri ? (
                        <Image source={{ uri }} style={s.imgPreview} resizeMode="cover" />
                      ) : (
                        <View style={[s.imgPreview, { alignItems: "center", justifyContent: "center", backgroundColor: luxe.blushWash }]}>
                          <Ionicons name="image" size={22} color={luxe.rose} />
                        </View>
                      )}
                    </View>
                    <View style={{ flex: 1, gap: 8 }}>
                      <Pressable onPress={pickImage} style={s.imgPickBtn} testID={`tmpl-field-${f.key}-pick`}>
                        <Ionicons name="cloud-upload" size={16} color="#fff" />
                        <Text style={s.imgPickBtnTxt}>
                          {uri && uri.startsWith("data:")
                            ? (lang === "fr" ? "Changer la photo" : "Change photo")
                            : (lang === "fr" ? "Choisir une photo" : "Choose a photo")}
                        </Text>
                      </Pressable>
                      {uri && uri.startsWith("data:") ? (
                        <Pressable onPress={clearImage} style={s.imgClearBtn} testID={`tmpl-field-${f.key}-clear`}>
                          <Ionicons name="trash-outline" size={14} color={luxe.rose} />
                          <Text style={s.imgClearBtnTxt}>{lang === "fr" ? "Utiliser l'image par défaut" : "Reset default"}</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                </View>
              );
            }
            return (
              <View key={f.key}>
                <Text style={s.fieldLabel}>{lang === "fr" ? f.label_fr : f.label_en}</Text>
                <TextInput
                  value={values[f.key] ?? ""}
                  onChangeText={(v) => setValues((s) => ({ ...s, [f.key]: v }))}
                  placeholder={f.default}
                  placeholderTextColor={luxe.textMuted}
                  multiline={!!f.multiline}
                  numberOfLines={f.multiline ? 3 : 1}
                  style={[s.input, f.multiline && { minHeight: 80, textAlignVertical: "top" }]}
                  testID={`tmpl-field-${f.key}`}
                />
              </View>
            );
          })}
        </View>

        {/* Share actions */}
        <Text style={[s.formLabel, { marginTop: spacing.lg }]}>{lang === "fr" ? "Partager / Exporter" : "Share / Export"}</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 }}>
          <ShareBtn icon="document-text" color="#D6577A" label="PDF" onPress={() => saveAndShare("pdf")} testID="tmpl-pdf" />
          <ShareBtn icon="logo-whatsapp" color="#25D366" label="WhatsApp" onPress={() => saveAndShare("whatsapp")} testID="tmpl-wa" />
          <ShareBtn icon="link" color="#0EA5E9" label={lang === "fr" ? "Copier le lien" : "Copy link"} onPress={() => saveAndShare("link")} testID="tmpl-link" />
          <ShareBtn icon="qr-code" color="#A347B5" label="QR" onPress={() => saveAndShare("qr")} testID="tmpl-qr" />
          <ShareBtn icon="bookmark" color="#10A37F" label={lang === "fr" ? "Enregistrer" : "Save"} onPress={() => saveAndShare("save")} testID="tmpl-save" />
        </View>

        {/* Guest list shortcut */}
        <Pressable onPress={() => router.push("/(tabs)/guests" as any)} style={s.guestRow} testID="tmpl-guests">
          <Ionicons name="people" size={20} color={luxe.rose} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 13, fontWeight: "700", color: luxe.textHeading }}>{lang === "fr" ? "Gérer la liste d'invités" : "Manage guest list"}</Text>
            <Text style={{ fontSize: 11, color: luxe.textMuted, marginTop: 2 }}>{lang === "fr" ? "Envoyez à votre carnet d'invités" : "Send to your guest book"}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={luxe.textMuted} />
        </Pressable>
      </ScrollView>

      <Modal visible={!!qrLink} transparent animationType="fade" onRequestClose={() => setQrLink(null)}>
        <Pressable style={s.qrBg} onPress={() => setQrLink(null)}>
          <View style={s.qrCard} testID="tmpl-qr-modal">
            {qrLink ? <QRCode value={qrLink} size={220} color={luxe.textHeading} /> : null}
            <Text style={s.qrTxt}>
              {lang === "fr" ? "Vos invités scannent ce code pour ouvrir l'invitation." : "Guests scan this code to open the invitation."}
            </Text>
            <Text style={s.qrClose}>{lang === "fr" ? "Fermer" : "Close"}</Text>
          </View>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}

function ShareBtn({ icon, label, color, onPress, testID }: { icon: any; label: string; color: string; onPress: () => void; testID?: string }) {
  return (
    <Pressable onPress={onPress} testID={testID} style={[s.shareBtn, { backgroundColor: color }]}>
      <Ionicons name={icon} size={14} color="#fff" />
      <Text style={s.shareBtnTxt}>{label}</Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  qrBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center", padding: spacing.lg },
  qrCard: { backgroundColor: "#fff", borderRadius: 20, padding: 28, alignItems: "center", gap: 18, maxWidth: 320 },
  qrTxt: { fontSize: 14, lineHeight: 20, color: luxe.textBody, textAlign: "center" },
  qrClose: { fontSize: 15, fontWeight: "700", color: luxe.rose, paddingVertical: 6 },
  previewWrap: { borderRadius: 18, overflow: "hidden", borderWidth: 1, borderColor: luxe.borderSoft, backgroundColor: "#fff" },
  formLabel: { fontSize: 11, fontWeight: "800", color: luxe.rose, letterSpacing: 0.8, textTransform: "uppercase" },
  fieldLabel: { fontSize: 11, fontWeight: "600", color: luxe.textMuted, marginBottom: 4 },
  input: { backgroundColor: "#fff", borderRadius: 12, padding: 12, borderWidth: 1, borderColor: luxe.borderSoft, fontSize: 14, color: luxe.textHeading },
  shareBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, height: 38, borderRadius: 999 },
  shareBtnTxt: { color: "#fff", fontSize: 12, fontWeight: "700" },
  guestRow: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 14, backgroundColor: "#fff", borderWidth: 1, borderColor: luxe.borderSoft, marginTop: spacing.lg },

  // Image picker (for image-type template fields)
  imgPickerRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    backgroundColor: "#fff", padding: 10,
    borderWidth: 1, borderColor: luxe.borderSoft, borderRadius: 12,
  },
  imgPreviewWrap: { width: 72, height: 90, borderRadius: 10, overflow: "hidden", backgroundColor: luxe.blushWash },
  imgPreview: { width: "100%", height: "100%" },
  imgPickBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
    height: 40, borderRadius: 10, backgroundColor: luxe.rose,
    paddingHorizontal: 12,
  },
  imgPickBtnTxt: { color: "#fff", fontSize: 12.5, fontWeight: "700" },
  imgClearBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4,
    paddingVertical: 6,
  },
  imgClearBtnTxt: { color: luxe.rose, fontSize: 11.5, fontWeight: "600" },
});
