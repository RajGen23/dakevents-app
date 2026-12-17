// Browse invitation templates by category.
import { useCallback, useEffect, useMemo, useState } from "react";
import { FlatList, Image, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { useLang } from "@/src/i18n";
import { PAYMENTS_ENABLED } from "@/src/features";
import { luxe, spacing } from "@/src/theme";
import { ScreenHeader } from "@/src/ui";
import { CATEGORY_META, type InvitationTemplate, type TemplateCategory } from "@/src/data/templates";
import { clearTemplatesCache, loadTemplates } from "@/src/data/templates-runtime";
import { apiFetch } from "@/src/auth";

const openExternal = (url: string) => {
  if (Platform.OS === "web") {
    // Use _blank so it doesn't replace the app's current window
    try { window.open(url, "_blank", "noopener,noreferrer"); } catch { Linking.openURL(url); }
  } else {
    Linking.openURL(url).catch(() => {});
  }
};

export default function InvitationTemplates() {
  const router = useRouter();
  const { lang } = useLang();
  const [cat, setCat] = useState<TemplateCategory>("wedding");
  const [unlocked, setUnlocked] = useState(false);
  const [items, setItems] = useState<InvitationTemplate[]>([]);

  useEffect(() => {
    apiFetch<{ unlocked: boolean }>("/inv3d/status")
      .then((r) => setUnlocked(!!r.unlocked))
      .catch(() => {});
  }, []);

  const refresh = useCallback(async () => {
    clearTemplatesCache();
    const list = await loadTemplates(true);
    // Premium designs return once they can actually be paid for.
    setItems(PAYMENTS_ENABLED ? list : list.filter((x) => !x.is_premium));
  }, []);

  useEffect(() => { refresh(); }, [refresh]);
  useFocusEffect(useCallback(() => { refresh(); }, [refresh]));

  const cats = useMemo(() => Object.keys(CATEGORY_META) as TemplateCategory[], []);
  const list = useMemo(() => items.filter((t) => t.category === cat), [cat, items]);

  const openTemplate = (id: string, premium: boolean) => {
    if (premium && !unlocked) {
      router.push("/invitation-3d" as any);
      return;
    }
    router.push({ pathname: "/invitation-editor" as any, params: { id } });
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: luxe.bg }} edges={["top"]}>
      <ScreenHeader
        title={lang === "fr" ? "Templates d'invitation" : "Invitation Templates"}
        subtitle={lang === "fr" ? `${items.length} designs` : `${items.length} designs`}
        onBack={() => router.back()}
      />
      {/* Category tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ maxHeight: 56 }} contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: 8, alignItems: "center" }}>
        {cats.map((c) => {
          const meta = CATEGORY_META[c];
          const active = cat === c;
          return (
            <Pressable key={c} onPress={() => setCat(c)} style={[s.catChip, active && { backgroundColor: meta.color, borderColor: meta.color }]}>
              <Ionicons name={meta.icon as any} size={14} color={active ? "#fff" : meta.color} />
              <Text style={[s.catChipTxt, active && { color: "#fff" }]}>{lang === "fr" ? meta.fr : meta.en}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <FlatList
        data={list}
        numColumns={2}
        keyExtractor={(t) => t.id}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 60 }}
        columnWrapperStyle={{ gap: 10 }}
        ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
        ListHeaderComponent={null}
        renderItem={({ item }) => (
          <Pressable style={s.card} onPress={() => openTemplate(item.id, item.is_premium)} testID={`tmpl-${item.id}`}>
            <Image source={{ uri: item.thumbnail }} style={s.thumb} />
            {item.is_premium ? (
              <View style={s.premBadge}>
                <Ionicons name="diamond" size={10} color="#fff" />
                <Text style={s.premTxt}>{lang === "fr" ? "Premium" : "Premium"}</Text>
              </View>
            ) : (
              <View style={s.freeBadge}><Text style={s.freeTxt}>{lang === "fr" ? "Gratuit" : "Free"}</Text></View>
            )}
            <View style={{ padding: 10 }}>
              <Text style={s.cardTitle} numberOfLines={1}>{lang === "fr" ? item.name_fr : item.name_en}</Text>
              <Text style={s.cardSub} numberOfLines={1}>{lang === "fr" ? CATEGORY_META[item.category].fr : CATEGORY_META[item.category].en}</Text>
            </View>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  catChip: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: "#fff", borderWidth: 1, borderColor: luxe.borderSoft, height: 36 },
  catChipTxt: { fontSize: 12, fontWeight: "700", color: luxe.textBody },
  card: { flex: 1, backgroundColor: "#fff", borderRadius: 14, borderWidth: 1, borderColor: luxe.borderSoft, overflow: "hidden" },
  thumb: { width: "100%", aspectRatio: 0.75, backgroundColor: luxe.blushWash },
  premBadge: { position: "absolute", top: 8, right: 8, flexDirection: "row", alignItems: "center", gap: 3, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: "#A347B5" },
  premTxt: { color: "#fff", fontSize: 9, fontWeight: "800" },
  freeBadge: { position: "absolute", top: 8, right: 8, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: "#10A37F" },
  freeTxt: { color: "#fff", fontSize: 9, fontWeight: "800" },
  cardTitle: { fontSize: 13, fontWeight: "700", color: luxe.textHeading },
  cardSub: { fontSize: 10, color: luxe.textMuted, marginTop: 2 },
  sectionLabel: { fontSize: 11, fontWeight: "800", color: luxe.rose, letterSpacing: 0.8, textTransform: "uppercase" },
  inspoCard: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, padding: 12, borderRadius: 14 },
  inspoTitle: { color: "#fff", fontSize: 13, fontWeight: "800" },
  inspoSub: { color: "rgba(255,255,255,0.85)", fontSize: 10, marginTop: 2 },
});
