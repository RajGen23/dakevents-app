// Admin Template Form — create/edit a CUSTOM invitation template (HTML editor).
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";

import { apiFetch } from "@/src/auth";
import { luxe, spacing } from "@/src/theme";
import { AdminHeader } from "@/src/admin/AdminHeader";
import { CATEGORY_META, type TemplateCategory } from "@/src/data/templates";

type Field = { key: string; label_fr: string; label_en: string; default: string; multiline?: boolean; type?: "text" | "image" };

type Form = {
  template_id?: string;
  category: TemplateCategory;
  name_fr: string;
  name_en: string;
  thumbnail: string;
  is_premium: boolean;
  active: boolean;
  fields: Field[];
  html: string;
};

const CATEGORIES = Object.keys(CATEGORY_META) as TemplateCategory[];

const DEFAULT_HTML = `<!doctype html><html><head><meta charset="utf-8"/>
<style>
  * { box-sizing:border-box; margin:0; padding:0; }
  body { font-family:-apple-system,'Helvetica Neue',Helvetica,Arial,sans-serif; background:#fff4f6; }
  .card { width: 360px; margin: 24px auto; background: #fff; border-radius:18px; padding: 32px 24px; text-align:center; border:1px solid #fbcfe8; position:relative; overflow:hidden; }
  h1 { color:#9d2e4f; font-size:24px; margin-bottom: 8px; }
  p  { color:#4a4a4a; font-size: 13px; line-height:1.5; }
  .names { font-size: 20px; font-weight:700; color:#9d2e4f; margin: 16px 0; }
  .date { color:#D6577A; font-weight:700; margin-top: 8px; }
</style></head><body>
<div class="card">
  {{pattern_overlay}}
  <h1>{{title}}</h1>
  <p>{{intro}}</p>
  <div class="names">{{names}}</div>
  <div class="date">{{date}}</div>
</div>
</body></html>`;

export default function AdminTemplateForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const isNew = !id || id === "new";
  const [form, setForm] = useState<Form>({
    category: "wedding",
    name_fr: "",
    name_en: "",
    thumbnail: "",
    is_premium: false,
    active: true,
    fields: [
      { key: "title", label_fr: "Titre", label_en: "Title", default: "Notre mariage" },
      { key: "names", label_fr: "Noms", label_en: "Names", default: "Marie & Jean" },
      { key: "intro", label_fr: "Introduction", label_en: "Intro", default: "Nous nous marions", multiline: true },
      { key: "date", label_fr: "Date", label_en: "Date", default: "15 juin 2027" },
    ],
    html: DEFAULT_HTML,
  });
  const [busy, setBusy] = useState(!isNew);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (isNew) return;
    try {
      const r = await apiFetch<{ template: Form }>(`/admin/templates/custom/${id}`);
      setForm(r.template);
    } catch (e: any) {
      Alert.alert("Erreur", e?.message || "load");
      router.back();
    } finally {
      setBusy(false);
    }
  }, [id, isNew, router]);

  useEffect(() => { load(); }, [load]);

  const update = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const updateField = (i: number, k: keyof Field, v: any) => {
    setForm((f) => {
      const fields = [...f.fields];
      fields[i] = { ...fields[i], [k]: v };
      return { ...f, fields };
    });
  };
  const addField = () => update("fields", [...form.fields, { key: "field_" + (form.fields.length + 1), label_fr: "", label_en: "", default: "" }]);
  const removeField = (i: number) => update("fields", form.fields.filter((_, k) => k !== i));

  const save = async () => {
    if (!form.name_fr.trim() || !form.name_en.trim()) return Alert.alert("Noms (FR + EN) requis");
    if (!form.html.trim()) return Alert.alert("HTML requis");
    setSaving(true);
    try {
      if (isNew) {
        await apiFetch("/admin/templates/custom", { method: "POST", body: JSON.stringify(form) });
      } else {
        await apiFetch(`/admin/templates/custom/${id}`, { method: "PUT", body: JSON.stringify(form) });
      }
      router.back();
    } catch (e: any) {
      Alert.alert("Erreur", e?.message || "save");
    } finally {
      setSaving(false);
    }
  };

  if (busy) {
    return <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={luxe.rose} /></View>;
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: luxe.bg }}>
      <AdminHeader title={isNew ? "New Template" : "Edit Template"} subtitle={isNew ? "Create a custom invitation" : id} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 80 }}>
        <Section title="Thumbnail (URL)">
          <TextInput value={form.thumbnail} onChangeText={(v) => update("thumbnail", v)} placeholder="https://images.unsplash.com/..." style={s.input} autoCapitalize="none" />
          {form.thumbnail ? <Image source={{ uri: form.thumbnail }} style={s.thumbPreview} /> : null}
        </Section>
        <Row>
          <Section title="Name (FR)" style={{ flex: 1 }}>
            <TextInput value={form.name_fr} onChangeText={(v) => update("name_fr", v)} placeholder="Mariage Royal" style={s.input} />
          </Section>
          <Section title="Name (EN)" style={{ flex: 1 }}>
            <TextInput value={form.name_en} onChangeText={(v) => update("name_en", v)} placeholder="Royal Wedding" style={s.input} />
          </Section>
        </Row>
        <Section title="Category">
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {CATEGORIES.map((c) => {
              const sel = form.category === c;
              return (
                <Pressable key={c} onPress={() => update("category", c)} style={[s.chip, sel && s.chipSel]}>
                  <Text style={[s.chipTxt, sel && { color: "#fff" }]}>{CATEGORY_META[c].en}</Text>
                </Pressable>
              );
            })}
          </View>
        </Section>
        <View style={s.switchRow}>
          <Text style={s.label}>Premium</Text>
          <Switch value={form.is_premium} onValueChange={(v) => update("is_premium", v)} />
        </View>
        <View style={s.switchRow}>
          <Text style={s.label}>Active</Text>
          <Switch value={form.active} onValueChange={(v) => update("active", v)} />
        </View>
        <Section title="Fields (placeholders the user can edit)">
          {form.fields.map((f, i) => (
            <View key={i} style={s.fieldCard}>
              <View style={{ flexDirection: "row", gap: 6 }}>
                <TextInput value={f.key} onChangeText={(v) => updateField(i, "key", v.replace(/[^a-z0-9_]/gi, ""))} placeholder="key" style={[s.input, { flex: 1 }]} autoCapitalize="none" />
                <TextInput value={f.label_fr} onChangeText={(v) => updateField(i, "label_fr", v)} placeholder="Label FR" style={[s.input, { flex: 1 }]} />
                <TextInput value={f.label_en} onChangeText={(v) => updateField(i, "label_en", v)} placeholder="Label EN" style={[s.input, { flex: 1 }]} />
              </View>
              <View style={{ flexDirection: "row", gap: 6, marginTop: 6, alignItems: "center" }}>
                <TextInput value={f.default} onChangeText={(v) => updateField(i, "default", v)} placeholder="Default value" style={[s.input, { flex: 1 }]} multiline={f.multiline} />
                <Pressable onPress={() => updateField(i, "type", f.type === "image" ? "text" : "image")} style={[s.toggleSmall, f.type === "image" && s.toggleSmallSel]}>
                  <Text style={{ fontSize: 10, color: f.type === "image" ? "#fff" : luxe.textMuted, fontWeight: "700" }}>IMG</Text>
                </Pressable>
                <Pressable onPress={() => removeField(i)} style={s.tierDel}>
                  <Ionicons name="trash" size={14} color="#DC2626" />
                </Pressable>
              </View>
            </View>
          ))}
          <Pressable onPress={addField} style={s.addTier}>
            <Ionicons name="add" size={16} color={luxe.rose} />
            <Text style={{ color: luxe.rose, fontWeight: "700", fontSize: 12 }}>Add field</Text>
          </Pressable>
        </Section>
        <Section title={`HTML (use {{key}} placeholders + {{pattern_overlay}})`}>
          <TextInput
            value={form.html}
            onChangeText={(v) => update("html", v)}
            multiline
            style={[s.input, { minHeight: 220, fontFamily: Platform.OS === "ios" ? "Courier" : "monospace", fontSize: 11, textAlignVertical: "top" }]}
            autoCapitalize="none"
          />
        </Section>
        <Pressable onPress={save} disabled={saving} style={[s.saveBtn, saving && { opacity: 0.5 }]} testID="tpl-save">
          {saving ? <ActivityIndicator color="#fff" /> : <Text style={s.saveTxt}>{isNew ? "Create template" : "Save changes"}</Text>}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Section({ title, children, style }: { title: string; children: any; style?: any }) {
  return <View style={[{ marginBottom: 12 }, style]}><Text style={s.sectionTitle}>{title}</Text>{children}</View>;
}
function Row({ children }: { children: any }) { return <View style={{ flexDirection: "row", gap: 10 }}>{children}</View>; }

