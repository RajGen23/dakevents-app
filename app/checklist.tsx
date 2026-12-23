import { useCallback, useEffect, useState } from "react";
import { Alert, FlatList, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";

import { apiFetch } from "@/src/auth";
import { useLang } from "@/src/i18n";
import { colors, radii, spacing } from "@/src/theme";
import { Card, Field, GradientButton, H1, H2, Muted, ScreenHeader, HeaderActionBtn, ui, useFabBottomOffset } from "@/src/ui";
import { exportHtmlAsPdf, wrapPdf, exportCsv } from "@/src/utils/pdf";

const PHASE_LABELS: Record<string, { en: string; fr: string }> = {
  "6mo": { en: "6+ Months Out", fr: "6+ Mois avant" },
  "4mo": { en: "4 Months Out", fr: "4 Mois avant" },
  "2mo": { en: "2 Months Out", fr: "2 Mois avant" },
  "1mo": { en: "1 Month Out", fr: "1 Mois avant" },
  "1wk": { en: "1 Week Out", fr: "1 Semaine avant" },
  "dayof": { en: "Day Of", fr: "Le grand jour" },
  "after": { en: "After Wedding", fr: "Après le mariage" },
  "general": { en: "Other", fr: "Autres" },
};
const PHASE_ORDER = ["6mo", "4mo", "2mo", "1mo", "1wk", "dayof", "after", "general"];

type Task = {
  task_id: string;
  title: string;
  due_date?: string;
  completed: boolean;
  category?: string;
  phase?: string;
};

export default function Checklist() {
  const { t } = useLang();
  const router = useRouter();
  const fabBottom = useFabBottomOffset();
  const [items, setItems] = useState<Task[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [form, setForm] = useState<Partial<Task>>({});

  const load = useCallback(async () => {
    try {
      const r = await apiFetch<{ items: Task[] }>("/tasks");
      setItems(r.items);
    } catch {}
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openNew = () => {
    setEditing(null);
    setForm({ title: "", due_date: "", completed: false, category: "general" });
    setOpen(true);
  };

  const toggle = async (task: Task) => {
    await apiFetch(`/tasks/${task.task_id}`, {
      method: "PUT",
      body: JSON.stringify({
        title: task.title,
        due_date: task.due_date || null,
        completed: !task.completed,
        category: task.category || "general",
        notes: "",
      }),
    });
    load();
  };

  const save = async () => {
    if (!form.title?.trim()) return;
    const body = {
      title: form.title!,
      due_date: form.due_date || null,
      completed: form.completed || false,
      category: form.category || "general",
      notes: "",
    };
    if (editing) {
      await apiFetch(`/tasks/${editing.task_id}`, { method: "PUT", body: JSON.stringify(body) });
    } else {
      await apiFetch("/tasks", { method: "POST", body: JSON.stringify(body) });
    }
    setOpen(false);
    load();
  };

  const remove = async (id: string) => {
    await apiFetch(`/tasks/${id}`, { method: "DELETE" });
    load();
  };

  const done = items.filter((i) => i.completed).length;
  const pct = items.length ? done / items.length : 0;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top"]}>
      <ScreenHeader
        title={t("checklist")}
        subtitle={`${done}/${items.length} ${t("done")}`}
        onBack={() => router.back()}
        actions={
          items.length === 0 ? (
            <HeaderActionBtn icon="sparkles" label={t("use_defaults") as any || "Use defaults"} color="#D6577A" onPress={async () => { await apiFetch("/tasks/seed-default", { method: "POST" }); load(); }} testID="checklist-seed-btn" />
          ) : (
            <>
              {/* Icon only: with its long label the title no longer fitted. */}
              <HeaderActionBtn icon="refresh" accessibilityLabel={t("reset_defaults_fr") as any} color="#D6577A" onPress={() => {
                Alert.alert(
                  t("reset_defaults_fr") as any,
                  t("reset_defaults_confirm") as any,
                  [
                    { text: t("cancel") as any, style: "cancel" },
                    {
                      text: t("confirm") as any,
                      style: "destructive",
                      onPress: async () => {
                        try {
                          await apiFetch("/tasks/reset-default", { method: "POST" });
                          load();
                        } catch {}
                      },
                    },
                  ],
                );
              }} testID="checklist-reset-btn" />
              <HeaderActionBtn icon="grid" label="Excel" color="#10A37F" onPress={async () => {
                const rows: any[][] = [
                  ["Phase", "Tâche", "Catégorie", "Terminé", "Date"],
                  ...items.map((t: any) => [PHASE_LABELS[t.phase || "general"]?.fr || t.phase || "", t.title, t.category || "", t.completed ? "Oui" : "Non", t.due_date || ""]),
                ];
                const { exportCsv: e } = await import("@/src/utils/pdf");
                await e(rows, "checklist");
              }} testID="checklist-xls-btn" />
              <HeaderActionBtn icon="document-text" label="PDF" color="#D6577A" onPress={async () => {
                const grouped = new Map<string, Task[]>();
                items.forEach((t) => {
                  const k = t.phase || "general";
                  if (!grouped.has(k)) grouped.set(k, []);
                  grouped.get(k)!.push(t);
                });
                const sections = PHASE_ORDER.filter((p) => grouped.has(p)).map((p) => {
                  const tasks = grouped.get(p)!;
                  const done = tasks.filter((t) => t.completed).length;
                  const rows = tasks.map((t) => `<tr><td style="width:30px">${t.completed ? "☑" : "☐"}</td><td>${t.title}</td><td class="muted">${t.category || ""}</td></tr>`).join("");
                  return `<h2>${PHASE_LABELS[p]?.fr || p} <span class="pill">${done}/${tasks.length}</span></h2><table>${rows}</table>`;
                }).join("");
                await exportHtmlAsPdf(wrapPdf(t("checklist") as string, sections), "checklist.pdf");
              }} testID="checklist-pdf-btn" />
            </>
          )
        }
      />

      <View style={{ paddingHorizontal: spacing.lg, marginBottom: spacing.md }}>
        <View style={s.progressTrack}>
          <LinearGradient
            colors={colors.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={[s.progressFill, { width: `${pct * 100}%` }]}
          />
        </View>
        <Muted style={{ marginTop: 6 }}>{done}/{items.length} {t("done")}</Muted>
      </View>

      <FlatList
        data={items}
        keyExtractor={(i) => i.task_id}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 120 }}
        ListEmptyComponent={
          <Card>
            <Muted>{t("empty_list")}</Muted>
          </Card>
        }
        renderItem={({ item }) => (
          <Card style={{ marginBottom: spacing.sm, padding: spacing.md }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <Pressable onPress={() => toggle(item)} testID={`task-toggle-${item.task_id}`}>
                <Ionicons
                  name={item.completed ? "checkmark-circle" : "ellipse-outline"}
                  size={26}
                  color={item.completed ? colors.success : colors.primary}
                />
              </Pressable>
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    { fontSize: 15, fontWeight: "600", color: colors.textHeading },
                    item.completed && { textDecorationLine: "line-through", color: colors.textMuted },
                  ]}
                >
                  {item.title}
                </Text>
                {item.due_date ? (
                  <Muted style={{ marginTop: 4 }}>{new Date(item.due_date).toLocaleDateString()}</Muted>
                ) : null}
              </View>
              <Pressable onPress={() => remove(item.task_id)} testID={`task-del-${item.task_id}`}>
                <Ionicons name="trash" size={18} color={colors.error} />
              </Pressable>
            </View>
          </Card>
        )}
      />

      <View style={[s.fab, { bottom: fabBottom }]}>
        <GradientButton testID="checklist-add-btn" label={`+ ${t("add_task")}`} onPress={openNew} />
      </View>

      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
          <KeyboardAwareScrollView
            contentContainerStyle={{ padding: spacing.lg }}
            keyboardShouldPersistTaps="handled"
            bottomOffset={24}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.lg }}>
              <H2>{editing ? t("edit") : t("add_task")}</H2>
              <Pressable onPress={() => setOpen(false)}>
                <Ionicons name="close" size={28} color={colors.textHeading} />
              </Pressable>
            </View>
            <Field
              testID="task-input-title"
              label={t("task_title")}
              value={form.title || ""}
              onChangeText={(v) => setForm({ ...form, title: v })}
            />
            <Field
              testID="task-input-date"
              label={t("due_date") + " (YYYY-MM-DD)"}
              value={form.due_date || ""}
              onChangeText={(v) => setForm({ ...form, due_date: v })}
              autoCapitalize="none"
            />
            <Field
              testID="task-input-category"
              label={t("category")}
              value={form.category || ""}
              onChangeText={(v) => setForm({ ...form, category: v })}
            />
            <GradientButton testID="task-save-btn" label={t("save")} onPress={save} />
          </KeyboardAwareScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  progressTrack: { height: 10, backgroundColor: colors.lightWash, borderRadius: 5, overflow: "hidden" },
  progressFill: { height: "100%", borderRadius: 5 },
  fab: { position: "absolute", left: spacing.lg, right: spacing.lg, bottom: spacing.lg },
});
