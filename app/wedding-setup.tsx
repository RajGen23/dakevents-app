import { useEffect, useState } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { apiFetch } from "@/src/auth";
import { useLang } from "@/src/i18n";
import { colors, radii, spacing } from "@/src/theme";
import { Field, GradientButton } from "@/src/ui";

const HERO = "https://images.pexels.com/photos/32476128/pexels-photo-32476128.jpeg";

export default function WeddingSetup() {
  const { t } = useLang();
  const router = useRouter();
  const [form, setForm] = useState<any>({});
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const r = await apiFetch<{ wedding: any }>("/wedding");
        if (r.wedding) {
          setForm({
            ...r.wedding,
            wedding_date: r.wedding.wedding_date?.slice(0, 10),
          });
        } else {
          const d = new Date();
          d.setMonth(d.getMonth() + 6);
          setForm({
            bride_name: "",
            groom_name: "",
            wedding_date: d.toISOString().slice(0, 10),
            venue: "",
            estimated_budget: 5000000,
          });
        }
      } catch {}
    })();
  }, []);

  const save = async () => {
    setErr(null);
    if (!form.bride_name?.trim() || !form.groom_name?.trim() || !form.wedding_date) {
      setErr(t("required"));
      return;
    }
    setBusy(true);
    try {
      await apiFetch("/wedding", {
        method: "POST",
        body: JSON.stringify({
          bride_name: form.bride_name,
          groom_name: form.groom_name,
          wedding_date: new Date(form.wedding_date).toISOString(),
          venue: form.venue || "",
          estimated_budget: Number(form.estimated_budget) || 0,
        }),
      });
      router.back();
    } catch (e: any) {
      setErr(e.message || t("error_generic"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom"]}>
      <View style={s.hero}>
        <Image source={{ uri: HERO }} style={StyleSheet.absoluteFillObject} />
        <LinearGradient colors={["transparent", colors.overlay]} style={StyleSheet.absoluteFillObject} />
        <SafeAreaView style={{ flex: 1, justifyContent: "space-between", padding: spacing.lg }}>
          <Pressable onPress={() => router.back()} testID="wedding-back">
            <View style={s.back}>
              <Ionicons name="chevron-back" size={22} color="#fff" />
            </View>
          </Pressable>
          <View>
            <Text style={s.heroTitle}>{t("setup_wedding")}</Text>
          </View>
        </SafeAreaView>
      </View>
      <KeyboardAwareScrollView
        contentContainerStyle={{ padding: spacing.lg }}
        keyboardShouldPersistTaps="handled"
        bottomOffset={24}
        style={{ flex: 1 }}
      >
          <Field
            testID="ws-bride"
            label={t("bride_name")}
            value={form.bride_name || ""}
            onChangeText={(v) => setForm({ ...form, bride_name: v })}
          />
          <Field
            testID="ws-groom"
            label={t("groom_name")}
            value={form.groom_name || ""}
            onChangeText={(v) => setForm({ ...form, groom_name: v })}
          />
          <Field
            testID="ws-date"
            label={t("wedding_date") + " (YYYY-MM-DD)"}
            value={form.wedding_date || ""}
            onChangeText={(v) => setForm({ ...form, wedding_date: v })}
            autoCapitalize="none"
          />
          <Field
            testID="ws-venue"
            label={t("venue")}
            value={form.venue || ""}
            onChangeText={(v) => setForm({ ...form, venue: v })}
          />
          <Field
            testID="ws-budget"
            label={t("estimated_budget") + " (₣)"}
            value={String(form.estimated_budget ?? "")}
            onChangeText={(v) => setForm({ ...form, estimated_budget: v })}
            keyboardType="numeric"
          />
          {err ? <Text style={{ color: colors.error, marginBottom: spacing.sm }}>{err}</Text> : null}
        <GradientButton testID="ws-save" label={t("save")} onPress={save} loading={busy} />
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  hero: { height: 200, overflow: "hidden" },
  back: { width: 36, height: 36, borderRadius: 18, backgroundColor: "rgba(0,0,0,0.4)", alignItems: "center", justifyContent: "center" },
  heroTitle: { color: "#fff", fontSize: 28, fontWeight: "700" },
});
