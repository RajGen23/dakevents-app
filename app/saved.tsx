// Saved / Favorites screen — surfaces all favorited vendors, venues and
// ideas across three filter tabs.
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { apiFetch } from "@/src/auth";
import { useLang } from "@/src/i18n";
import { luxe, spacing } from "@/src/theme";
import { refreshFavoriteIds, toggleFavorite } from "@/src/favorites";

type Item = {
  item_type: "vendor" | "venue" | "idea";
  item_id: string;
  item: any;
};

type TabKey = "vendor" | "venue" | "idea";

const TABS: { key: TabKey; labelKey: any; icon: string }[] = [
  { key: "vendor", labelKey: "saved_vendors", icon: "storefront-outline" },
  { key: "venue", labelKey: "saved_venues", icon: "business-outline" },
  { key: "idea", labelKey: "saved_ideas", icon: "sparkles-outline" },
];

export default function Saved() {
  const { t } = useLang();
  const router = useRouter();
  const [active, setActive] = useState<TabKey>("vendor");
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await apiFetch<{ items: Item[] }>("/favorites");
      setItems(r.items || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const filtered = items.filter((i) => i.item_type === active);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: luxe.bg }} edges={["top"]}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} style={s.backBtn} testID="saved-back">
          <Ionicons name="chevron-back" size={22} color={luxe.textHeading} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>{t("saved")}</Text>
        </View>
      </View>

      {/* tab pills */}
      <View style={s.tabs}>
        {TABS.map((tab) => (
          <Pressable
            key={tab.key}
            onPress={() => setActive(tab.key)}
            style={[s.tab, active === tab.key && s.tabActive]}
            testID={`saved-tab-${tab.key}`}
          >
            <Ionicons name={tab.icon as any} size={15} color={active === tab.key ? "#fff" : luxe.rose} />
            <Text style={[s.tabTxt, active === tab.key && { color: "#fff" }]}>
              {t(tab.labelKey)}
            </Text>
          </Pressable>
        ))}
      </View>

      {loading ? (
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator color={luxe.rose} />
        </View>
      ) : filtered.length === 0 ? (
        <View style={{ padding: spacing.lg, alignItems: "center", marginTop: 40 }}>
          <Ionicons name="heart-outline" size={36} color={luxe.textMuted} />
          <Text style={{ marginTop: 10, color: luxe.textMuted, textAlign: "center" }}>
            {t("no_saved")}
          </Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 80, gap: 12 }}>
          {filtered.map((fav) => (
            <Row
              key={`${fav.item_type}-${fav.item_id}`}
              fav={fav}
              onUnsave={async () => {
                await toggleFavorite(fav.item_type, fav.item_id);
                await refreshFavoriteIds();
                load();
              }}
              onOpen={() => {
                if (fav.item_type === "idea" && fav.item?.vendor_id) {
                  router.push(`/vendor/${fav.item.vendor_id}`);
                } else if ((fav.item_type === "vendor" || fav.item_type === "venue") && fav.item?.vendor_id) {
                  router.push(`/vendor/${fav.item.vendor_id}`);
                }
              }}
            />
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function Row({ fav, onUnsave, onOpen }: { fav: Item; onUnsave: () => void; onOpen: () => void }) {
  const img = fav.item?.image || fav.item?.cover || fav.item?.logo;
  const title = fav.item?.name || fav.item?.title || "—";
  const sub = fav.item?.location || fav.item?.theme || fav.item?.category;
  return (
    <Pressable style={s.row} onPress={onOpen}>
      <View style={s.thumb}>
        {img ? <Image source={{ uri: img }} style={{ width: "100%", height: "100%" }} /> : null}
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={s.rowTitle} numberOfLines={1}>{title}</Text>
        {sub ? <Text style={s.rowSub} numberOfLines={1}>{sub}</Text> : null}
      </View>
      <Pressable onPress={onUnsave} style={s.heartBtn} hitSlop={8}>
        <Ionicons name="heart" size={18} color={luxe.rose} />
      </Pressable>
    </Pressable>
  );
}

const s = StyleSheet.create({
  header: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19, backgroundColor: "#fff",
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: luxe.borderSoft,
  },
  title: { fontSize: 22, fontWeight: "700", color: luxe.textHeading, letterSpacing: -0.4 },
  tabs: { flexDirection: "row", gap: 8, paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  tab: {
    flex: 1, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6,
    paddingVertical: 10, borderRadius: 999, backgroundColor: "#fff",
    borderWidth: 1, borderColor: luxe.borderSoft,
  },
  tabActive: { backgroundColor: luxe.rose, borderColor: luxe.rose },
  tabTxt: { fontSize: 12, fontWeight: "600", color: luxe.textHeading },
  row: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: "#fff", borderRadius: 16, padding: 10,
    borderWidth: 1, borderColor: luxe.borderSoft,
  },
  thumb: {
    width: 64, height: 64, borderRadius: 12, overflow: "hidden",
    backgroundColor: luxe.blushSoft,
  },
  rowTitle: { fontSize: 14, fontWeight: "700", color: luxe.textHeading },
  rowSub: { fontSize: 12, color: luxe.textMuted, marginTop: 2 },
  heartBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: luxe.blushWash,
    alignItems: "center", justifyContent: "center",
  },
});
