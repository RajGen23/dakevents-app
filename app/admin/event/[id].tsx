// Admin Event Form — create or edit a public event (with tiers editor).
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";

import { apiFetch } from "@/src/auth";
import { luxe, spacing } from "@/src/theme";
import { AdminHeader } from "@/src/admin/AdminHeader";

type Tier = { name: string; price: string | number; available: string | number };
type EventForm = {
  event_id?: string;
  title: string;
  description: string;
  date: string;
  time: string;
  venue: string;
  city: string;
  category: string;
  capacity: string | number;
  image: string;
  tiers: Tier[];
  active: boolean;
};

const CATEGORIES = ["wedding", "festival", "exhibition", "concert", "workshop", "conference"];

export default function AdminEventForm() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const isNew = !id || id === "new";
  const [form, setForm] = useState<EventForm>({
    title: "",
    description: "",
    date: "",
    time: "",
    venue: "",
    city: "",
    category: "wedding",
    capacity: "",
    image: "",
    tiers: [{ name: "Standard", price: "", available: "" }],
    active: true,
  });
  const [busy, setBusy] = useState(!isNew);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (isNew) return;
    try {
      const r = await apiFetch<{ event: EventForm }>(`/admin/events/${id}`);
      setForm({
        ...r.event,
        capacity: String(r.event.capacity || ""),
        tiers: (r.event.tiers || []).map((t) => ({
          name: t.name,
          price: String(t.price),
          available: String(t.available),
        })),
      });
    } catch (e: any) {
      Alert.alert("Erreur", e?.message || "load");
      router.back();
    } finally {
      setBusy(false);
    }
  }, [id, isNew, router]);

  useEffect(() => { load(); }, [load]);

  const update = <K extends keyof EventForm>(k: K, v: EventForm[K]) => setForm((f) => ({ ...f, [k]: v }));

  const updateTier = (i: number, k: keyof Tier, v: string) => {
    setForm((f) => {
      const tiers = [...f.tiers];
      tiers[i] = { ...tiers[i], [k]: v };
      return { ...f, tiers };
    });
  };

  const addTier = () => update("tiers", [...form.tiers, { name: "", price: "", available: "" }]);
  const removeTier = (i: number) => update("tiers", form.tiers.filter((_, k) => k !== i));

  const save = async () => {
    if (!form.title.trim()) return Alert.alert("Titre requis");
    if (!form.date || !form.time) return Alert.alert("Date et heure requises");
    if (!form.city.trim()) return Alert.alert("Ville requise");
    if (form.tiers.length === 0) return Alert.alert("Au moins un tarif requis");
    setSaving(true);
    try {
      const payload = {
        ...form,
        capacity: parseInt(String(form.capacity) || "0", 10) || 0,
        tiers: form.tiers.map((t) => ({
          name: String(t.name).trim() || "Standard",
          price: parseInt(String(t.price) || "0", 10) || 0,
          available: parseInt(String(t.available) || "0", 10) || 0,
        })),
      };
      if (isNew) {
        await apiFetch("/admin/events", { method: "POST", body: JSON.stringify(payload) });
      } else {
        await apiFetch(`/admin/events/${id}`, { method: "PUT", body: JSON.stringify(payload) });
      }
      router.back();
    } catch (e: any) {
      Alert.alert("Erreur", e?.message || "save");
    } finally {
      setSaving(false);
    }
  };

  if (busy) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={luxe.rose} />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      style={{ flex: 1, backgroundColor: luxe.bg }}
    >
      <AdminHeader title={isNew ? "New Event" : "Edit Event"} subtitle={isNew ? "Create a public event" : id} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 80 }}>
        <Section title="Cover image (URL)">
          <TextInput value={form.image} onChangeText={(v) => update("image", v)} placeholder="https://..." style={s.input} />
          {form.image ? <Image source={{ uri: form.image }} style={s.coverPreview} /> : null}
        </Section>

        <Section title="Title">
          <TextInput value={form.title} onChangeText={(v) => update("title", v)} placeholder="Gala de Mariage Royal" style={s.input} />
        </Section>

        <Section title="Description">
          <TextInput
            value={form.description}
            onChangeText={(v) => update("description", v)}
            placeholder="Une soirée exceptionnelle..."
            multiline
            style={[s.input, { minHeight: 70, textAlignVertical: "top" }]}
          />
        </Section>

        <Row>
          <Section title="Date" style={{ flex: 1 }}>
            <TextInput value={form.date} onChangeText={(v) => update("date", v)} placeholder="2027-02-14" style={s.input} />
          </Section>
          <Section title="Time" style={{ flex: 1 }}>
            <TextInput value={form.time} onChangeText={(v) => update("time", v)} placeholder="20:00" style={s.input} />
          </Section>
        </Row>

        <Section title="Venue">
          <TextInput value={form.venue} onChangeText={(v) => update("venue", v)} placeholder="Sofitel Hôtel Ivoire" style={s.input} />
        </Section>

        <Row>
          <Section title="City" style={{ flex: 1 }}>
            <TextInput value={form.city} onChangeText={(v) => update("city", v)} placeholder="Abidjan" style={s.input} />
          </Section>
          <Section title="Capacity" style={{ flex: 1 }}>
            <TextInput
              value={String(form.capacity)}
              onChangeText={(v) => update("capacity", v.replace(/[^0-9]/g, ""))}
              keyboardType="numeric"
              placeholder="250"
              style={s.input}
            />
          </Section>
        </Row>

        <Section title="Category">
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
            {CATEGORIES.map((c) => {
              const sel = form.category === c;
              return (
                <Pressable key={c} onPress={() => update("category", c)} style={[s.chip, sel && s.chipSel]}>
                  <Text style={[s.chipTxt, sel && { color: "#fff" }]}>{c}</Text>
                </Pressable>
              );
            })}
          </View>
        </Section>

        <Section title="Tiers (tickets)">
          {form.tiers.map((t, i) => (
            <View key={i} style={s.tierRow}>
              <TextInput
                value={t.name as string}
                onChangeText={(v) => updateTier(i, "name", v)}
                placeholder="Standard"
                style={[s.input, { flex: 1.2 }]}
              />
              <TextInput
                value={t.price as string}
                onChangeText={(v) => updateTier(i, "price", v.replace(/[^0-9]/g, ""))}
                keyboardType="numeric"
                placeholder="Price"
                style={[s.input, { flex: 1 }]}
              />
              <TextInput
                value={t.available as string}
                onChangeText={(v) => updateTier(i, "available", v.replace(/[^0-9]/g, ""))}
                keyboardType="numeric"
                placeholder="Qty"
                style={[s.input, { flex: 0.8 }]}
              />
              <Pressable onPress={() => removeTier(i)} style={s.tierDel}>
                <Ionicons name="trash" size={14} color="#DC2626" />
              </Pressable>
            </View>
          ))}
          <Pressable onPress={addTier} style={s.addTier}>
            <Ionicons name="add" size={16} color={luxe.rose} />
            <Text style={{ color: luxe.rose, fontWeight: "700", fontSize: 12 }}>Add tier</Text>
          </Pressable>
        </Section>

        <View style={s.activeRow}>
          <View style={{ flex: 1 }}>
            <Text style={s.sectionTitle}>Active</Text>
            <Text style={{ fontSize: 11, color: luxe.textMuted }}>Visible publicly on the Events page</Text>
          </View>
          <Switch value={form.active} onValueChange={(v) => update("active", v)} />
        </View>

        <Pressable onPress={save} disabled={saving} style={[s.saveBtn, saving && { opacity: 0.5 }]} testID="event-save">
          {saving ? <ActivityIndicator color="#fff" /> : <Text style={s.saveTxt}>{isNew ? "Create event" : "Save changes"}</Text>}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Section({ title, children, style }: { title: string; children: any; style?: any }) {
  return (
    <View style={[{ marginBottom: 12 }, style]}>
      <Text style={s.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}
function Row({ children }: { children: any }) {
  return <View style={{ flexDirection: "row", gap: 10 }}>{children}</View>;
}

const s = StyleSheet.create({
  sectionTitle: { fontSize: 11, fontWeight: "700", color: luxe.textHeading, marginBottom: 5, textTransform: "uppercase", letterSpacing: 0.4 },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1, borderColor: luxe.borderSoft,
    paddingHorizontal: 12, paddingVertical: 10,
    borderRadius: 10,
    fontSize: 13, color: luxe.textHeading,
  },
  chip: {
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999,
    borderWidth: 1, borderColor: luxe.borderSoft,
    backgroundColor: "#fff",
  },
  chipSel: { backgroundColor: luxe.rose, borderColor: luxe.rose },
  chipTxt: { fontSize: 12, color: luxe.textHeading, fontWeight: "600" },
  coverPreview: { width: "100%", height: 140, marginTop: 8, borderRadius: 12, backgroundColor: luxe.blushWash },
  tierRow: { flexDirection: "row", gap: 6, alignItems: "center", marginBottom: 6 },
  tierDel: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: "#FEF2F2", alignItems: "center", justifyContent: "center",
  },
  addTier: {
    flexDirection: "row", alignItems: "center", gap: 4,
    alignSelf: "flex-start",
    paddingHorizontal: 12, paddingVertical: 6,
    backgroundColor: luxe.blushWash, borderRadius: 999,
    marginTop: 4,
  },
  activeRow: {
    flexDirection: "row", alignItems: "center", gap: 10,
    marginVertical: 16,
    padding: 14, backgroundColor: "#fff",
    borderRadius: 12, borderWidth: 1, borderColor: luxe.borderSoft,
  },
  saveBtn: {
    backgroundColor: luxe.rose, borderRadius: 14,
    paddingVertical: 14, alignItems: "center",
    marginTop: 4,
  },
  saveTxt: { color: "#fff", fontWeight: "800", fontSize: 14 },
});
