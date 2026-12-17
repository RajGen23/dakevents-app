import { useCallback, useEffect, useState } from "react";
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";

import { apiFetch } from "@/src/auth";
import { useLang } from "@/src/i18n";
import { colors, radii, spacing } from "@/src/theme";
import { Card, Field, GradientButton, H1, H2, Muted, ScreenHeader, HeaderActionBtn, useFabBottomOffset } from "@/src/ui";
import { exportHtmlAsPdf, wrapPdf, exportCsv } from "@/src/utils/pdf";

type Item = {
  budget_id: string;
  category: string;
  item: string;
  estimated: number;
  actual: number;
  paid: number;
  notes?: string;
};

const CATEGORIES = ["Lieu", "Traiteur", "Photo", "Décoration", "Tenue", "DJ", "Voyage", "Autre"];

export default function Budget() {
  const { t } = useLang();
  const router = useRouter();
  const fabBottom = useFabBottomOffset();
  const [items, setItems] = useState<Item[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Item | null>(null);
  const [form, setForm] = useState<Partial<Item>>({});

  const load = useCallback(async () => {
    try {
      const r = await apiFetch<{ items: Item[] }>("/budget");
      setItems(r.items);
    } catch {}
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const totals = items.reduce(
    (a, b) => ({ est: a.est + b.estimated, act: a.act + b.actual, paid: a.paid + b.paid }),
    { est: 0, act: 0, paid: 0 },
  );

  const openNew = () => {
    setEditing(null);
    setForm({ category: "Autre", item: "", estimated: 0, actual: 0, paid: 0 });
    setOpen(true);
  };

  const save = async () => {
    if (!form.item?.trim()) return;
    const body = {
      category: form.category || "Autre",
      item: form.item!,
      estimated: Number(form.estimated) || 0,
      actual: Number(form.actual) || 0,
      paid: Number(form.paid) || 0,
      vendor_id: null,
      notes: form.notes || "",
    };
    if (editing) {
      await apiFetch(`/budget/${editing.budget_id}`, { method: "PUT", body: JSON.stringify(body) });
    } else {
      await apiFetch("/budget", { method: "POST", body: JSON.stringify(body) });
    }
    setOpen(false);
    load();
  };

  const remove = async (id: string) => {
    await apiFetch(`/budget/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top"]}>
      <ScreenHeader
        title={t("budget")}
        onBack={() => router.back()}
        actions={
          items.length === 0 ? (
            <HeaderActionBtn icon="sparkles" label="Defaults" color="#D6577A" onPress={async () => { await apiFetch("/budget/seed-default", { method: "POST" }); load(); }} testID="budget-seed-btn" />
          ) : (
            <>
              <HeaderActionBtn icon="grid" label="Excel" color="#10A37F" onPress={async () => {
                const rows: any[][] = [
                  ["Catégorie", "Item", "Estimé (₣)", "Réel (₣)", "Payé (₣)", "Notes"],
                  ...items.map((b: any) => [b.category, b.item, b.estimated || 0, b.actual || 0, b.paid || 0, b.notes || ""]),
                ];
                await exportCsv(rows, "budget");
              }} testID="budget-xls-btn" />
              <HeaderActionBtn icon="document-text" label="PDF" color="#D6577A" onPress={async () => {
                const grouped = new Map<string, any[]>();
                items.forEach((b: any) => {
                  const k = b.category || "Autre";
                  if (!grouped.has(k)) grouped.set(k, []);
                  grouped.get(k)!.push(b);
                });
                const sections = Array.from(grouped.entries()).map(([cat, list]) => {
                  const subEst = list.reduce((a, b) => a + (b.estimated || 0), 0);
                  const subAct = list.reduce((a, b) => a + (b.actual || 0), 0);
                  const rows = list.map((b) => `<tr><td>${b.item}</td><td>${(b.estimated || 0).toLocaleString()} F</td><td>${(b.actual || 0).toLocaleString()} F</td><td>${(b.paid || 0).toLocaleString()} F</td></tr>`).join("");
                  return `<h2>${cat} <span class="pill">${subEst.toLocaleString()} F est. · ${subAct.toLocaleString()} F réel</span></h2><table><tr><th>Item</th><th>Estimé</th><th>Réel</th><th>Payé</th></tr>${rows}</table>`;
                }).join("");
                const totalEst = items.reduce((a: number, b: any) => a + (b.estimated || 0), 0);
                const totalAct = items.reduce((a: number, b: any) => a + (b.actual || 0), 0);
                const summary = `<h2>Résumé</h2><table><tr><th>Total estimé</th><td><b>${totalEst.toLocaleString()} FCFA</b></td></tr><tr><th>Total réel</th><td><b>${totalAct.toLocaleString()} FCFA</b></td></tr></table>`;
                await exportHtmlAsPdf(wrapPdf("Budget de mariage", summary + sections), "budget.pdf");
              }} testID="budget-pdf-btn" />
            </>
          )
        }
      />

      <View style={{ paddingHorizontal: spacing.lg, marginBottom: spacing.md }}>
        <LinearGradient colors={colors.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.summary}>
          <View>
            <Text style={s.label}>{t("estimated")}</Text>
            <Text style={s.val}>{Math.round(totals.est).toLocaleString()} ₣</Text>
          </View>
          <View>
            <Text style={s.label}>{t("actual")}</Text>
            <Text style={s.val}>{Math.round(totals.act).toLocaleString()} ₣</Text>
          </View>
          <View>
            <Text style={s.label}>{t("paid")}</Text>
            <Text style={s.val}>{Math.round(totals.paid).toLocaleString()} ₣</Text>
          </View>
        </LinearGradient>
      </View>

      <FlatList
        data={items}
        keyExtractor={(i) => i.budget_id}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 }}
        ListEmptyComponent={
          <Card>
            <Muted>{t("empty_list")}</Muted>
          </Card>
        }
        renderItem={({ item }) => (
          <Card style={{ marginBottom: spacing.sm, padding: spacing.md }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.primary, fontSize: 11, fontWeight: "700", letterSpacing: 0.8 }}>
                  {item.category.toUpperCase()}
                </Text>
                <Text style={{ fontSize: 16, fontWeight: "700", color: colors.textHeading, marginTop: 4 }}>
                  {item.item}
                </Text>
                <View style={{ flexDirection: "row", gap: 12, marginTop: 6 }}>
                  <Muted>Prévu: {Math.round(item.estimated).toLocaleString()} ₣</Muted>
                  <Muted>Réel: {Math.round(item.actual).toLocaleString()} ₣</Muted>
                </View>
                <Text style={{ color: colors.success, fontSize: 13, marginTop: 2 }}>
                  Payé: {Math.round(item.paid).toLocaleString()} ₣
                </Text>
              </View>
              <Pressable onPress={() => remove(item.budget_id)} testID={`budget-del-${item.budget_id}`}>
                <Ionicons name="trash" size={18} color={colors.error} />
              </Pressable>
            </View>
          </Card>
        )}
      />

      <View style={[s.fab, { bottom: fabBottom }]}>
        <GradientButton testID="budget-add-btn" label={`+ ${t("add_expense")}`} onPress={openNew} />
      </View>

      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
          <KeyboardAwareScrollView
            contentContainerStyle={{ padding: spacing.lg }}
            keyboardShouldPersistTaps="handled"
            bottomOffset={24}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.lg }}>
              <H2>{editing ? t("edit") : t("add_expense")}</H2>
              <Pressable onPress={() => setOpen(false)}>
                <Ionicons name="close" size={28} color={colors.textHeading} />
              </Pressable>
            </View>
            <Text style={{ color: colors.primary, fontWeight: "700", marginBottom: 6 }}>{t("category")}</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: spacing.md }}>
              {CATEGORIES.map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setForm({ ...form, category: c })}
                  style={[
                    { paddingHorizontal: 12, paddingVertical: 8, borderRadius: radii.pill, backgroundColor: "#fff", borderWidth: 1, borderColor: colors.borderSubtle },
                    form.category === c && { backgroundColor: colors.primary, borderColor: colors.primary },
                  ]}
                  testID={`budget-cat-${c}`}
                >
                  <Text style={{ color: form.category === c ? "#fff" : colors.textBody, fontWeight: "600", fontSize: 12 }}>
                    {c}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Field
              testID="budget-input-item"
              label={t("item")}
              value={form.item || ""}
              onChangeText={(v) => setForm({ ...form, item: v })}
            />
            <Field
              testID="budget-input-est"
              label={t("estimated") + " (₣)"}
              value={String(form.estimated ?? "")}
              onChangeText={(v) => setForm({ ...form, estimated: Number(v) })}
              keyboardType="numeric"
            />
            <Field
              testID="budget-input-act"
              label={t("actual") + " (₣)"}
              value={String(form.actual ?? "")}
              onChangeText={(v) => setForm({ ...form, actual: Number(v) })}
              keyboardType="numeric"
            />
            <Field
              testID="budget-input-paid"
              label={t("paid") + " (₣)"}
              value={String(form.paid ?? "")}
              onChangeText={(v) => setForm({ ...form, paid: Number(v) })}
              keyboardType="numeric"
            />
            <GradientButton testID="budget-save-btn" label={t("save")} onPress={save} />
          </KeyboardAwareScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  summary: { flexDirection: "row", justifyContent: "space-between", borderRadius: radii.xl, padding: spacing.md },
  label: { color: "rgba(255,255,255,0.85)", fontSize: 11, fontWeight: "700", letterSpacing: 1, textTransform: "uppercase" },
  val: { color: "#fff", fontSize: 16, fontWeight: "700", marginTop: 4 },
  fab: { position: "absolute", left: spacing.lg, right: spacing.lg, bottom: spacing.lg },
});
