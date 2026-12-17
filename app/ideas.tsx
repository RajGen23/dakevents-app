// Wedding Ideas / Inspiration feed — Pinterest-style 2-column masonry grid.
// Lets users browse, filter by theme, search, and save favorites.
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { apiFetch } from "@/src/auth";
import { useLang } from "@/src/i18n";
import { luxe, spacing } from "@/src/theme";
import { refreshFavoriteIds, useFavorites } from "@/src/favorites";

const { width: SCREEN_W } = Dimensions.get("window");
const COL_GAP = 10;
const COL_W = (SCREEN_W - spacing.lg * 2 - COL_GAP) / 2;

type Idea = {
  idea_id: string;
  title: string;
  theme: string;
  image?: string;
  source?: string;
  vendor_id?: string;
};

type Theme = { key: string; fr: string; en: string; icon: string };

export default function Ideas() {
  const { t, lang } = useLang();
  const router = useRouter();
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [themes, setThemes] = useState<Theme[]>([]);
  const [activeTheme, setActiveTheme] = useState("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const { isFav, toggle } = useFavorites("idea");

  const load = useCallback(async (theme: string, q: string) => {
    setLoading(true);
    try {
      const search = new URLSearchParams();
      if (theme && theme !== "all") search.append("theme", theme);
      if (q.trim()) search.append("q", q.trim());
      const qs = search.toString();
      const [iR, tR] = await Promise.all([
        apiFetch<{ items: Idea[] }>(`/ideas${qs ? "?" + qs : ""}`),
        themes.length === 0
          ? apiFetch<{ items: Theme[] }>("/ideas/themes")
          : Promise.resolve({ items: themes }),
      ]);
      setIdeas(iR.items || []);
      if (themes.length === 0) setThemes(tR.items || []);
    } finally {
      setLoading(false);
    }
  }, [themes]);

  useEffect(() => { load(activeTheme, query); }, []);
  useFocusEffect(useCallback(() => { refreshFavoriteIds(); }, []));

  // Build a stable 2-column split (alternate items by index for visual balance)
  const [left, right] = useMemo(() => {
    const l: Idea[] = [];
    const r: Idea[] = [];
    ideas.forEach((it, i) => (i % 2 === 0 ? l : r).push(it));
    return [l, r];
  }, [ideas]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: luxe.bg }} edges={["top"]}>
      <View style={s.header}>
        <Pressable onPress={() => router.back()} style={s.backBtn} testID="ideas-back">
          <Ionicons name="chevron-back" size={22} color={luxe.textHeading} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>{t("ideas")}</Text>
          <Text style={s.subtitle}>{t("inspiration")}</Text>
        </View>
        <Pressable onPress={() => router.push("/saved")} style={s.backBtn} testID="ideas-saved">
          <Ionicons name="heart-outline" size={20} color={luxe.rose} />
        </Pressable>
      </View>

      {/* search */}
      <View style={s.searchWrap}>
        <Ionicons name="search" size={16} color={luxe.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() => load(activeTheme, query)}
          returnKeyType="search"
          placeholder={t("search_ideas")}
          placeholderTextColor={luxe.textMuted}
          style={s.searchInput}
          testID="ideas-search"
        />
        {query ? (
          <Pressable onPress={() => { setQuery(""); load(activeTheme, ""); }} hitSlop={8}>
            <Ionicons name="close-circle" size={16} color={luxe.textMuted} />
          </Pressable>
        ) : null}
      </View>

      {/* theme chips */}
      <View style={s.chipsWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flex: 1 }}
          contentContainerStyle={s.chipsRow}
        >
          {themes.map((th) => {
            const active = activeTheme === th.key;
            return (
              <Pressable
                key={th.key}
                onPress={() => { setActiveTheme(th.key); load(th.key, query); }}
                style={[
                  { height: 42, borderRadius: 21, flexShrink: 0, alignSelf: "center" },
                  s.chip,
                  active && s.chipActive,
                ]}
                testID={`ideas-theme-${th.key}`}
              >
                <Ionicons name={th.icon as any} size={15} color={active ? "#fff" : luxe.rose} />
                <Text
                  numberOfLines={1}
                  style={[s.chipTxt, active && { color: "#fff" }]}
                >
                  {(th as any)[lang]}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* grid */}
      {loading && ideas.length === 0 ? (
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
          <ActivityIndicator color={luxe.rose} />
        </View>
      ) : ideas.length === 0 ? (
        <View style={{ padding: spacing.lg, alignItems: "center", marginTop: 40 }}>
          <Ionicons name="sparkles-outline" size={36} color={luxe.textMuted} />
          <Text style={{ marginTop: 10, color: luxe.textMuted }}>{t("no_ideas")}</Text>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={s.gridWrap}
          showsVerticalScrollIndicator={false}
        >
          <View style={s.grid}>
            {[left, right].map((col, ci) => (
              <View key={ci} style={{ flex: 1, gap: COL_GAP }}>
                {col.map((idea, idx) => (
                  <IdeaCard
                    key={idea.idea_id}
                    idea={idea}
                    fav={isFav(idea.idea_id, "idea")}
                    onToggleFav={() => toggle(idea.idea_id, "idea")}
                    onPress={() => idea.vendor_id && router.push(`/vendor/${idea.vendor_id}`)}
                    aspect={[0.9, 1.3, 1.1, 1.45][(ci * 2 + idx) % 4]}
                  />
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function IdeaCard({
  idea,
  fav,
  onToggleFav,
  onPress,
  aspect,
}: {
  idea: Idea;
  fav: boolean;
  onToggleFav: () => void;
  onPress: () => void;
  aspect: number;
}) {
  return (
    <Pressable onPress={onPress} style={s.card}>
      <View style={{ width: "100%", height: COL_W * aspect, backgroundColor: luxe.blushSoft }}>
        {idea.image ? (
          <Image source={{ uri: idea.image }} style={{ width: "100%", height: "100%" }} />
        ) : null}
        <Pressable style={s.heart} onPress={onToggleFav} hitSlop={6} testID={`fav-idea-${idea.idea_id}`}>
          <Ionicons name={fav ? "heart" : "heart-outline"} size={16} color={fav ? luxe.rose : luxe.textHeading} />
        </Pressable>
      </View>
      <View style={{ padding: 10 }}>
        <Text style={s.cardTitle} numberOfLines={2}>{idea.title}</Text>
      </View>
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
  subtitle: { fontSize: 12, color: luxe.textMuted },
  searchWrap: {
    flexDirection: "row", alignItems: "center", gap: 8,
    marginHorizontal: spacing.lg, paddingHorizontal: 14, paddingVertical: 10,
    backgroundColor: "#fff", borderRadius: 18,
    borderWidth: 1, borderColor: luxe.borderSoft,
  },
  searchInput: { flex: 1, fontSize: 14, color: luxe.textHeading, paddingVertical: 0 },
  chipsWrap: {
    height: 60,
    flexShrink: 0,
    flexGrow: 0,
    marginTop: 4,
    marginBottom: 4,
  },
  chipsRow: {
    paddingHorizontal: spacing.lg,
    alignItems: "center",
    height: 60,
    gap: 8,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingHorizontal: 16,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: luxe.borderSoft,
  },
  chipActive: { backgroundColor: luxe.rose, borderColor: luxe.rose },
  chipTxt: { fontSize: 13, fontWeight: "700", color: luxe.textHeading, lineHeight: 16 },
  gridWrap: { padding: spacing.lg, paddingBottom: 80 },
  grid: { flexDirection: "row", gap: COL_GAP },
  card: {
    backgroundColor: "#fff", borderRadius: 18, overflow: "hidden",
    borderWidth: 1, borderColor: luxe.borderSoft,
  },
  heart: {
    position: "absolute", top: 8, right: 8,
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center", justifyContent: "center",
  },
  cardTitle: { fontSize: 12, fontWeight: "600", color: luxe.textHeading, lineHeight: 16 },
});
