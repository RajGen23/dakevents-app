import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FlatList,
  Linking,
  Modal,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { SafeAreaView } from "react-native-safe-area-context";

import { apiFetch } from "@/src/auth";
import { useLang } from "@/src/i18n";
import { colors, radii, spacing } from "@/src/theme";
import { Badge, Card, Field, GradientButton, H1, H2, H3, Muted, OutlineButton, ui } from "@/src/ui";
import { exportHtmlAsPdf, wrapPdf, exportCsv } from "@/src/utils/pdf";

type Guest = {
  guest_id: string;
  name: string;
  phone?: string;
  email?: string;
  side: "bride" | "groom" | "both";
  family_group?: string;
  rsvp: "yes" | "no" | "pending" | "maybe";
  plus_ones: number;
  notes?: string;
};

const SIDES = ["bride", "groom", "both"] as const;
const RSVPS = ["pending", "yes", "no", "maybe"] as const;

function rsvpColor(r: string) {
  return r === "yes" ? colors.success : r === "no" ? colors.error : r === "maybe" ? colors.gold : colors.textMuted;
}

export default function Guests() {
  const { t } = useLang();
  const [items, setItems] = useState<Guest[]>([]);
  const [filter, setFilter] = useState<"all" | "yes" | "pending" | "no">("all");
  const [sideFilter, setSideFilter] = useState<"all" | "bride" | "groom" | "both">("all");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Guest | null>(null);
  const [form, setForm] = useState<Partial<Guest>>({ side: "bride", rsvp: "pending", plus_ones: 0 });

  const load = useCallback(async () => {
    try {
      const r = await apiFetch<{ items: Guest[] }>("/guests");
      setItems(r.items);
    } catch {}
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openNew = () => {
    setEditing(null);
    setForm({ name: "", phone: "", email: "", side: "bride", rsvp: "pending", plus_ones: 0, family_group: "" });
    setOpen(true);
  };

  const openEdit = (g: Guest) => {
    setEditing(g);
    setForm(g);
    setOpen(true);
  };

  const save = async () => {
    if (!form.name?.trim()) return;
    const body = {
      name: form.name!,
      phone: form.phone || "",
      email: form.email || "",
      side: (form.side as any) || "bride",
      family_group: form.family_group || "",
      rsvp: (form.rsvp as any) || "pending",
      plus_ones: Number(form.plus_ones) || 0,
      notes: form.notes || "",
    };
    if (editing) {
      await apiFetch(`/guests/${editing.guest_id}`, { method: "PUT", body: JSON.stringify(body) });
    } else {
      await apiFetch("/guests", { method: "POST", body: JSON.stringify(body) });
    }
    setOpen(false);
    load();
  };

  const remove = async (id: string) => {
    await apiFetch(`/guests/${id}`, { method: "DELETE" });
    load();
  };

  const shareWA = async (g: Guest) => {
    const msg = `Bonjour ${g.name}, vous êtes invité(e) à notre mariage 💍 ! Merci de confirmer votre présence.`;
    const num = (g.phone || "").replace(/[^\d]/g, "");
    const url = num
      ? `https://wa.me/${num}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    try {
      await Linking.openURL(url);
    } catch {
      await Share.share({ message: msg });
    }
  };

  const filtered = items.filter((g) => {
    if (filter !== "all" && g.rsvp !== filter) return false;
    if (sideFilter !== "all" && g.side !== sideFilter) return false;
    return true;
  });

  const counts = useMemo(() => ({
    bride: items.filter((g) => g.side === "bride").length,
    groom: items.filter((g) => g.side === "groom").length,
    both: items.filter((g) => g.side === "both").length,
  }), [items]);

  const exportPdf = async () => {
    const rows = filtered.map((g) => `
      <tr>
        <td>${g.name}</td>
        <td><span class="pill">${g.side}</span></td>
        <td>${g.phone || "—"}</td>
        <td>${g.rsvp}${g.plus_ones ? ` (+${g.plus_ones})` : ""}</td>
      </tr>
    `).join("");
    const html = wrapPdf(`Guest list ${sideFilter !== "all" ? `(${sideFilter})` : ""}`,
      `<h2>${filtered.length} guests</h2><table><tr><th>Name</th><th>Side</th><th>Phone</th><th>RSVP</th></tr>${rows}</table>`);
    await exportHtmlAsPdf(html, "guests.pdf");
  };

  const exportExcel = async () => {
    const rows: any[][] = [
      ["Name", "Side", "Phone", "Email", "RSVP", "Plus Ones", "Notes"],
      ...filtered.map((g: any) => [g.name, g.side, g.phone || "", g.email || "", g.rsvp, g.plus_ones || 0, g.notes || ""]),
    ];
    await exportCsv(rows, "guests");
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top"]}>
      <View style={s.header}>
        <View style={{ flex: 1 }}>
          <H1>{t("guests")}</H1>
          <Muted>
            {items.length} · {items.filter((g) => g.rsvp === "yes").length} {t("attending")}
            {"  ·  "}<Text style={{ color: "#D6577A", fontWeight: "700" }}>♀ {counts.bride}</Text>
            {"  "}<Text style={{ color: "#0EA5E9", fontWeight: "700" }}>♂ {counts.groom}</Text>
          </Muted>
        </View>
        <Pressable onPress={exportPdf} style={s.pdfBtn} testID="guests-pdf-btn">
          <Ionicons name="document-text" size={14} color="#fff" />
          <Text style={s.pdfTxt}>PDF</Text>
        </Pressable>
        <Pressable onPress={exportExcel} style={[s.pdfBtn, { backgroundColor: "#10A37F", marginLeft: 6 }]} testID="guests-xls-btn">
          <Ionicons name="grid" size={14} color="#fff" />
          <Text style={s.pdfTxt}>Excel</Text>
        </Pressable>
      </View>

      {/* Side filter: bride's side / groom's side / both */}
      <View style={[s.filterRow, { marginBottom: 4 }]}>
        {([
          ["all", t("all")],
          ["bride", `♀ ${t("bride")}`],
          ["groom", `♂ ${t("groom")}`],
          ["both", t("both")],
        ] as const).map(([k, lbl]) => (
          <Pressable
            key={k}
            onPress={() => setSideFilter(k as any)}
            style={[s.chip, sideFilter === k && s.chipActive]}
            testID={`guests-side-${k}`}
          >
            <Text style={[s.chipText, sideFilter === k && { color: "#fff" }]}>{lbl}</Text>
          </Pressable>
        ))}
      </View>

      <View style={s.filterRow}>
        {(["all", "yes", "pending", "no"] as const).map((f) => (
          <Pressable
            key={f}
            onPress={() => setFilter(f)}
            style={[s.chip, filter === f && s.chipActive]}
            testID={`guests-filter-${f}`}
          >
            <Text style={[s.chipText, filter === f && { color: "#fff" }]}>
              {f === "all" ? t("all") : f === "yes" ? t("rsvp_yes") : f === "pending" ? t("rsvp_pending") : t("rsvp_no")}
            </Text>
          </Pressable>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(i) => i.guest_id}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 }}
        ListEmptyComponent={
          <Card>
            <Muted>{t("empty_list")}</Muted>
          </Card>
        }
        renderItem={({ item }) => (
          <Card style={{ marginBottom: spacing.sm, padding: spacing.md }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <View style={s.gAvatar}>
                <Text style={{ color: colors.primary, fontWeight: "700" }}>
                  {item.name[0]?.toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={s.gName} numberOfLines={1} ellipsizeMode="tail">{item.name}</Text>
                {item.phone ? <Muted numberOfLines={1} style={{ marginTop: 2 }}>📞 {item.phone}</Muted> : null}
                <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
                  <Badge label={item.side === "bride" ? t("bride") : item.side === "groom" ? t("groom") : t("both")} />
                  <Badge
                    label={
                      item.rsvp === "yes" ? t("rsvp_yes")
                      : item.rsvp === "no" ? t("rsvp_no")
                      : item.rsvp === "maybe" ? t("rsvp_maybe") : t("rsvp_pending")
                    }
                    color={rsvpColor(item.rsvp)}
                  />
                </View>
              </View>
            </View>
            <View style={{ flexDirection: "row", justifyContent: "flex-end", gap: 8, marginTop: spacing.sm }}>
              <Pressable onPress={() => shareWA(item)} style={s.iconBtn} testID={`guest-wa-${item.guest_id}`}>
                <Ionicons name="logo-whatsapp" size={18} color="#25D366" />
              </Pressable>
              <Pressable onPress={() => openEdit(item)} style={s.iconBtn} testID={`guest-edit-${item.guest_id}`}>
                <Ionicons name="pencil" size={18} color={colors.primary} />
              </Pressable>
              <Pressable onPress={() => remove(item.guest_id)} style={s.iconBtn} testID={`guest-del-${item.guest_id}`}>
                <Ionicons name="trash" size={18} color={colors.error} />
              </Pressable>
            </View>
          </Card>
        )}
      />

      <View style={s.fab}>
        <GradientButton testID="guests-add-btn" label={`+ ${t("add_guest")}`} onPress={openNew} />
      </View>

      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
          <KeyboardAwareScrollView
            contentContainerStyle={{ padding: spacing.lg }}
            keyboardShouldPersistTaps="handled"
            bottomOffset={24}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.lg }}>
              <H2>{editing ? t("edit") : t("add_guest")}</H2>
              <Pressable onPress={() => setOpen(false)} testID="guest-modal-close">
                <Ionicons name="close" size={28} color={colors.textHeading} />
              </Pressable>
            </View>
            <Field
              testID="guest-input-name"
              label={t("name")}
              value={form.name || ""}
              onChangeText={(v) => setForm({ ...form, name: v })}
              placeholder={t("name")}
            />
            <Field
              testID="guest-input-phone"
              label={t("phone")}
              value={form.phone || ""}
              onChangeText={(v) => setForm({ ...form, phone: v })}
              keyboardType="phone-pad"
              placeholder="+225 ..."
            />
            <Field
              testID="guest-input-family"
              label={t("family_group")}
              value={form.family_group || ""}
              onChangeText={(v) => setForm({ ...form, family_group: v })}
              placeholder="Famille Diallo"
            />
            <Text style={ui.label}>{t("side")}</Text>
            <View style={s.optionRow}>
              {SIDES.map((sd) => (
                <Pressable
                  key={sd}
                  onPress={() => setForm({ ...form, side: sd })}
                  style={[s.opt, form.side === sd && s.optActive]}
                  testID={`guest-side-${sd}`}
                >
                  <Text style={[s.optText, form.side === sd && { color: "#fff" }]}>
                    {sd === "bride" ? t("bride") : sd === "groom" ? t("groom") : t("both")}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={{ height: spacing.sm }} />
            <Text style={ui.label}>RSVP</Text>
            <View style={s.optionRow}>
              {RSVPS.map((r) => (
                <Pressable
                  key={r}
                  onPress={() => setForm({ ...form, rsvp: r })}
                  style={[s.opt, form.rsvp === r && s.optActive]}
                  testID={`guest-rsvp-${r}`}
                >
                  <Text style={[s.optText, form.rsvp === r && { color: "#fff" }]}>
                    {r === "yes" ? t("rsvp_yes")
                     : r === "no" ? t("rsvp_no")
                     : r === "maybe" ? t("rsvp_maybe") : t("rsvp_pending")}
                  </Text>
                </Pressable>
              ))}
            </View>
            <View style={{ height: spacing.lg }} />
            <GradientButton testID="guest-save-btn" label={t("save")} onPress={save} />
          </KeyboardAwareScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm },
  pdfBtn: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: "#D6577A", borderRadius: 999 },
  pdfTxt: { color: "#fff", fontSize: 11, fontWeight: "700" },
  filterRow: { flexDirection: "row", gap: 8, paddingHorizontal: spacing.lg, marginBottom: spacing.sm, flexWrap: "wrap" },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: radii.pill,
    backgroundColor: "#fff", borderWidth: 1, borderColor: colors.borderSubtle,
  },
  chipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { color: colors.textBody, fontWeight: "600", fontSize: 13 },
  gAvatar: {
    width: 44, height: 44, borderRadius: 22, backgroundColor: colors.lightWash,
    alignItems: "center", justifyContent: "center",
  },
  gName: { fontSize: 16, fontWeight: "600", color: colors.textHeading },
  iconBtn: { padding: 8, borderRadius: 999, backgroundColor: colors.lightWash },
  fab: { position: "absolute", left: spacing.lg, right: spacing.lg, bottom: spacing.lg },
  optionRow: { flexDirection: "row", gap: 8, flexWrap: "wrap", marginTop: 6 },
  opt: {
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: radii.pill,
    backgroundColor: "#fff", borderWidth: 1, borderColor: colors.borderSubtle,
  },
  optActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  optText: { color: colors.textBody, fontWeight: "600", fontSize: 13 },
});