const s = StyleSheet.create({
  sectionTitle: { fontSize: 11, fontWeight: "700", color: luxe.textHeading, marginBottom: 5, textTransform: "uppercase", letterSpacing: 0.4 },
  label: { flex: 1, fontSize: 13, fontWeight: "600", color: luxe.textHeading },
  input: { backgroundColor: "#fff", borderWidth: 1, borderColor: luxe.borderSoft, paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8, fontSize: 12, color: luxe.textHeading },
  thumbPreview: { width: 100, height: 130, marginTop: 8, borderRadius: 10, backgroundColor: luxe.blushWash },
  chip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1, borderColor: luxe.borderSoft, backgroundColor: "#fff" },
  chipSel: { backgroundColor: luxe.rose, borderColor: luxe.rose },
  chipTxt: { fontSize: 11, color: luxe.textHeading, fontWeight: "600" },
  switchRow: { flexDirection: "row", alignItems: "center", padding: 12, backgroundColor: "#fff", borderRadius: 10, borderWidth: 1, borderColor: luxe.borderSoft, marginBottom: 10 },
  fieldCard: { backgroundColor: "#fff", borderRadius: 10, borderWidth: 1, borderColor: luxe.borderSoft, padding: 8, marginBottom: 6 },
  toggleSmall: { paddingHorizontal: 8, paddingVertical: 8, borderRadius: 8, backgroundColor: luxe.blushWash },
  toggleSmallSel: { backgroundColor: luxe.rose },
  tierDel: { width: 36, height: 36, borderRadius: 8, backgroundColor: "#FEF2F2", alignItems: "center", justifyContent: "center" },
  addTier: { flexDirection: "row", alignItems: "center", gap: 4, alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 6, backgroundColor: luxe.blushWash, borderRadius: 999, marginTop: 4 },
  saveBtn: { backgroundColor: luxe.rose, borderRadius: 14, paddingVertical: 14, alignItems: "center", marginTop: 4 },
  saveTxt: { color: "#fff", fontWeight: "800", fontSize: 14 },
});
