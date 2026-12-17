// Admin — App-wide configuration (WhatsApp support + brand tagline + support email).
import { useEffect, useState } from "react";
import {
  ActivityIndicator, Pressable, ScrollView,
  StyleSheet, Text, TextInput, View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

import { apiFetch } from "@/src/auth";
import { luxe, spacing } from "@/src/theme";
import { AdminHeader } from "@/src/admin/AdminHeader";

type Config = {
  whatsapp_support: string;
  support_email: string;
  brand_tagline_fr: string;
  brand_tagline_en: string;
};

export default function AdminAppConfig() {
  const [state, setState] = useState<Config>({
    whatsapp_support: "", support_email: "",
    brand_tagline_fr: "", brand_tagline_en: "",
  });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<Config>(`/settings/app-config?t=${Date.now()}`)
      .then((r) => setState({
        whatsapp_support: r.whatsapp_support || "",
        support_email: r.support_email || "",
        brand_tagline_fr: r.brand_tagline_fr || "",
        brand_tagline_en: r.brand_tagline_en || "",
      }))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const save = async () => {
    setBusy(true); setMsg(null);
    try {
      await apiFetch(`/admin/settings/app-config`, {
        method: "PUT", body: JSON.stringify(state),
      });
      setMsg("Configuration enregistrée.");
    } catch (e: any) {
      setMsg(`Erreur : ${e.message}`);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
      <ActivityIndicator color={luxe.rose} />
    </View>
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: luxe.bg }} edges={["top"]}>
      <AdminHeader title="Paramètres de l'app" subtitle="WhatsApp support · slogan · email" />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 60 }}>
        {msg ? <Text style={s.msg}>{msg}</Text> : null}

        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Ionicons name="logo-whatsapp" size={16} color="#25D366" />
            <Text style={s.sectionTitle}>WhatsApp Support</Text>
          </View>
          <Text style={s.fieldLbl}>Numéro (format international, sans espaces)</Text>
          <TextInput
            value={state.whatsapp_support}
            onChangeText={(v) => setState((s) => ({ ...s, whatsapp_support: v }))}
            placeholder="+2250700000000"
            placeholderTextColor={luxe.textMuted}
            keyboardType="phone-pad"
            autoCapitalize="none"
            style={s.input}
            testID="cfg-whatsapp"
          />
          <Text style={s.hint}>
            Ce numéro reçoit les messages WhatsApp du bouton support dans l'app.
          </Text>
        </View>

        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Ionicons name="mail" size={16} color="#0EA5E9" />
            <Text style={s.sectionTitle}>Email de contact</Text>
          </View>
          <Text style={s.fieldLbl}>Adresse email de support</Text>
          <TextInput
            value={state.support_email}
            onChangeText={(v) => setState((s) => ({ ...s, support_email: v }))}
            placeholder="contact@dakevents.ci"
            placeholderTextColor={luxe.textMuted}
            keyboardType="email-address"
            autoCapitalize="none"
            style={s.input}
            testID="cfg-email"
          />
        </View>

        <View style={s.section}>
          <View style={s.sectionHeader}>
            <Ionicons name="ribbon" size={16} color={luxe.rose} />
            <Text style={s.sectionTitle}>Slogan de marque</Text>
          </View>
          <Text style={s.fieldLbl}>Slogan (Français)</Text>
          <TextInput
            value={state.brand_tagline_fr}
            onChangeText={(v) => setState((s) => ({ ...s, brand_tagline_fr: v }))}
            placeholder="Votre mariage, simplifié."
            placeholderTextColor={luxe.textMuted}
            style={s.input}
            testID="cfg-tagline-fr"
          />
          <Text style={s.fieldLbl}>Slogan (English)</Text>
          <TextInput
            value={state.brand_tagline_en}
            onChangeText={(v) => setState((s) => ({ ...s, brand_tagline_en: v }))}
            placeholder="Your wedding, simplified."
            placeholderTextColor={luxe.textMuted}
            style={s.input}
            testID="cfg-tagline-en"
          />
        </View>

        <Pressable onPress={save} disabled={busy} style={[s.saveBtn, busy && { opacity: 0.6 }]} testID="cfg-save">
          {busy ? <ActivityIndicator color="#fff" /> : (
            <>
              <Ionicons name="checkmark" size={16} color="#fff" />
              <Text style={s.saveBtnTxt}>Enregistrer</Text>
            </>
          )}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  msg: { fontSize: 12, color: luxe.rose, textAlign: "center", padding: 8 },
  section: {
    backgroundColor: "#fff", borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: luxe.borderSoft,
    marginBottom: 14,
  },
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 },
  sectionTitle: { fontSize: 14, fontWeight: "800", color: luxe.textHeading },
  fieldLbl: { fontSize: 11, fontWeight: "700", color: luxe.textMuted, marginTop: 8, marginBottom: 4 },
  hint: { fontSize: 10.5, color: luxe.textMuted, marginTop: 6, fontStyle: "italic" },
  input: {
    backgroundColor: luxe.bg, borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: luxe.borderSoft,
    fontSize: 13.5, color: luxe.textHeading,
  },
  saveBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    height: 48, borderRadius: 12, backgroundColor: luxe.rose, marginTop: 8,
  },
  saveBtnTxt: { color: "#fff", fontSize: 14, fontWeight: "800" },
});
