import { useCallback, useEffect, useState } from "react";
import { FlatList, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useNavigation, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";

import { apiFetch } from "@/src/auth";
import { useLang, type Lang } from "@/src/i18n";
import { colors, radii, shadows, spacing } from "@/src/theme";
import { Card, Muted } from "@/src/ui";

type Vendor = {
  vendor_id: string;
  name: string;
  category: string;
  slogan?: string;
  cover?: string;
  logo?: string;
  rating?: number;
  reviews_count?: number;
  price_range?: string;
  region?: string;
  phone?: string;
  verified?: boolean;
  approved?: boolean;
  premium?: boolean;
};

type Category = { key: string; fr: string; en: string; icon: string };

const CAT_ICON: Record<string, any> = {
  venues: "business",
  villas: "home",
  hotels: "bed",
  halls: "albums",
  decorations: "flower",
  lights: "bulb",
  transportation: "car",
  photography: "camera",
  catering: "restaurant",
  makeup: "color-palette",
  entertainment: "musical-notes",
  djs: "disc",
  cakes: "ice-cream",
  bar: "wine",
  planners: "clipboard",
  flowers: "flower",
  invitations: "mail",
  rentals: "cube",
  honeymoon: "airplane",
  menswear: "shirt",
  gifts: "gift",
  mc: "megaphone",
};

export default function Vendors() {
  const { t, lang } = useLang();
  const router = useRouter();
  const navigation = useNavigation();
  const params = useLocalSearchParams<{ q?: string; label?: string; category?: string }>();
  const [cats, setCats] = useState<Category[]>([]);
  const [active, setActive] = useState<string>("all");
  const [items, setItems] = useState<Vendor[]>([]);
  const [search, setSearch] = useState<string>("");
  const [favorites, setFavorites] = useState<Set<string>>(new Set());

  // Reset filter when user re-taps the Vendors tab from the bottom nav.
  useEffect(() => {
    const unsub = (navigation as any).addListener?.("tabPress", () => {
      setActive("all");
      setSearch("");
      // Clear any lingering category/search params from previous deep-links.
      router.setParams({ category: undefined, q: undefined, label: undefined } as any);
    });
    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navigation]);

  // Load favorites
  useEffect(() => {
    apiFetch<Record<string, string[]>>("/favorites/ids")
      .then((r) => setFavorites(new Set([...(r.vendor || []), ...(r.venue || [])])))
      .catch(() => {});
  }, []);

  const toggleFavorite = useCallback(async (vendorId: string) => {
    const isFav = favorites.has(vendorId);
    setFavorites((prev) => {
      const next = new Set(prev);
      if (isFav) next.delete(vendorId);
      else next.add(vendorId);
      return next;
    });
    try {
      await apiFetch(`/favorites/${vendorId}`, { method: isFav ? "DELETE" : "POST" });
    } catch {
      // revert on error
      setFavorites((prev) => {
        const next = new Set(prev);
        if (isFav) next.add(vendorId);
        else next.delete(vendorId);
        return next;
      });
    }
  }, [favorites]);

  // Sync the search box with incoming directory query
  useEffect(() => {
    if (typeof params.q === "string" && params.q !== search) {
      setSearch(params.q);
      setActive("all"); // free-text search overrides chip filter
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.q]);

  // Apply the category filter when navigated from a home category chip
  useEffect(() => {
    if (typeof params.category === "string" && params.category) {
      setActive(params.category);
      setSearch("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.category]);

  useEffect(() => {
    (async () => {
      try {
        const r = await apiFetch<{ items: Category[] }>("/vendors/categories");
        setCats(r.items);
      } catch {}
    })();
  }, []);

  const load = useCallback(async () => {
    try {
      const qs: string[] = ["limit=2000"];
      if (active !== "all") qs.push(`category=${encodeURIComponent(active)}`);
      if (search.trim()) qs.push(`q=${encodeURIComponent(search.trim())}`);
      const path = `/vendors?${qs.join("&")}`;
      const r = await apiFetch<{ items: Vendor[] }>(path);
      setItems(r.items);
    } catch {}
  }, [active, search]);

  // Debounce search so we don't hammer the API on every keystroke
  useEffect(() => {
    const id = setTimeout(load, 300);
    return () => clearTimeout(id);
  }, [load]);

  const clearSearch = () => {
    setSearch("");
    if (params.q || params.label) {
      router.setParams({ q: undefined, label: undefined } as any);
    }
  };

  const subtitle = search.trim()
    ? `${items.length} · ${t("results_for")} "${params.label || search.trim()}"`
    : `${items.length} ${t("vendors")}`;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top"]}>
      {/* Compact header row: title + count pill */}
      <View style={s.headerRow}>
        <View style={{ flex: 1 }}>
          <Text style={s.headerTitle}>{t("vendors")}</Text>
          <Text style={s.headerSub} testID="vendor-list-subtitle">{subtitle}</Text>
        </View>
        <Pressable
          onPress={() => router.push("/vendor-directory")}
          testID="vendor-check-all-cta"
          style={s.gridBtnWrap}
          hitSlop={6}
        >
          <LinearGradient
            colors={colors.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={s.gridBtn}
          >
            <Ionicons name="grid" size={18} color="#fff" />
          </LinearGradient>
        </Pressable>
        <Pressable
          onPress={() => router.push("/vendor-map" as any)}
          style={s.mapBtn}
          testID="vendor-map-btn"
        >
          <Ionicons name="map" size={18} color="#fff" />
        </Pressable>
      </View>

      {/* Compact search bar */}
      <View style={s.searchRow}>
        <View style={s.searchWrapCompact}>
          <Ionicons name="search" size={17} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t("search_vendors_placeholder")}
            placeholderTextColor={colors.textMuted}
            style={s.searchInput}
            autoCorrect={false}
            returnKeyType="search"
            testID="vendor-search-input"
          />
          {search.length > 0 ? (
            <Pressable onPress={clearSearch} testID="vendor-search-clear" hitSlop={10}>
              <Ionicons name="close-circle" size={17} color={colors.textMuted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      <View
        style={{
          height: 52,
          flexShrink: 0,
          flexGrow: 0,
          marginTop: 4,
          marginBottom: 4,
        }}
      >
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flex: 1 }}
          contentContainerStyle={{
            paddingHorizontal: spacing.lg,
            alignItems: "center",
            height: 52,
            gap: 8,
          }}
        >
          <Chip
            label={t("all")}
            icon="apps"
            active={active === "all"}
            onPress={() => setActive("all")}
            testID="vendor-cat-all"
          />
          {cats.map((c) => (
            <Chip
              key={c.key}
              label={(c as any)[lang as Lang]}
              icon={CAT_ICON[c.key]}
              active={active === c.key}
              onPress={() => setActive(c.key)}
              testID={`vendor-cat-${c.key}`}
            />
          ))}
        </ScrollView>
      </View>

      <FlatList
        data={items}
        keyExtractor={(i) => i.vendor_id}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 80, gap: spacing.md }}
        ListEmptyComponent={
          <Card>
            <Muted>{search.trim() ? t("no_results") : t("empty_list")}</Muted>
          </Card>
        }
        renderItem={({ item }) => {
          const catLabel = cats.find((c) => c.key === item.category);
          const catName = catLabel ? (lang === "fr" ? catLabel.fr : catLabel.en) : item.category;
          return (
          <Pressable
            onPress={() => router.push(`/vendor/${item.vendor_id}`)}
            testID={`vendor-card-${item.vendor_id}`}
            style={s.richCard}
          >
            {/* Cover image with overlay icon */}
            <View style={s.coverWrap}>
              {item.cover ? (
                <Image source={{ uri: item.cover }} style={s.cover} />
              ) : (
                <View style={[s.cover, { backgroundColor: colors.lightWash }]} />
              )}
              {item.premium ? (
                <View style={s.premiumChip}>
                  <Ionicons name="flash" size={14} color="#fff" />
                </View>
              ) : null}
              {/* Logo circle overlapping cover */}
              <View style={s.logoCircle}>
                {item.logo ? (
                  <Image source={{ uri: item.logo }} style={s.logoImg} />
                ) : (
                  <Text style={s.logoTxt}>{(item.name || "?").charAt(0).toUpperCase()}</Text>
                )}
              </View>
            </View>

            {/* Body */}
            <View style={{ padding: spacing.md, paddingTop: 36 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Text style={s.richName} numberOfLines={1}>{item.name}</Text>
                {(item.approved !== false || item.verified) ? (
                  <Ionicons name="checkmark-circle" size={18} color="#1DA1F2" />
                ) : null}
              </View>
              {item.slogan ? <Text style={s.richSlogan} numberOfLines={1}>{item.slogan}</Text> : null}

              {item.phone ? (
                <View style={s.phoneRow}>
                  <Ionicons name="call" size={14} color={colors.textMuted} />
                  <Text style={s.phoneTxt} numberOfLines={1}>{item.phone}</Text>
                </View>
              ) : null}

              {/* Category badge + favorite */}
              <View style={s.cardFooterRow}>
                <View style={s.catBadge}>
                  <View style={s.catBadgeIcon}>
                    <Ionicons name="bookmark" size={12} color="#fff" />
                  </View>
                  <Text style={s.catBadgeTxt} numberOfLines={1}>{catName}</Text>
                </View>
                <Pressable
                  onPress={(e) => {
                    e.stopPropagation();
                    toggleFavorite(item.vendor_id);
                  }}
                  hitSlop={8}
                  style={s.favBtn}
                  testID={`fav-${item.vendor_id}`}
                >
                  <Ionicons
                    name={favorites.has(item.vendor_id) ? "heart" : "heart-outline"}
                    size={18}
                    color={favorites.has(item.vendor_id) ? "#D6577A" : colors.textMuted}
                  />
                </Pressable>
              </View>

              {/* Rating + location compact row */}
              {(item.rating || item.region) ? (
                <View style={s.metaRow}>
                  {item.rating ? (
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
                      <Ionicons name="star" size={12} color={colors.gold} />
                      <Text style={s.metaTxt}>{item.rating?.toFixed(1)} ({item.reviews_count || 0})</Text>
                    </View>
                  ) : null}
                  {item.region ? <Text style={s.metaTxt}>📍 {item.region}</Text> : null}
                  {item.price_range ? <Text style={[s.metaTxt, { color: colors.primary, fontWeight: "700" }]}>{item.price_range}</Text> : null}
                </View>
              ) : null}
            </View>
          </Pressable>
          );
        }}
      />
    </SafeAreaView>
  );
}

function Chip({
  label, active, onPress, icon, testID,
}: { label: string; active: boolean; onPress: () => void; icon?: any; testID: string }) {
  const content = (
    <>
      {icon ? (
        <Ionicons
          name={icon}
          size={15}
          color={active ? "#fff" : colors.primary}
          style={{ marginRight: 6 }}
        />
      ) : null}
      <Text
        numberOfLines={1}
        style={{
          color: active ? "#fff" : colors.textBody,
          fontWeight: "700",
          fontSize: 13,
          lineHeight: 16,
        }}
      >
        {label}
      </Text>
    </>
  );

  if (active) {
    return (
      <Pressable
        onPress={onPress}
        testID={testID}
        style={{ height: 42, borderRadius: 21, alignSelf: "center", flexShrink: 0 }}
      >
        <LinearGradient
          colors={colors.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={s.chipActive}
        >
          {content}
        </LinearGradient>
      </Pressable>
    );
  }

  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      style={[
        { height: 42, borderRadius: 21, alignSelf: "center", flexShrink: 0 },
        s.chip,
      ]}
    >
      {content}
    </Pressable>
  );
}

const s = StyleSheet.create({
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: 4,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: "800",
    color: colors.textHeading,
    fontFamily: "serif" as any,
    letterSpacing: -0.3,
    lineHeight: 26,
  },
  headerSub: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: "600",
    marginTop: 1,
  },
  gridBtnWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: "hidden",
    ...shadows.button,
  },
  gridBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  mapBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
  searchRow: {
    paddingHorizontal: spacing.lg,
    paddingBottom: 4,
  },
  searchWrapCompact: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fff",
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    height: 40,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  searchWrap: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fff",
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.textHeading,
    paddingVertical: 0,
  },
  cta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 14,
    borderRadius: radii.pill,
    ...shadows.button,
  },
  ctaTxt: { color: "#fff", fontWeight: "700", fontSize: 15 },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  chipActive: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 18,
    height: 42,
    borderRadius: 21,
    ...shadows.button,
  },
  card: {
    backgroundColor: "#fff", borderRadius: radii.xl, overflow: "hidden",
    borderWidth: 1, borderColor: colors.borderSubtle, ...shadows.card,
  },
  cover: { width: "100%", height: 180 },
  cardBody: { padding: spacing.md },
  rating: { fontSize: 13, color: colors.textHeading, fontWeight: "700" },
  name: { fontSize: 18, fontWeight: "700", color: colors.textHeading, marginTop: 6 },
  price: { color: colors.primary, fontWeight: "700", fontSize: 13 },

  // ── Rich vendor card (Allô-Location style) ─────────────────────
  richCard: {
    backgroundColor: "#fff",
    borderRadius: radii.xl,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...shadows.card,
  },
  coverWrap: { width: "100%", height: 160, position: "relative" },
  premiumChip: {
    position: "absolute",
    top: 12,
    left: 12,
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: "rgba(255,255,255,0.18)",
    borderWidth: 1.5,
    borderColor: "#7DD3FC",
    alignItems: "center",
    justifyContent: "center",
  },
  logoCircle: {
    position: "absolute",
    left: spacing.md,
    bottom: -32,
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#fff",
    borderWidth: 3,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    ...shadows.card,
  },
  logoImg: { width: "100%", height: "100%", borderRadius: 36 },
  logoTxt: { fontSize: 28, fontWeight: "800", color: colors.primary, fontFamily: "serif" as any },
  richName: { fontSize: 22, fontWeight: "800", color: colors.textHeading, fontFamily: "serif" as any, letterSpacing: -0.3, flexShrink: 1 },
  richSlogan: { fontSize: 14, color: colors.textMuted, marginTop: 2 },
  phoneRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 12 },
  phoneTxt: { fontSize: 14, color: colors.textHeading, fontWeight: "600" },
  cardFooterRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 14,
    gap: 8,
  },
  catBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#fff",
    paddingRight: 12,
    paddingLeft: 4,
    paddingVertical: 4,
    borderRadius: 999,
    flexShrink: 1,
  },
  catBadgeIcon: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#D6577A",
    alignItems: "center",
    justifyContent: "center",
  },
  catBadgeTxt: { fontSize: 13, color: colors.textHeading, fontWeight: "600", flexShrink: 1 },
  favBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#F4EAE7",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 10, flexWrap: "wrap" },
  metaTxt: { fontSize: 11, color: colors.textMuted, fontWeight: "600" },
});
