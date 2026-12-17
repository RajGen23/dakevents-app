// Detailed ceremony page — date, time, venue, address, description,
// dress code, officiant + photo gallery.
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { apiFetch } from "@/src/auth";
import { luxe, spacing } from "@/src/theme";
import { useLang } from "@/src/i18n";
import { exportHtmlAsPdf, wrapPdf } from "@/src/utils/pdf";

export default function CeremonyPage() {
  return <DetailsPage kind="ceremony" />;
}

export function DetailsPage({ kind }: { kind: "ceremony" | "reception" }) {
  const router = useRouter();
  const { lang } = useLang();
  const [v, setV] = useState<any>({ photos: [] });
  const [busy, setBusy] = useState(true);
  const [photoUrl, setPhotoUrl] = useState("");

  const label = (en: string, fr: string) => (lang === "fr" ? fr : en);

  useEffect(() => {
    apiFetch<any>(`/wedding/${kind}`)
      .then((r) => setV({ photos: [], ...(r || {}) }))
      .finally(() => setBusy(false));
  }, [kind]);

  const save = async () => {
    try {
      await apiFetch(`/wedding/${kind}`, {
        method: "PUT",
        body: JSON.stringify(v),
      });
      Alert.alert(label("Saved", "Enregistré"), label("Details updated", "Détails mis à jour"));
    } catch (e: any) {
      Alert.alert("Error", String(e?.message || e));
    }
  };

  const addPhoto = () => {
    if (!photoUrl.trim()) return;
    setV({ ...v, photos: [...(v.photos || []), photoUrl.trim()] });
    setPhotoUrl("");
  };

  const removePhoto = (idx: number) => {
    setV({ ...v, photos: (v.photos || []).filter((_: any, i: number) => i !== idx) });
  };

  const exportPdf = async () => {
    const title = kind === "ceremony" ? label("Ceremony Details", "Détails de la cérémonie") : label("Reception Details", "Détails de la réception");
    const rows = [
      [label("Date", "Date"), v.date || "—"],
      [label("Time", "Heure"), v.time || "—"],
      [label("Venue", "Lieu"), v.venue || "—"],
      [label("Address", "Adresse"), v.address || "—"],
      [label("Dress Code", "Code vestimentaire"), v.dress_code || "—"],
      [label("Officiant", "Officiant"), v.officiant || "—"],
    ];
    if (kind === "reception") rows.push([label("Menu", "Menu"), v.menu || "—"], [label("Theme", "Thème"), v.theme || "—"]);
    const html = wrapPdf(title, `
      <h2>${title}</h2>
      <table>${rows.map(([k, val]) => `<tr><th style="width:200px">${k}</th><td>${val}</td></tr>`).join("")}</table>
      ${v.description ? `<h2>${label("Description", "Description")}</h2><p>${v.description}</p>` : ""}
    `);
    await exportHtmlAsPdf(html, `${kind}.pdf`);
  };

  if (busy) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={luxe.rose} /></View>;

  const title = kind === "ceremony" ? label("Ceremony", "Cérémonie") : label("Reception", "Réception");
  const icon = kind === "ceremony" ? "heart" : "sparkles";

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: luxe.bg }} edges={["top"]}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} style={s.iconBtn}>
          <Ionicons name="chevron-back" size={20} color={luxe.textHeading} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>❦ {title}</Text>
          <Text style={s.subtitle}>{kind === "ceremony" ? label("Plan your ceremony details", "Planifiez votre cérémonie") : label("Plan your reception", "Planifiez votre réception")}</Text>
        </View>
        <Pressable onPress={exportPdf} style={s.pdfBtn} testID={`${kind}-pdf-btn`}>
          <Ionicons name="document-text" size={14} color="#fff" />
          <Text style={s.pdfTxt}>PDF</Text>
        </Pressable>
      </View>

      <KeyboardAwareScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 100, gap: 14 }} bottomOffset={20}>
        <View style={s.row2}>
          <Field flex label={label("Date", "Date")} value={v.date} onChange={(x) => setV({ ...v, date: x })} placeholder="YYYY-MM-DD" />
          <Field flex label={label("Time", "Heure")} value={v.time} onChange={(x) => setV({ ...v, time: x })} placeholder="15:00" />
        </View>
        <Field label={label("Venue Name", "Nom du lieu")} value={v.venue} onChange={(x) => setV({ ...v, venue: x })} />
        <Field label={label("Address", "Adresse")} value={v.address} onChange={(x) => setV({ ...v, address: x })} multiline />
        <Field label={label("Description", "Description")} value={v.description} onChange={(x) => setV({ ...v, description: x })} multiline />
        <Field label={label("Dress Code", "Code vestimentaire")} value={v.dress_code} onChange={(x) => setV({ ...v, dress_code: x })} />
        {kind === "ceremony" ? (
          <Field label={label("Officiant", "Officiant")} value={v.officiant} onChange={(x) => setV({ ...v, officiant: x })} />
        ) : (
          <>
            <Field label={label("Menu", "Menu")} value={v.menu} onChange={(x) => setV({ ...v, menu: x })} multiline />
            <Field label={label("Theme", "Thème")} value={v.theme} onChange={(x) => setV({ ...v, theme: x })} />
          </>
        )}

        {/* Photos */}
        <View>
          <Text style={s.fieldLabel}>{label("Photos", "Photos")}</Text>
          <View style={{ flexDirection: "row", gap: 6 }}>
            <TextInput
              value={photoUrl}
              onChangeText={setPhotoUrl}
              placeholder={label("Paste photo URL…", "Coller l'URL d'une photo…")}
              placeholderTextColor={luxe.textMuted}
              style={[s.input, { flex: 1 }]}
            />
            <Pressable onPress={addPhoto} style={s.smallBtn}>
              <Ionicons name="add" size={18} color="#fff" />
            </Pressable>
          </View>
          {(v.photos || []).length > 0 && (
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
              {v.photos.map((p: string, idx: number) => (
                <View key={idx} style={s.photoCard}>
                  <Image source={{ uri: p }} style={{ width: "100%", height: "100%" }} />
                  <Pressable onPress={() => removePhoto(idx)} style={s.photoX}>
                    <Ionicons name="close" size={12} color="#fff" />
                  </Pressable>
                </View>
              ))}
            </View>
          )}
        </View>

        <Pressable onPress={save} style={s.saveBtn} testID={`${kind}-save-btn`}>
          <Ionicons name="checkmark" size={16} color="#fff" />
          <Text style={s.saveTxt}>{label("Save Changes", "Enregistrer")}</Text>
        </Pressable>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}

