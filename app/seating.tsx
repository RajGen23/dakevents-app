// Seating chart — table list + guest assignment (simple variant).
// Lets users create tables, set capacity, assign guests to a table, and
// see who's still unassigned. Includes PDF export of the seating plan.
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator, Alert, Modal, Platform, Pressable, ScrollView, StyleSheet,
  Text, TextInput, View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";

import { apiFetch } from "@/src/auth";
import { luxe, spacing } from "@/src/theme";
import { useLang } from "@/src/i18n";
import { exportHtmlAsPdf, wrapPdf } from "@/src/utils/pdf";
import { buildSeating3D, buildSeating3DPrintable } from "@/src/utils/seating3d";

type Guest = { guest_id: string; name: string; side?: string };
type Table = { table_id: string; name: string; capacity: number; shape?: string; guest_ids: string[]; notes?: string };

export default function Seating() {
  const router = useRouter();
  const { lang } = useLang();
  const label = (en: string, fr: string) => (lang === "fr" ? fr : en);
  const [tables, setTables] = useState<Table[]>([]);
  const [guests, setGuests] = useState<Guest[]>([]);
  const [busy, setBusy] = useState(true);
  const [editing, setEditing] = useState<Partial<Table> | null>(null);
  const [assignFor, setAssignFor] = useState<Table | null>(null);
  const [view3D, setView3D] = useState(false);

  const load = useCallback(async () => {
    const [t, g] = await Promise.all([
      apiFetch<{ items: Table[] }>("/tables"),
      apiFetch<{ items: Guest[] }>("/guests"),
    ]);
    setTables(t.items || []);
    setGuests(g.items || []);
    setBusy(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const guestById = useMemo(() => {
    const m: Record<string, Guest> = {};
    guests.forEach((g) => (m[g.guest_id] = g));
    return m;
  }, [guests]);

  const assignedSet = useMemo(() => {
    const s = new Set<string>();
    tables.forEach((t) => t.guest_ids?.forEach((id) => s.add(id)));
    return s;
  }, [tables]);

  const unassigned = guests.filter((g) => !assignedSet.has(g.guest_id));

  const save = async () => {
    if (!editing) return;
    if (!editing.name) { Alert.alert(label("Required", "Requis"), label("Table name required", "Nom de table requis")); return; }
    const payload = { name: editing.name, capacity: editing.capacity || 8, shape: editing.shape || "round", notes: editing.notes || "" };
    if (editing.table_id) {
      await apiFetch(`/tables/${editing.table_id}`, { method: "PUT", body: JSON.stringify(payload) });
    } else {
      await apiFetch("/tables", { method: "POST", body: JSON.stringify(payload) });
    }
    setEditing(null);
    load();
  };

  const remove = (t: Table) => {
    Alert.alert(`${label("Delete", "Supprimer")} “${t.name}”?`, "", [
      { text: label("Cancel", "Annuler"), style: "cancel" },
      { text: label("Delete", "Supprimer"), style: "destructive", onPress: async () => {
        await apiFetch(`/tables/${t.table_id}`, { method: "DELETE" });
        load();
      } },
    ]);
  };

  const assign = async (t: Table, guestId: string) => {
    await apiFetch(`/tables/${t.table_id}/assign`, { method: "POST", body: JSON.stringify({ guest_id: guestId }) });
    load();
  };

  const unassign = async (t: Table, guestId: string) => {
    await apiFetch(`/tables/${t.table_id}/unassign`, { method: "POST", body: JSON.stringify({ guest_id: guestId }) });
    load();
  };

  const exportPdf = async () => {
    if (view3D) {
      // Export the 3D visual plan with legend.
      const html = buildSeating3DPrintable(tables as any, guests as any, lang as any);
      await exportHtmlAsPdf(html, "seating-3d.pdf");
      return;
    }
    const sections = tables.map((t) => {
      const seated = (t.guest_ids || []).map((id) => guestById[id]?.name).filter(Boolean);
      return `
        <h2>${t.name} <span class="pill">${seated.length} / ${t.capacity}</span></h2>
        ${seated.length === 0 ? `<p class="muted">${label("No guests assigned", "Aucun invité assigné")}</p>` :
          `<table><tr><th>#</th><th>${label("Guest", "Invité")}</th></tr>${seated.map((n, i) => `<tr><td style="width:40px">${i + 1}</td><td>${n}</td></tr>`).join("")}</table>`}
      `;
    }).join("");
    const unassignedHtml = unassigned.length > 0 ? `<h2>${label("Unassigned", "Non assignés")}</h2><table>${unassigned.map((g) => `<tr><td>${g.name}</td></tr>`).join("")}</table>` : "";
    const html = wrapPdf(label("Seating Plan", "Plan de table"), sections + unassignedHtml);
    await exportHtmlAsPdf(html, "seating.pdf");
  };

  if (busy) return <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}><ActivityIndicator color={luxe.rose} /></View>;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: luxe.bg }} edges={["top"]}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} style={s.iconBtn}><Ionicons name="chevron-back" size={20} color={luxe.textHeading} /></Pressable>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={s.title} numberOfLines={2}>{label("Seating Plan", "Plan de table")}</Text>
          <Text style={s.subtitle} numberOfLines={1}>{tables.length} {label("tables", "tables")} • {guests.length - unassigned.length}/{guests.length} {label("seated", "assis")}</Text>
        </View>
        <Pressable onPress={() => setView3D((v) => !v)} style={[s.viewBtn, view3D && { backgroundColor: luxe.rose }]} testID="seating-3d-toggle">
          <Ionicons name={view3D ? "list" : "cube"} size={14} color={view3D ? "#fff" : luxe.rose} />
          <Text style={[s.viewTxt, view3D && { color: "#fff" }]}>{view3D ? "2D" : "3D"}</Text>
        </Pressable>
        <Pressable onPress={exportPdf} style={s.pdfBtn} testID="seating-pdf-btn">
          <Ionicons name="document-text" size={14} color="#fff" />
          <Text style={s.pdfTxt}>{view3D ? "PDF 3D" : "PDF"}</Text>
        </Pressable>
        <Pressable onPress={() => setEditing({ capacity: 8, shape: "round" })} style={[s.iconBtn, { backgroundColor: luxe.rose, borderColor: luxe.rose }]} testID="add-table-btn">
          <Ionicons name="add" size={18} color="#fff" />
        </Pressable>
      </View>

      {view3D ? (
        <Seating3DView tables={tables} guests={guests} lang={lang as any} />
      ) : (
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 60, gap: 12 }}>
        {tables.length === 0 ? (
          <View style={{ alignItems: "center", marginTop: 40 }}>
            <Ionicons name="restaurant-outline" size={36} color={luxe.textMuted} />
            <Text style={{ color: luxe.textMuted, marginTop: 10 }}>{label("No tables yet. Tap + to add one.", "Aucune table. Touchez + pour en ajouter.")}</Text>
          </View>
        ) : tables.map((t) => {
          const seated = (t.guest_ids || []).map((id) => guestById[id]).filter(Boolean);
          const full = seated.length >= t.capacity;
          return (
            <View key={t.table_id} style={s.tableCard}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <View style={[s.tableShape, t.shape === "square" && { borderRadius: 8 }]}>
                  <Ionicons name="people" size={16} color={luxe.rose} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.tableName}>{t.name}</Text>
                  <Text style={s.tableMeta}>
                    <Text style={{ color: full ? "#DC2626" : luxe.rose, fontWeight: "700" }}>{seated.length} / {t.capacity}</Text>
                    {" • "}{t.shape === "square" ? label("Square", "Carrée") : label("Round", "Ronde")}
                  </Text>
                </View>
                <Pressable onPress={() => setEditing(t)} hitSlop={8}><Ionicons name="pencil-outline" size={16} color={luxe.textMuted} /></Pressable>
                <Pressable onPress={() => remove(t)} hitSlop={8}><Ionicons name="trash-outline" size={16} color="#DC2626" /></Pressable>
              </View>
              {seated.length > 0 && (
                <View style={{ marginTop: 10, gap: 6 }}>
                  {seated.map((g) => (
                    <View key={g.guest_id} style={s.seatRow}>
                      <View style={s.seatDot} />
                      <Text style={s.seatName}>{g.name}</Text>
                      <Pressable onPress={() => unassign(t, g.guest_id)} hitSlop={6}>
                        <Ionicons name="close-circle" size={14} color={luxe.textMuted} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}
              {!full ? (
                <Pressable style={s.addSeatBtn} onPress={() => setAssignFor(t)} testID={`assign-to-${t.table_id}`}>
                  <Ionicons name="person-add" size={12} color={luxe.rose} />
                  <Text style={s.addSeatTxt}>{label("Assign guest", "Assigner un invité")}</Text>
                </Pressable>
              ) : null}
            </View>
          );
        })}

        {unassigned.length > 0 && (
          <View style={[s.tableCard, { backgroundColor: luxe.blushWash }]}>
            <Text style={s.tableName}>{label("Unassigned", "Non assignés")} ({unassigned.length})</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
              {unassigned.map((g) => (
                <View key={g.guest_id} style={s.guestPill}><Text style={s.guestPillTxt}>{g.name}</Text></View>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
      )}

      {/* edit modal */}
      <Modal visible={!!editing} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setEditing(null)}>
        <View style={{ flex: 1, backgroundColor: luxe.bg, padding: spacing.lg, paddingTop: spacing.xl }}>
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: spacing.lg }}>
            <Text style={{ flex: 1, fontSize: 20, fontWeight: "700" }}>{editing?.table_id ? label("Edit Table", "Modifier la table") : label("New Table", "Nouvelle table")}</Text>
            <Pressable onPress={() => setEditing(null)}><Ionicons name="close" size={24} color={luxe.textHeading} /></Pressable>
          </View>
          <View style={{ gap: 12 }}>
            <Field label={label("Name", "Nom")} value={editing?.name || ""} onChangeText={(x) => setEditing({ ...editing!, name: x })} testID="table-name-input" />
            <Field label={label("Capacity", "Capacité")} value={String(editing?.capacity || "")} onChangeText={(x) => setEditing({ ...editing!, capacity: Number(x) || 8 })} keyboardType="numeric" testID="table-capacity-input" />
            <View style={{ flexDirection: "row", gap: 6 }}>
              {["round", "square", "long"].map((shape) => (
                <Pressable key={shape} onPress={() => setEditing({ ...editing!, shape })}
                  style={[s.shapeBtn, editing?.shape === shape && s.shapeBtnActive]}>
                  <Text style={[s.shapeTxt, editing?.shape === shape && { color: "#fff" }]}>{shape}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable onPress={save} style={s.modalSave} testID="save-table-btn">
              <Text style={{ color: "#fff", fontWeight: "700" }}>{editing?.table_id ? label("Save Changes", "Enregistrer") : label("Create Table", "Créer la table")}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* assign modal */}
      <Modal visible={!!assignFor} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setAssignFor(null)}>
        <View style={{ flex: 1, backgroundColor: luxe.bg, padding: spacing.lg, paddingTop: spacing.xl }}>
          <View style={{ flexDirection: "row", alignItems: "center", marginBottom: spacing.lg }}>
            <Text style={{ flex: 1, fontSize: 18, fontWeight: "700" }}>{label("Assign to", "Assigner à")} {assignFor?.name}</Text>
            <Pressable onPress={() => setAssignFor(null)}><Ionicons name="close" size={24} color={luxe.textHeading} /></Pressable>
          </View>
          <ScrollView contentContainerStyle={{ gap: 8, paddingBottom: 40 }}>
            {unassigned.length === 0 ? (
              <Text style={{ color: luxe.textMuted, textAlign: "center", marginTop: 20 }}>{label("All guests are assigned!", "Tous les invités sont assignés !")}</Text>
            ) : unassigned.map((g) => (
              <Pressable key={g.guest_id} style={s.guestOption}
                onPress={async () => { if (assignFor) { await assign(assignFor, g.guest_id); setAssignFor(null); } }}>
                <View style={s.seatDot} />
                <Text style={s.guestOptName}>{g.name}</Text>
                {g.side ? <Text style={s.guestSide}>{g.side}</Text> : null}
                <Ionicons name="add-circle" size={20} color={luxe.rose} />
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function Field({ label, value, onChange, keyboardType }: any) {
  return (
    <View>
      <Text style={{ fontSize: 10, color: luxe.textMuted, fontWeight: "800", marginBottom: 4, letterSpacing: 0.5, textTransform: "uppercase" }}>{label}</Text>
      <TextInput value={value} onChangeText={onChange} keyboardType={keyboardType} placeholderTextColor={luxe.textMuted}
        style={{ backgroundColor: "#fff", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: luxe.borderSoft, fontSize: 14 }} />
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md },
  iconBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: "#fff", borderWidth: 1, borderColor: luxe.borderSoft, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 22, fontWeight: "700", color: luxe.textHeading, letterSpacing: -0.4 },
  subtitle: { fontSize: 12, color: luxe.textMuted, marginTop: 2 },
  pdfBtn: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: luxe.rose, borderRadius: 999 },
  pdfTxt: { color: "#fff", fontSize: 11, fontWeight: "700" },
  tableCard: { backgroundColor: "#fff", borderRadius: 16, padding: 14, borderWidth: 1, borderColor: luxe.borderSoft },
  tableShape: { width: 38, height: 38, borderRadius: 19, backgroundColor: luxe.blushWash, alignItems: "center", justifyContent: "center" },
  tableName: { fontSize: 14, fontWeight: "700", color: luxe.textHeading },
  tableMeta: { fontSize: 11, color: luxe.textMuted, marginTop: 2 },
  seatRow: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: luxe.blushWash, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 10 },
  seatDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: luxe.rose },
  seatName: { flex: 1, fontSize: 12, color: luxe.textHeading, fontWeight: "600" },
  addSeatBtn: { marginTop: 8, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 5, paddingVertical: 8, borderRadius: 10, borderWidth: 1, borderStyle: "dashed", borderColor: luxe.rose },
  addSeatTxt: { color: luxe.rose, fontSize: 11, fontWeight: "700" },
  guestPill: { paddingHorizontal: 10, paddingVertical: 5, backgroundColor: "#fff", borderRadius: 999, borderWidth: 1, borderColor: luxe.borderSoft },
  guestPillTxt: { fontSize: 11, color: luxe.textHeading, fontWeight: "600" },
  shapeBtn: { flex: 1, paddingVertical: 10, borderRadius: 10, backgroundColor: "#fff", borderWidth: 1, borderColor: luxe.borderSoft, alignItems: "center" },
  shapeBtnActive: { backgroundColor: luxe.rose, borderColor: luxe.rose },
  shapeTxt: { fontSize: 12, fontWeight: "700", color: luxe.textHeading, textTransform: "capitalize" },
  modalSave: { marginTop: 16, backgroundColor: luxe.rose, paddingVertical: 14, borderRadius: 14, alignItems: "center" },
  guestOption: { flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: "#fff", padding: 12, borderRadius: 12, borderWidth: 1, borderColor: luxe.borderSoft },
  guestOptName: { flex: 1, fontSize: 13, fontWeight: "600", color: luxe.textHeading },
  guestSide: { fontSize: 10, color: luxe.rose, fontWeight: "700", backgroundColor: luxe.blushWash, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  viewBtn: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, height: 32, borderRadius: 999, backgroundColor: "#fff", borderWidth: 1, borderColor: luxe.rose },
  viewTxt: { color: luxe.rose, fontSize: 11, fontWeight: "800" },
});

// ──────────────────────────────────────────────────────────────────────
// Seating3DView — interactive isometric 3D plan rendered in iframe/WebView
// ──────────────────────────────────────────────────────────────────────
function Seating3DView({ tables, guests, lang }: { tables: Table[]; guests: Guest[]; lang: "fr" | "en" }) {
  const html = useMemo(() => buildSeating3D(tables as any, guests as any, lang), [tables, guests, lang]);
  if (Platform.OS === "web") {
    return (
      <View style={{ flex: 1, backgroundColor: "#fdf2f8" }}>
        {/* @ts-ignore */}
        <iframe srcDoc={html} style={{ width: "100%", height: "100%", border: 0 }} title="seating-3d" />
      </View>
    );
  }
  return (
    <View style={{ flex: 1, backgroundColor: "#fdf2f8" }}>
      <WebView
        originWhitelist={["*"]}
        source={{ html }}
        style={{ flex: 1, backgroundColor: "transparent" }}
        scrollEnabled={false}
      />
    </View>
  );
}
