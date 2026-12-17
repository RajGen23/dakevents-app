// Day Program / Event Schedule — timed itinerary with PDF export.
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator, Alert, Modal, Pressable, ScrollView, StyleSheet,
  Text, TextInput, View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { apiFetch } from "@/src/auth";
import { luxe, spacing } from "@/src/theme";
import { useLang } from "@/src/i18n";
import { exportHtmlAsPdf, wrapPdf, exportCsv } from "@/src/utils/pdf";
import { ScreenHeader, HeaderActionBtn } from "@/src/ui";

type Event = { event_id: string; time: string; title: string; duration_min: number; notes?: string; icon?: string };

export default function DayProgram() {
  const router = useRouter();
  const { lang } = useLang();
  const label = (en: string, fr: string) => (lang === "fr" ? fr : en);
  const [items, setItems] = useState<Event[]>([]);
  const [busy, setBusy] = useState(true);
  const [editing, setEditing] = useState<Partial<Event> | null>(null);

  const load = useCallback(async () => {
    const r = await apiFetch<{ items: Event[] }>("/day-program");
    setItems(r.items || []);
    setBusy(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const seedDefaults = async () => {
    await apiFetch("/day-program/seed-default", { method: "POST" });
    load();
  };

  const save = async () => {
    if (!editing) return;
    if (!editing.title || !editing.time) {
      Alert.alert(label("Required", "Requis"), label("Time and title are required", "Heure et titre requis"));
      return;
    }
    const payload = {
      time: editing.time,
      title: editing.title,
      duration_min: Number(editing.duration_min) || 30,
      notes: editing.notes || "",
      icon: editing.icon || "time",
    };
    if (editing.event_id) {
      await apiFetch(`/day-program/${editing.event_id}`, { method: "PUT", body: JSON.stringify(payload) });
    } else {
      await apiFetch("/day-program", { method: "POST", body: JSON.stringify(payload) });
    }
    setEditing(null);
    load();
  };

  const remove = (e: Event) => {
    Alert.alert(label("Delete?", "Supprimer ?"), e.title, [
      { text: label("Cancel", "Annuler"), style: "cancel" },
      { text: label("Delete", "Supprimer"), style: "destructive", onPress: async () => {
        await apiFetch(`/day-program/${e.event_id}`, { method: "DELETE" });
        load();
      } },
    ]);
  };

  const exportPdf = async () => {
    const rows = items.map((e) => `
      <tr>
        <td style="width:80px"><span class="pill">${e.time}</span></td>
        <td><b>${e.title}</b>${e.notes ? `<div class="muted">${e.notes}</div>` : ""}</td>
        <td style="width:80px" class="muted">${e.duration_min} min</td>
      </tr>
    `).join("");
    const html = wrapPdf(label("Wedding Day Schedule", "Programme de la journée"),
      `<h2>${label("The Big Day", "Le grand jour")}</h2><table><tr><th>${label("Time", "Heure")}</th><th>${label("Event", "Événement")}</th><th>${label("Duration", "Durée")}</th></tr>${rows}</table>`);
    await exportHtmlAsPdf(html, "day-program.pdf");
  };

  const exportExcel = async () => {
    const rows: any[][] = [
      [label("Time", "Heure"), label("Event", "Événement"), label("Duration (min)", "Durée (min)"), label("Notes", "Notes")],
      ...items.map((e) => [e.time, e.title, e.duration_min, e.notes || ""]),
    ];
    await exportCsv(rows, "day-program");
  };

  if (busy) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={luxe.rose} /></View>;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: luxe.bg }} edges={["top"]}>
      <ScreenHeader
        title={label("Day Program", "Programme du jour")}
        subtitle={`${items.length} ${label("events", "événements")}`}
        onBack={() => router.back()}
        actions={
          <>
            <HeaderActionBtn icon="document-text" label="PDF" color={luxe.rose} onPress={exportPdf} testID="day-program-pdf-btn" />
            <HeaderActionBtn icon="grid" label="Excel" color="#10A37F" onPress={exportExcel} testID="day-program-xls-btn" />
            <HeaderActionBtn icon="add" color={luxe.rose} onPress={() => setEditing({ time: "12:00", duration_min: 30 })} testID="add-event-btn" />
          </>
        }
      />

      {items.length === 0 ? (
        <View style={{ alignItems: "center", padding: spacing.xl, marginTop: 30 }}>
          <Ionicons name="time-outline" size={36} color={luxe.textMuted} />
          <Text style={{ marginTop: 10, color: luxe.textMuted }}>{label("No events yet.", "Aucun événement.")}</Text>
          <Pressable onPress={seedDefaults} style={{ marginTop: 16, paddingHorizontal: 20, paddingVertical: 12, borderRadius: 12, backgroundColor: luxe.rose }}>
            <Text style={{ color: "#fff", fontWeight: "700" }}>{label("Use Default Schedule", "Utiliser le programme par défaut")}</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 60, gap: 8 }}>
          {items.map((e) => (
            <View key={e.event_id} style={s.row}>
              <View style={s.timeWrap}>
                <Text style={s.timeTxt}>{e.time}</Text>
                <Text style={s.durTxt}>{e.duration_min} min</Text>
              </View>
              <View style={s.iconCircle}>
                <Ionicons name={(e.icon as any) || "time"} size={16} color={luxe.rose} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.eventTitle}>{e.title}</Text>
                {e.notes ? <Text style={s.eventNotes} numberOfLines={2}>{e.notes}</Text> : null}
              </View>
              <Pressable onPress={() => setEditing(e)} hitSlop={8}><Ionicons name="pencil-outline" size={14} color={luxe.textMuted} /></Pressable>
              <Pressable onPress={() => remove(e)} hitSlop={8}><Ionicons name="trash-outline" size={14} color="#DC2626" /></Pressable>
            </View>
          ))}
        </ScrollView>
      )}

      <Modal visible={!!editing} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setEditing(null)}>
        <View style={{ flex: 1, backgroundColor: luxe.bg, padding: spacing.lg, paddingTop: spacing.xl }}>
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: spacing.lg }}>
            <Text style={{ flex: 1, fontSize: 20, fontWeight: "700" }}>{editing?.event_id ? label("Edit Event", "Modifier") : label("New Event", "Nouvel événement")}</Text>
            <Pressable onPress={() => setEditing(null)}><Ionicons name="close" size={24} color={luxe.textHeading} /></Pressable>
          </View>
          <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 40 }}>
            <View style={{ flexDirection: "row", gap: 10 }}>
              <Field flex label={label("Time (HH:MM)", "Heure")} value={editing?.time || ""} onChange={(x) => setEditing({ ...editing!, time: x })} placeholder="15:00" />
              <Field flex label={label("Duration (min)", "Durée")} value={String(editing?.duration_min || "")} onChange={(x) => setEditing({ ...editing!, duration_min: Number(x) || 30 })} keyboardType="numeric" />
            </View>
            <Field label={label("Title", "Titre")} value={editing?.title || ""} onChange={(x) => setEditing({ ...editing!, title: x })} />
            <Field label={label("Notes", "Notes")} value={editing?.notes || ""} onChange={(x) => setEditing({ ...editing!, notes: x })} multiline />
            <Field label={label("Icon name (Ionicons)", "Icône")} value={editing?.icon || ""} onChange={(x) => setEditing({ ...editing!, icon: x })} placeholder="time, heart, restaurant, camera..." />
            <Pressable onPress={save} style={{ marginTop: 16, backgroundColor: luxe.rose, paddingVertical: 14, borderRadius: 14, alignItems: "center" }} testID="save-event-btn">
              <Text style={{ color: "#fff", fontWeight: "700" }}>{editing?.event_id ? label("Save", "Enregistrer") : label("Add Event", "Ajouter")}</Text>
            </Pressable>
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function Field({ label, value, onChange, multiline, keyboardType, placeholder, flex }: any) {
  return (
    <View style={flex ? { flex: 1 } : undefined}>
      <Text style={{ fontSize: 10, color: luxe.textMuted, fontWeight: "800", marginBottom: 4, letterSpacing: 0.5, textTransform: "uppercase" }}>{label}</Text>
      <TextInput value={value} onChangeText={onChange} multiline={multiline} keyboardType={keyboardType} placeholder={placeholder} placeholderTextColor={luxe.textMuted}
        style={{ backgroundColor: "#fff", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: luxe.borderSoft, fontSize: 14, minHeight: multiline ? 60 : undefined, textAlignVertical: multiline ? "top" : "center" }} />
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md },
  iconBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: "#fff", borderWidth: 1, borderColor: luxe.borderSoft, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 22, fontWeight: "700", color: luxe.textHeading, letterSpacing: -0.4 },
  subtitle: { fontSize: 12, color: luxe.textMuted, marginTop: 2 },
  pdfBtn: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: luxe.rose, borderRadius: 999 },
  xlsBtn: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: "#10A37F", borderRadius: 999 },
  pdfTxt: { color: "#fff", fontSize: 11, fontWeight: "700" },
  row: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#fff", borderRadius: 14, padding: 10, borderWidth: 1, borderColor: luxe.borderSoft },
  timeWrap: { width: 58, alignItems: "center" },
  timeTxt: { fontSize: 14, fontWeight: "800", color: luxe.rose, fontVariant: ["tabular-nums"] },
  durTxt: { fontSize: 9, color: luxe.textMuted, fontWeight: "600" },
  iconCircle: { width: 34, height: 34, borderRadius: 12, backgroundColor: luxe.blushWash, alignItems: "center", justifyContent: "center" },
  eventTitle: { fontSize: 13, fontWeight: "700", color: luxe.textHeading },
  eventNotes: { fontSize: 11, color: luxe.textMuted, marginTop: 2 },
});