function Field({ label, value, onChange, multiline, placeholder, flex }: any) {
  return (
    <View style={flex ? { flex: 1 } : undefined}>
      <Text style={s.fieldLabel}>{label}</Text>
      <TextInput
        value={value || ""}
        onChangeText={onChange}
        multiline={multiline}
        placeholder={placeholder}
        placeholderTextColor={luxe.textMuted}
        style={[s.input, multiline && { minHeight: 70, textAlignVertical: "top" }]}
      />
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md },
  iconBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: "#fff", borderWidth: 1, borderColor: luxe.borderSoft, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 22, fontWeight: "700", color: luxe.textHeading, letterSpacing: -0.4 },
  subtitle: { fontSize: 12, color: luxe.textMuted, marginTop: 2 },
  pdfBtn: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: luxe.rose, borderRadius: 999 },
  pdfTxt: { color: "#fff", fontSize: 11, fontWeight: "700" },
  fieldLabel: { fontSize: 10, color: luxe.textMuted, fontWeight: "800", marginBottom: 4, letterSpacing: 0.5, textTransform: "uppercase" },
  input: { backgroundColor: "#fff", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: luxe.borderSoft, fontSize: 14, color: luxe.textHeading },
  row2: { flexDirection: "row", gap: 10 },
  smallBtn: { width: 44, height: 44, borderRadius: 12, backgroundColor: luxe.rose, alignItems: "center", justifyContent: "center" },
  photoCard: { width: 90, height: 90, borderRadius: 12, overflow: "hidden", backgroundColor: luxe.blushSoft },
  photoX: { position: "absolute", top: 4, right: 4, width: 22, height: 22, borderRadius: 11, backgroundColor: "rgba(0,0,0,0.65)", alignItems: "center", justifyContent: "center" },
  saveBtn: { marginTop: 10, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 8, backgroundColor: luxe.rose, paddingVertical: 14, borderRadius: 14 },
  saveTxt: { color: "#fff", fontWeight: "700", fontSize: 14 },
});
