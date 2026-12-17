import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  Dimensions,
  FlatList,
  Image,
  Keyboard,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { BlurView } from "expo-blur";
import { useFocusEffect, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

import { apiFetch, useAuth } from "@/src/auth";
import { useLang } from "@/src/i18n";
import {
  BOTTOM_PROMO_IMAGE,
  colors,
  HERO_SLIDESHOW_IMAGES,
  LOGO_LOCAL,
  luxe,
  LUXE_HERO,
  LUXE_PROMO_BANNERS,
  LUXE_PROMO_BG,
  LUXE_VENUE_THUMBS,
  radii,
  spacing,
} from "@/src/theme";
import { VendorDashboardView } from "@/src/vendor-dashboard";
import { refreshFavoriteIds, useFavorites } from "@/src/favorites";

const { width: SCREEN_W } = Dimensions.get("window");
const CARD_PAD = spacing.lg;
const VENUE_CARD_W = 150;

type DashboardData = {
  wedding: any | null;
  guests: { total: number; attending: number; pending: number };
  tasks: { total: number; done: number; upcoming: any[] };
  budget: { estimated: number; actual: number; paid: number; configured: number };
  timeline: any[];
};

type Vendor = {
  vendor_id: string;
  name: string;
  category: string;
  cover?: string;
  logo?: string;
  rating?: number;
  reviews_count?: number;
  location?: string;
  price_label?: string;
  starting_price?: number;
};

type InquiryList = { items: any[]; unread: number };

function countdown(target?: string) {
  if (!target) return { d: 0, h: 0, m: 0, s: 0, past: false };
  const t = new Date(target).getTime() - Date.now();
  if (t <= 0) return { d: 0, h: 0, m: 0, s: 0, past: true };
  const d = Math.floor(t / 86400000);
  const h = Math.floor((t % 86400000) / 3600000);
  const m = Math.floor((t % 3600000) / 60000);
  const s = Math.floor((t % 60000) / 1000);
  return { d, h, m, s, past: false };
}

const CATEGORIES = [
  { key: "venues", icon: "business-outline", labelKey: "cat_venues", target: "/vendors?category=venues" },
  { key: "villas", icon: "home-outline", labelKey: "cat_villas", target: "/vendors?category=villas" },
  { key: "hotels", icon: "bed-outline", labelKey: "cat_hotels", target: "/vendors?category=hotels" },
  { key: "halls", icon: "albums-outline", labelKey: "cat_halls", target: "/vendors?category=halls" },
  { key: "decorations", icon: "flower-outline", labelKey: "cat_decoration", target: "/vendors?category=decorations" },
  { key: "lights", icon: "bulb-outline", labelKey: "cat_lights", target: "/vendors?category=lights" },
  { key: "transportation", icon: "car-outline", labelKey: "cat_transport", target: "/vendors?category=transportation" },
  { key: "photography", icon: "camera-outline", labelKey: "cat_photo", target: "/vendors?category=photography" },
  { key: "catering", icon: "restaurant-outline", labelKey: "cat_catering", target: "/vendors?category=catering" },
  { key: "makeup", icon: "color-palette-outline", labelKey: "cat_makeup", target: "/vendors?category=makeup" },
  { key: "entertainment", icon: "musical-notes-outline", labelKey: "cat_entertainment", target: "/vendors?category=entertainment" },
  { key: "more", icon: "ellipsis-horizontal", labelKey: "cat_more", target: "/vendor-directory" },
] as const;

const TOOLS = [
  { key: "budget", icon: "wallet-outline", labelKey: "tool_budget", target: "/budget" },
  { key: "guests", icon: "people-outline", labelKey: "tool_guests", target: "/(tabs)/guests" },
  { key: "day_program", icon: "time-outline", labelKey: "upcoming_events", target: "/day-program" },
  { key: "venue", icon: "location-outline", labelKey: "tool_venue_finder", target: "/vendors?category=venues" },
  { key: "ideas", icon: "sparkles-outline", labelKey: "ideas", target: "/ideas" },
  { key: "saved", icon: "bookmark-outline", labelKey: "saved", target: "/saved" },
  { key: "checklist", icon: "checkbox-outline", labelKey: "tool_checklist", target: "/checklist" },
  { key: "notes", icon: "document-text-outline", labelKey: "tool_notes", target: "/notes" },
  { key: "messages", icon: "chatbubbles-outline", labelKey: "my_messages", target: "/messages" },
  { key: "templates", icon: "color-palette-outline", labelKey: "tool_templates", target: "/invitation-templates" },
  { key: "vendors", icon: "storefront-outline", labelKey: "tool_vendors", target: "/vendor-directory" },
] as const;

const SERVICES = [
  { key: "transport", icon: "car-outline", labelKey: "svc_transport", category: "transportation" },
  { key: "event_rental", icon: "cube-outline", labelKey: "svc_event_rental", category: "rentals" },
  { key: "decor", icon: "flower-outline", labelKey: "svc_decor", category: "decorations" },
  { key: "photo", icon: "camera-outline", labelKey: "svc_photo", category: "photography" },
  { key: "catering", icon: "restaurant-outline", labelKey: "svc_catering", category: "catering" },
  { key: "djs", icon: "musical-notes-outline", labelKey: "svc_entertainment", category: "entertainment" },
  { key: "beauty", icon: "color-palette-outline", labelKey: "svc_beauty", category: "makeup" },
  { key: "florist", icon: "leaf-outline", labelKey: "svc_florist", category: "flowers" },
  { key: "cake", icon: "ice-cream-outline", labelKey: "svc_cake", category: "cakes" },
  { key: "mc", icon: "megaphone-outline", labelKey: "svc_mc", category: "mc" },
] as const;

const TRANSPORT_ITEMS = [
  { key: "guest", icon: "people-outline", labelKey: "tl_guest", subKey: "tl_guest_sub", q: "shuttle taxi transport" },
  { key: "cars", icon: "car-sport-outline", labelKey: "tl_cars", subKey: "tl_cars_sub", q: "wedding car luxury" },
  { key: "limo", icon: "car-outline", labelKey: "tl_limo", subKey: "tl_limo_sub", q: "limousine luxury" },
  { key: "shuttle", icon: "bus-outline", labelKey: "tl_shuttle", subKey: "tl_shuttle_sub", q: "shuttle VIP guests" },
  { key: "valet", icon: "key-outline", labelKey: "tl_valet", subKey: "tl_valet_sub", q: "valet parking" },
  { key: "airport", icon: "airplane-outline", labelKey: "tl_airport", subKey: "tl_airport_sub", q: "airport transfer" },
  { key: "bridal", icon: "heart-outline", labelKey: "tl_bridal", subKey: "tl_bridal_sub", q: "bridal party transport" },
  { key: "decor_delivery", icon: "cube-outline", labelKey: "tl_decor_delivery", subKey: "tl_decor_delivery_sub", q: "decor delivery" },
  { key: "vendor", icon: "construct-outline", labelKey: "tl_vendor", subKey: "tl_vendor_sub", q: "logistics" },
] as const;

export default function Dashboard() {
  const { t, lang, setLang } = useLang();
  const { user } = useAuth();
  const router = useRouter();
  // Live screen width (updates on rotation / resize). Falls back to SCREEN_W.
  const { width: winW } = useWindowDimensions();
  const screenW = winW || SCREEN_W;

  const [data, setData] = useState<DashboardData | null>(null);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [hasProducts, setHasProducts] = useState(false);
  const [trends, setTrends] = useState<{ vendors: Vendor[]; ideas: any[] }>({ vendors: [], ideas: [] });
  const [unread, setUnread] = useState(0);
  const [busy, setBusy] = useState(true);
  const [refresh, setRefresh] = useState(false);
  const [, tick] = useState(0);
  const { isFav, toggle } = useFavorites("venue");

  // Home search — live-typed input with debounced results dropdown.
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Vendor[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const searchInputRef = useRef<TextInput>(null);

  // Admin-managed promo carousel + bottom promo banner.
  // Falls back to the bundled defaults if the admin hasn't configured any.
  type PromoBanner = {
    id: string; image_base64: string; title: string; subtitle: string;
    cta: string; target: string; tint: string; active: boolean;
  };
  const [customBanners, setCustomBanners] = useState<PromoBanner[]>([]);
  const [customBottomPromo, setCustomBottomPromo] = useState<{
    image_base64: string; title: string; subtitle: string; target: string;
  } | null>(null);
  useEffect(() => {
    apiFetch<{ items: any[] }>("/products?active=true")
      .then((r) => setHasProducts((r.items || []).length > 0))
      .catch(() => {});
    apiFetch<{ items: PromoBanner[] }>(`/settings/promo-banners?t=${Date.now()}`)
      .then((r) => setCustomBanners(r.items || []))
      .catch(() => {});
    apiFetch<{ image_base64: string; title: string; subtitle: string; target: string }>(
      `/settings/bottom-promo?t=${Date.now()}`,
    )
      .then((r) => {
        if (r.image_base64 || r.title) setCustomBottomPromo(r);
      })
      .catch(() => {});
  }, []);
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) {
      setSearchResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    const id = setTimeout(async () => {
      try {
        const r = await apiFetch<{ items: Vendor[] }>(
          `/vendors?q=${encodeURIComponent(q)}&per_page=6`,
        );
        setSearchResults((r.items || []).slice(0, 6));
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 260);
    return () => clearTimeout(id);
  }, [query]);
  const submitSearch = () => {
    const q = query.trim();
    Keyboard.dismiss();
    setSearchOpen(false);
    if (q) router.push({ pathname: "/vendors", params: { q } } as any);
    else router.push("/vendor-directory");
  };

  const load = useCallback(async () => {
    try {
      const [dash, vlist, inq, trnd, convUnread] = await Promise.all([
        apiFetch<DashboardData>("/dashboard").catch(() => null),
        apiFetch<{ items: Vendor[] }>("/vendors?category=venue").catch(() => ({ items: [] as Vendor[] })),
        apiFetch<InquiryList>("/my-inquiries").catch(() => ({ items: [], unread: 0 })),
        apiFetch<{ vendors: Vendor[]; ideas: any[] }>("/trends").catch(() => ({ vendors: [], ideas: [] })),
        apiFetch<{ unread: number }>("/conversations/unread").catch(() => ({ unread: 0 })),
      ]);
      if (dash) setData(dash);
      setVendors(vlist.items?.slice(0, 8) || []);
      setUnread((inq.unread || 0) + (convUnread.unread || 0));
      setTrends({ vendors: (trnd.vendors || []).slice(0, 8), ideas: (trnd.ideas || []).slice(0, 8) });
      refreshFavoriteIds();
    } finally {
      setBusy(false);
      setRefresh(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  useEffect(() => {
    const id = setInterval(() => tick((x) => x + 1), 1000);
    return () => clearInterval(id);
  }, []);

  // Auto-sliding promotional carousel
  const promoRef = useRef<FlatList<any>>(null);
  const promoIdxRef = useRef(0);
  const [promoIdx, setPromoIdx] = useState(0);
  useEffect(() => {
    const id = setInterval(() => {
      const total = customBanners.length > 0 ? customBanners.length : LUXE_PROMO_BANNERS.length;
      if (total < 2) return;
      const next = (promoIdxRef.current + 1) % total;
      promoIdxRef.current = next;
      setPromoIdx(next);
      try {
        promoRef.current?.scrollToIndex({ index: next, animated: true });
      } catch {}
    }, 4500);
    return () => clearInterval(id);
  }, [customBanners.length]);

  // Auto-sliding full-screen hero slideshow (top of page).
  // Photos are managed from the Super Admin panel; falls back to the
  // bundled defaults when the admin hasn't uploaded any.
  const heroRef = useRef<FlatList<any>>(null);
  const heroIdxRef = useRef(0);
  const [heroIdx, setHeroIdx] = useState(0);
  const [heroLoaded, setHeroLoaded] = useState<Record<number, boolean>>({});
  const [heroImages, setHeroImages] = useState<string[]>([]);
  const loadHeroImages = useCallback(() => {
    apiFetch<{ images: { id: string; image_base64: string }[] }>(
      `/settings/home-hero?t=${Date.now()}`,
    )
      .then((r) => {
        const imgs = (r.images || []).map((i) => i.image_base64);
        // Keep the previous array reference when nothing changed so the
        // slideshow effect below doesn't restart on every refetch.
        setHeroImages((prev) =>
          prev.length === imgs.length && prev.every((p, i) => p === imgs[i]) ? prev : imgs,
        );
      })
      .catch(() => {});
  }, []);
  useEffect(() => {
    loadHeroImages();
    // Re-fetch when the app returns to the foreground so freshly-uploaded
    // photos appear without a restart.
    const sub = AppState.addEventListener("change", (st) => {
      if (st === "active") loadHeroImages();
    });
    return () => sub.remove();
  }, [loadHeroImages]);
  const heroSlides = useMemo(
    () =>
      heroImages.length > 0
        ? heroImages.map((b) => ({ uri: `data:image/jpeg;base64,${b}` }))
        : HERO_SLIDESHOW_IMAGES,
    [heroImages],
  );
  useEffect(() => {
    if (!screenW) return;
    // Restart the slideshow whenever the image list changes.
    heroIdxRef.current = 0;
    setHeroIdx(0);
    setHeroLoaded({});
    try {
      heroRef.current?.scrollToOffset({ offset: 0, animated: false });
    } catch {}
    if (heroSlides.length < 2) return;
    const id = setInterval(() => {
      const next = (heroIdxRef.current + 1) % heroSlides.length;
      heroIdxRef.current = next;
      setHeroIdx(next);
      try {
        heroRef.current?.scrollToOffset({ offset: next * screenW, animated: true });
      } catch {}
    }, 4000);
    return () => clearInterval(id);
  }, [screenW, heroSlides]);

  const w = data?.wedding;
  // Recomputed on every render — the 1s `tick` interval keeps it live.
  const cd = countdown(w?.wedding_date);

  // Vendor accounts get their own dashboard
  if ((user?.active_mode ?? user?.role) === "vendor") {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top"]}>
        <VendorDashboardView />
      </SafeAreaView>
    );
  }

  if (busy && !data) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: luxe.bg }}>
        <ActivityIndicator color={luxe.rose} />
      </View>
    );
  }

  const upcomingTasks = data?.tasks?.upcoming || [];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: luxe.bg }} edges={["top"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: spacing.xxl }}
        refreshControl={
          <RefreshControl
            tintColor={luxe.rose}
            refreshing={refresh}
            onRefresh={() => {
              setRefresh(true);
              load();
            }}
          />
        }
      >
        {/* ─── HEADER ──────────────────────────────────────────────────── */}
        <View style={s.header}>
          <Image
            source={LOGO_LOCAL}
            style={s.logo}
            resizeMode="contain"
            testID="luxe-home-logo"
          />
          <View style={s.headerActions}>
            <HeaderIcon
              icon="search-outline"
              onPress={() => { searchInputRef.current?.focus(); }}
              testID="luxe-search-btn"
            />
            <HeaderIcon
              icon="notifications-outline"
              onPress={() => router.push("/bookings")}
              badge={unread}
              testID="luxe-bell-btn"
            />
            <HeaderIcon
              icon="person-outline"
              onPress={() => router.push("/profile")}
              avatar={user?.picture}
              testID="luxe-profile-btn"
            />
            <Pressable
              onPress={() => setLang(lang === "fr" ? "en" : "fr")}
              style={s.langPill}
              testID="luxe-lang-pill"
            >
              <Text style={s.langPillTxt}>{lang === "fr" ? "Français" : "English"}</Text>
              <Ionicons name="chevron-down" size={12} color={luxe.rose} />
            </Pressable>
          </View>
        </View>

        {/* ─── HOME SEARCH BAR (real typing input + live results) ──────── */}
        <View style={s.searchWrap}>
          <View style={s.searchInputRow}>
            <Ionicons name="search" size={18} color={luxe.rose} />
            <TextInput
              ref={searchInputRef}
              style={s.searchInput}
              placeholder={lang === "fr" ? "Rechercher prestataire, lieu, service…" : "Search vendor, venue, service…"}
              placeholderTextColor={luxe.textMuted}
              value={query}
              onChangeText={(v) => { setQuery(v); setSearchOpen(true); }}
              onFocus={() => setSearchOpen(true)}
              onSubmitEditing={submitSearch}
              returnKeyType="search"
              autoCorrect={false}
              autoCapitalize="none"
              testID="home-search-input"
            />
            {query.length > 0 ? (
              <Pressable onPress={() => { setQuery(""); setSearchResults([]); }} testID="home-search-clear">
                <Ionicons name="close-circle" size={18} color={luxe.textMuted} />
              </Pressable>
            ) : null}
            <Pressable onPress={submitSearch} style={s.searchGoBtn} testID="home-search-submit">
              <Ionicons name="arrow-forward" size={16} color="#fff" />
            </Pressable>
          </View>

          {searchOpen && query.trim().length >= 2 && (
            <View style={s.searchDropdown}>
              {searching && searchResults.length === 0 ? (
                <View style={{ paddingVertical: 14, alignItems: "center" }}>
                  <ActivityIndicator color={luxe.rose} size="small" />
                </View>
              ) : searchResults.length === 0 ? (
                <Text style={s.searchEmpty}>
                  {lang === "fr" ? "Aucun résultat. Appuyez sur → pour voir tous les résultats." : "No results. Press → to view all."}
                </Text>
              ) : (
                <>
                  {searchResults.map((v) => (
                    <Pressable
                      key={v.vendor_id}
                      style={s.searchRow}
                      onPress={() => {
                        Keyboard.dismiss();
                        setSearchOpen(false);
                        router.push(`/vendor/${v.vendor_id}`);
                      }}
                      testID={`home-search-row-${v.vendor_id}`}
                    >
                      {v.logo || v.cover ? (
                        <Image source={{ uri: (v.logo || v.cover) as string }} style={s.searchThumb} />
                      ) : (
                        <View style={[s.searchThumb, { backgroundColor: luxe.blushWash, alignItems: "center", justifyContent: "center" }]}>
                          <Ionicons name="storefront-outline" size={16} color={luxe.rose} />
                        </View>
                      )}
                      <View style={{ flex: 1 }}>
                        <Text style={s.searchName} numberOfLines={1}>{v.name}</Text>
                        <Text style={s.searchCat} numberOfLines={1}>{v.category || (v as any).location || ""}</Text>
                      </View>
                      <Ionicons name="chevron-forward" size={16} color={luxe.textMuted} />
                    </Pressable>
                  ))}
                  <Pressable style={s.searchAllBtn} onPress={submitSearch} testID="home-search-all">
                    <Text style={s.searchAllTxt}>
                      {lang === "fr" ? "Voir tous les résultats" : "See all results"}
                    </Text>
                    <Ionicons name="arrow-forward" size={14} color={luxe.rose} />
                  </Pressable>
                </>
              )}
            </View>
          )}
        </View>

        {/* ─── HERO BANNER SLIDESHOW (full-screen, auto-rotating) ────────── */}
        <View style={[s.heroSlideshowWrap, { width: screenW }]}>
          <FlatList
            ref={heroRef}
            data={heroSlides}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            snapToInterval={screenW}
            snapToAlignment="start"
            decelerationRate="fast"
            bounces={false}
            keyExtractor={(_, i) => `hero-${i}`}
            getItemLayout={(_, index) => ({
              length: screenW,
              offset: screenW * index,
              index,
            })}
            initialNumToRender={3}
            maxToRenderPerBatch={3}
            windowSize={3}
            removeClippedSubviews={false}
            onMomentumScrollEnd={(e) => {
              const idx = Math.round(e.nativeEvent.contentOffset.x / screenW);
              heroIdxRef.current = idx;
              setHeroIdx(idx);
            }}
            renderItem={({ item, index }) => (
              <View style={[s.heroSlide, { width: screenW }]}>
                {!heroLoaded[index] && (
                  <View style={[StyleSheet.absoluteFillObject, s.heroPlaceholder]}>
                    <ActivityIndicator color={luxe.rose} />
                  </View>
                )}
                <Image
                  source={item}
                  style={StyleSheet.absoluteFillObject}
                  resizeMode="cover"
                  onLoad={() => setHeroLoaded((m) => ({ ...m, [index]: true }))}
                />
                {/* Dark gradient on the left for text contrast */}
                <LinearGradient
                  colors={["rgba(0,0,0,0.55)", "rgba(0,0,0,0.25)", "rgba(0,0,0,0)"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[StyleSheet.absoluteFillObject, { width: "75%" }]}
                  pointerEvents="none"
                />
                {/* Slogan top-left */}
                <View style={s.heroSlogan} pointerEvents="none">
                  <Text style={s.heroSloganTitle}>{t("hero_slogan_title")}</Text>
                  <Text style={s.heroSloganSub} numberOfLines={5}>{t("hero_slogan_sub")}</Text>
                </View>
              </View>
            )}
          />
          {/* slideshow dots */}
          <View style={s.heroDots} pointerEvents="none">
            {heroSlides.map((_, i) => (
              <View key={i} style={[s.heroDot, heroIdx === i && s.heroDotActive]} />
            ))}
          </View>
        </View>

        {/* ─── CATEGORIES ──────────────────────────────────────────────── */}
        <SectionHeader title={t("luxe_categories")} onSeeAll={() => router.push("/vendor-directory")} t={t} />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.catRow}
        >
          {CATEGORIES.map((c) => (
            <Pressable
              key={c.key}
              style={s.catItem}
              onPress={() => router.push(c.target as any)}
              testID={`luxe-cat-${c.key}`}
            >
              <View style={s.catCircle}>
                <Ionicons name={c.icon as any} size={26} color={luxe.rose} />
              </View>
              <Text style={s.catLabel}>{t(c.labelKey as any)}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* ─── FEATURED CORE SERVICES (Marketplace + Car Rental) ───────── */}
        <SectionHeader
          title={lang === "fr" ? "Services principaux" : "Main Services"}
          onSeeAll={() => router.push("/vendor-directory")}
          t={t}
        />
        <View style={s.featSection}>
          <Pressable
            onPress={() => router.push(hasProducts ? "/marketplace" : "/vendor-directory")}
            style={s.featCard}
            testID="featured-marketplace"
          >
            <Image source={{ uri: "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=900&q=70" }} style={s.featImg} />
            <LinearGradient
              colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.6)"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 0, y: 1 }}
              style={StyleSheet.absoluteFillObject}
            />
            <View style={s.featBadge}><Text style={s.featBadgeTxt}>{lang === "fr" ? "POPULAIRE" : "POPULAR"}</Text></View>
            <View style={s.featBottom}>
              <View style={s.featIcon}><Ionicons name="bag-handle" size={20} color="#fff" /></View>
              <Text style={s.featTitle}>{t("tool_marketplace")}</Text>
              <Text style={s.featSub}>{lang === "fr" ? "Décor · gâteaux · bijoux · cadeaux" : "Decor · cakes · jewelry · gifts"}</Text>
              <View style={s.featCta}>
                <Text style={s.featCtaTxt}>{lang === "fr" ? "Découvrir" : "Browse"}</Text>
                <Ionicons name="arrow-forward" size={14} color="#fff" />
              </View>
            </View>
          </Pressable>

          <Pressable
            onPress={() => router.push("/vendors?category=transportation" as any)}
            style={s.featCard}
            testID="featured-car-rental"
          >
            <Image source={{ uri: "https://images.unsplash.com/photo-1563720223185-11003d516935?w=900&q=70" }} style={s.featImg} />
            <LinearGradient
              colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.65)"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 0, y: 1 }}
              style={StyleSheet.absoluteFillObject}
            />
            <View style={[s.featBadge, { backgroundColor: "#A347B5" }]}><Text style={s.featBadgeTxt}>{lang === "fr" ? "NOUVEAU" : "NEW"}</Text></View>
            <View style={s.featBottom}>
              <View style={[s.featIcon, { backgroundColor: "rgba(255,255,255,0.25)" }]}><Ionicons name="car-sport" size={20} color="#fff" /></View>
              <Text style={s.featTitle}>{t("tool_car_rental")}</Text>
              <Text style={s.featSub}>{lang === "fr" ? "Limousines · vintage · vans VIP" : "Limos · vintage · VIP vans"}</Text>
              <View style={s.featCta}>
                <Text style={s.featCtaTxt}>{lang === "fr" ? "Voir les agences" : "See agencies"}</Text>
                <Ionicons name="arrow-forward" size={14} color="#fff" />
              </View>
            </View>
          </Pressable>
        </View>

        {/* ─── PLANNING TOOLS ──────────────────────────────────────────── */}
        <SectionHeader title={t("planning_tools")} t={t} />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.toolsRow}
        >
          {TOOLS.map((tool) => (
            <Pressable
              key={tool.key}
              style={s.toolCard}
              onPress={() => router.push(tool.target as any)}
              testID={`luxe-tool-${tool.key}`}
            >
              <View style={s.toolIconWrap}>
                <Ionicons name={tool.icon as any} size={24} color={luxe.rose} />
                {tool.key === "messages" && unread > 0 ? (
                  <View style={s.toolBadge}>
                    <Text style={s.toolBadgeTxt}>{unread > 9 ? "9+" : unread}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={s.toolLabel} numberOfLines={2}>{t(tool.labelKey as any)}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* ─── FEATURED VENUES ─────────────────────────────────────────── */}
        <SectionHeader
          title={t("featured_venues")}
          onSeeAll={() => router.push("/vendors?category=venues" as any)}
          t={t}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.venuesRow}
        >
          {[...vendors, ...fallbackVenues()].slice(0, 8).map((v, idx) => (
            <Pressable
              key={v.vendor_id || `fb-${idx}`}
              style={s.venueCard}
              onPress={() => v.vendor_id && router.push(`/vendor/${v.vendor_id}`)}
              testID={`luxe-venue-${idx}`}
            >
              <View style={s.venueImgWrap}>
                <Image
                  source={{ uri: v.cover || LUXE_VENUE_THUMBS[idx % LUXE_VENUE_THUMBS.length] }}
                  style={s.venueImg}
                />
                {v.rating ? (
                  <View style={s.venueRating}>
                    <Ionicons name="star" size={11} color={luxe.goldSoft} />
                    <Text style={s.venueRatingTxt}>{v.rating.toFixed(1)}</Text>
                  </View>
                ) : null}
                {/* Logo overlap */}
                <View style={s.venueLogo}>
                  {(v as any).logo ? (
                    <Image source={{ uri: (v as any).logo }} style={s.venueLogoImg} />
                  ) : (
                    <Text style={s.venueLogoTxt}>{(v.name || "?").charAt(0).toUpperCase()}</Text>
                  )}
                </View>
              </View>
              <View style={{ padding: 12, paddingTop: 26 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <Text style={s.venueName} numberOfLines={1}>{v.name}</Text>
                  <Ionicons name="checkmark-circle" size={14} color="#1DA1F2" />
                </View>
                <View style={s.venueLoc}>
                  <Ionicons name="location" size={11} color={luxe.textMuted} />
                  <Text style={s.venueLocTxt} numberOfLines={1}>{v.location || "Abidjan"}</Text>
                </View>
                <View style={s.venueFooterRow}>
                  <View style={s.venueCatPill}>
                    <Ionicons name="bookmark" size={9} color="#fff" />
                  </View>
                  <Text style={s.venueCatLabel} numberOfLines={1}>{(v as any).category || "Venue"}</Text>
                  <Pressable
                    style={s.venueHeart}
                    onPress={(e) => {
                      e.stopPropagation?.();
                      if (v.vendor_id) toggle(v.vendor_id, "venue");
                    }}
                    hitSlop={6}
                    testID={`luxe-venue-fav-${idx}`}
                  >
                    <Ionicons
                      name={v.vendor_id && isFav(v.vendor_id, "venue") ? "heart" : "heart-outline"}
                      size={14}
                      color={luxe.rose}
                    />
                  </Pressable>
                </View>
                <Text style={s.venuePrice} numberOfLines={1}>
                  {v.price_label || `${(v.starting_price || 800000).toLocaleString()} FCFA`}
                </Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>

        {/* ─── WEDDING SERVICES ────────────────────────────────────────── */}
        <SectionHeader title={t("wedding_services")} onSeeAll={() => router.push("/vendor-directory")} t={t} />
        <View style={s.svcGrid}>
          {SERVICES.map((sv) => (
            <Pressable
              key={sv.key}
              style={s.svcCard}
              onPress={() => router.push(`/vendors?category=${sv.category}` as any)}
              testID={`luxe-svc-${sv.key}`}
            >
              <View style={s.svcIconWrap}>
                <Ionicons name={sv.icon as any} size={20} color={luxe.rose} />
              </View>
              <Text
                style={s.svcLabel}
                numberOfLines={2}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                allowFontScaling={false}
              >
                {t(sv.labelKey as any)}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* ─── PROMOTIONAL CAROUSEL (auto-sliding) ─────────────────────── */}
        <SectionHeader title={t("promo_title")} onSeeAll={() => router.push("/offers" as any)} t={t} />
        {(() => {
          // Merge admin banners (if any) with hardcoded defaults as fallback.
          const banners = customBanners.length > 0
            ? customBanners.map((b) => ({
                _custom: true as const,
                id: b.id,
                image: b.image_base64,
                title: b.title,
                subtitle: b.subtitle,
                cta: b.cta || "Découvrir",
                target: b.target || "/offers",
                tint: b.tint || "rgba(248,215,218,0.55)",
              }))
            : LUXE_PROMO_BANNERS.map((b, i) => ({
                _custom: false as const,
                id: `default-${i}`,
                image: b.image,
                title: t(b.titleKey as any),
                subtitle: t(b.subKey as any),
                cta: t(b.ctaKey as any),
                target: b.target,
                tint: b.tint,
              }));
          return (
            <>
              <FlatList
                ref={promoRef}
                data={banners}
                horizontal
                pagingEnabled
                showsHorizontalScrollIndicator={false}
                snapToInterval={SCREEN_W - CARD_PAD * 2 + 12}
                decelerationRate="fast"
                contentContainerStyle={{ paddingHorizontal: CARD_PAD, gap: 12 }}
                keyExtractor={(item) => `promo-${item.id}`}
                onScrollToIndexFailed={() => {}}
                onMomentumScrollEnd={(e) => {
                  const w = SCREEN_W - CARD_PAD * 2 + 12;
                  const idx = Math.round(e.nativeEvent.contentOffset.x / w);
                  promoIdxRef.current = idx;
                  setPromoIdx(idx);
                }}
                renderItem={({ item }) => (
                  <Pressable
                    style={s.carouselSlide}
                    onPress={() => router.push((item.target || "/offers") as any)}
                    testID="luxe-promo-slide"
                  >
                    {item.image ? (
                      <Image source={{ uri: item.image }} style={StyleSheet.absoluteFillObject} />
                    ) : null}
                    <LinearGradient
                      colors={[`rgba(255,250,249,0.85)`, item.tint] as any}
                      style={StyleSheet.absoluteFillObject}
                    />
                    <View style={s.promoInner}>
                      <View style={s.adsPill}>
                        <Text style={s.adsPillTxt}>ADS</Text>
                      </View>
                      <Text style={s.promoTitle} numberOfLines={2}>{item.title}</Text>
                      <Text style={s.promoSub} numberOfLines={2}>{item.subtitle}</Text>
                      <View style={s.promoCta}>
                        <Text style={s.promoCtaTxt}>{item.cta}</Text>
                        <Ionicons name="arrow-forward" size={14} color="#fff" />
                      </View>
                    </View>
                  </Pressable>
                )}
              />
              {/* dots */}
              <View style={s.dotsRow}>
                {banners.map((_, i) => (
                  <View key={i} style={[s.dot, promoIdx === i && s.dotActive]} />
                ))}
              </View>
            </>
          );
        })()}

        {/* ─── TRENDS TODAY ────────────────────────────────────────────── */}
        <SectionHeader title={t("trends_today")} onSeeAll={() => router.push("/ideas")} t={t} />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.trendsRow}
        >
          {/* Wedding ideas anchor tile — always visible entry point */}
          <Pressable
            style={s.trendCard}
            onPress={() => router.push("/ideas")}
            testID="luxe-trend-ideas-anchor"
          >
            <Image
              source={{ uri: LUXE_VENUE_THUMBS[0] || "https://images.unsplash.com/photo-1519741497674-611481863552?w=900&q=70" }}
              style={StyleSheet.absoluteFillObject}
            />
            <LinearGradient
              colors={["transparent", "rgba(31,26,27,0.85)"]}
              style={StyleSheet.absoluteFillObject}
            />
            <View style={[s.trendBadge, { backgroundColor: luxe.rose }]}>
              <Ionicons name="sparkles" size={11} color="#fff" />
              <Text style={s.trendBadgeTxt}>{lang === "fr" ? "INSPIRATION" : "INSPIRATION"}</Text>
            </View>
            <Text style={s.trendTitle} numberOfLines={2}>{t("ideas")}</Text>
          </Pressable>

          {/* Idea tiles */}
          {trends.ideas.slice(0, 6).map((idea, idx) => (
            <Pressable
              key={idea.idea_id || `tidea-${idx}`}
              style={s.trendCard}
              onPress={() => router.push("/ideas")}
              testID={`luxe-trend-idea-${idx}`}
            >
              <Image
                source={{ uri: idea.image || LUXE_VENUE_THUMBS[idx % LUXE_VENUE_THUMBS.length] }}
                style={StyleSheet.absoluteFillObject}
              />
              <LinearGradient
                colors={["transparent", "rgba(31,26,27,0.75)"]}
                style={StyleSheet.absoluteFillObject}
              />
              <View style={s.trendBadge}>
                <Ionicons name="trending-up" size={11} color="#fff" />
                <Text style={s.trendBadgeTxt}>{t("trends_today").toUpperCase()}</Text>
              </View>
              <Text style={s.trendTitle} numberOfLines={2}>{idea.title}</Text>
            </Pressable>
          ))}
          {/* Top vendors */}
          {trends.vendors.slice(0, 4).map((tv, idx) => (
            <Pressable
              key={tv.vendor_id || `tv-${idx}`}
              style={s.trendCard}
              onPress={() => tv.vendor_id && router.push(`/vendor/${tv.vendor_id}`)}
              testID={`luxe-trend-vendor-${idx}`}
            >
              <Image
                source={{ uri: tv.cover || LUXE_VENUE_THUMBS[idx % LUXE_VENUE_THUMBS.length] }}
                style={StyleSheet.absoluteFillObject}
              />
              <LinearGradient
                colors={["transparent", "rgba(31,26,27,0.75)"]}
                style={StyleSheet.absoluteFillObject}
              />
              <View style={[s.trendBadge, { backgroundColor: luxe.rose }]}>
                <Ionicons name="star" size={11} color="#fff" />
                <Text style={s.trendBadgeTxt}>TOP</Text>
              </View>
              <Text style={s.trendTitle} numberOfLines={2}>{tv.name}</Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* ─── BOTTOM PROMOTIONAL IMAGE BANNER ─────────────────────────── */}
        <Pressable
          style={s.bottomPromo}
          onPress={() => router.push((customBottomPromo?.target || "/offers") as any)}
          testID="luxe-bottom-promo"
        >
          <Image
            source={{ uri: customBottomPromo?.image_base64 || BOTTOM_PROMO_IMAGE }}
            style={StyleSheet.absoluteFillObject}
            resizeMode="cover"
          />
          <LinearGradient
            colors={["rgba(31,26,27,0.1)", "rgba(214,87,122,0.65)"]}
            style={StyleSheet.absoluteFillObject}
          />
          <View style={s.bottomPromoInner}>
            <View style={s.bottomPromoBadge}>
              <Ionicons name="gift" size={11} color={luxe.rose} />
              <Text style={s.bottomPromoBadgeTxt}>DakEvents</Text>
            </View>
            <View style={[s.adsPill, { position: "absolute", top: 12, right: 12 }]}>
              <Text style={s.adsPillTxt}>ADS</Text>
            </View>
            <Text style={s.bottomPromoTitle} numberOfLines={2}>
              {customBottomPromo?.title || t("promo_title")}
            </Text>
            <Text style={s.bottomPromoSub} numberOfLines={2}>{customBottomPromo?.subtitle || t("promo_sub")}</Text>
            <View style={s.bottomPromoCta}>
              <Text style={s.bottomPromoCtaTxt}>{t("promo_cta")}</Text>
              <Ionicons name="arrow-forward" size={14} color={luxe.rose} />
            </View>
          </View>
        </Pressable>

        {/* ─── UPCOMING EVENTS / COUNTDOWN ─────────────────────────────── */}
        <SectionHeader title={t("upcoming_events")} onSeeAll={() => router.push("/timeline")} t={t} />
        <Pressable
          style={s.countdownCard}
          onPress={() => router.push("/wedding-setup")}
          testID="luxe-countdown"
        >
          <LinearGradient
            colors={["#FFFFFF", luxe.blushWash]}
            style={StyleSheet.absoluteFillObject}
          />
          {w ? (
            <>
              <Text style={s.cdLabel}>{t("countdown")}</Text>
              <Text style={s.cdNames} numberOfLines={1}>
                {w.bride_name} <Text style={{ color: luxe.rose }}>♥</Text> {w.groom_name}
              </Text>
              <View style={s.cdRow}>
                {[
                  { v: cd.d, l: t("days") },
                  { v: cd.h, l: t("hours") },
                  { v: cd.m, l: t("minutes") },
                  { v: cd.s, l: t("seconds") },
                ].map((b) => (
                  <View key={b.l} style={s.cdBox}>
                    <Text style={s.cdNum}>{String(b.v).padStart(2, "0")}</Text>
                    <Text style={s.cdUnit}>{b.l}</Text>
                  </View>
                ))}
              </View>
              {w.venue ? (
                <View style={s.cdVenueRow}>
                  <Ionicons name="location" size={13} color={luxe.rose} />
                  <Text style={s.cdVenue} numberOfLines={1}>{w.venue}</Text>
                </View>
              ) : null}
            </>
          ) : (
            <View style={{ alignItems: "center", paddingVertical: spacing.md }}>
              <Ionicons name="calendar" size={28} color={luxe.rose} />
              <Text style={[s.cdNames, { textAlign: "center", marginTop: 6 }]}>{t("setup_wedding")}</Text>
              <Text style={s.cdHint}>👆</Text>
            </View>
          )}
        </Pressable>

        {/* upcoming tasks teaser */}
        {upcomingTasks.length > 0 && (
          <View style={{ paddingHorizontal: CARD_PAD, marginTop: spacing.md, gap: 10 }}>
            {upcomingTasks.slice(0, 3).map((task: any) => (
              <View key={task.task_id} style={s.taskRow}>
                <View style={s.taskDot} />
                <View style={{ flex: 1 }}>
                  <Text style={s.taskTitle} numberOfLines={1}>{task.title}</Text>
                  {task.due_date ? (
                    <Text style={s.taskDate}>{new Date(task.due_date).toLocaleDateString()}</Text>
                  ) : null}
                </View>
                <Ionicons name="chevron-forward" size={16} color={luxe.textMuted} />
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Sub-components ─────────────────────────────────────────────────────
function HeaderIcon({
  icon,
  onPress,
  badge,
  avatar,
  testID,
}: {
  icon: any;
  onPress: () => void;
  badge?: number;
  avatar?: string | null;
  testID?: string;
}) {
  return (
    <Pressable style={s.hIconWrap} onPress={onPress} testID={testID}>
      {avatar ? (
        <Image source={{ uri: avatar }} style={s.hAvatar} />
      ) : (
        <Ionicons name={icon} size={20} color={luxe.textHeading} />
      )}
      {badge && badge > 0 ? (
        <View style={s.hBadge}>
          <Text style={s.hBadgeTxt}>{badge > 9 ? "9+" : badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

function SectionHeader({
  title,
  onSeeAll,
  t,
}: {
  title: string;
  onSeeAll?: () => void;
  t: (k: any) => string;
}) {
  return (
    <View style={s.sectionHeader}>
      <Text style={s.sectionTitle}>{title}</Text>
      {onSeeAll ? (
        <Pressable onPress={onSeeAll} hitSlop={8}>
          <Text style={s.sectionSeeAll}>{t("luxe_see_all")}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function fallbackVenues(): Vendor[] {
  return [
    { vendor_id: "", name: "Villa Élégance", category: "venue", location: "Abidjan, Cocody", starting_price: 1200000 },
    { vendor_id: "", name: "Villa Prestige", category: "venue", location: "Abidjan, Riviera", starting_price: 1500000 },
    { vendor_id: "", name: "Villa Majesté", category: "venue", location: "Abidjan, Bingerville", starting_price: 1000000 },
    { vendor_id: "", name: "Villa Douceur", category: "venue", location: "Abidjan, Grand-Bassam", starting_price: 900000 },
    { vendor_id: "", name: "Resort Paradis", category: "venue", location: "Assinie", starting_price: 1800000 },
    { vendor_id: "", name: "Jardins Royaux", category: "venue", location: "Abidjan, Marcory", starting_price: 750000 },
    { vendor_id: "", name: "Salle Diamant", category: "venue", location: "Abidjan, Plateau", starting_price: 650000 },
    { vendor_id: "", name: "Palais Cristal", category: "venue", location: "Abidjan, Yopougon", starting_price: 1100000 },
  ];
}

// ─── Styles ─────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  // header
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingLeft: spacing.sm,
    paddingRight: spacing.sm,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  logo: { width: 130, height: 38, marginLeft: -4 },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 6 },
  hIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: luxe.borderSoft,
  },
  hAvatar: { width: 34, height: 34, borderRadius: 17 },
  hBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: luxe.rose,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },
  hBadgeTxt: { color: "#fff", fontSize: 10, fontWeight: "700" },
  langPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: luxe.blushWash,
    borderRadius: 999,
    marginLeft: 4,
  },
  langPillTxt: { color: luxe.rose, fontSize: 12, fontWeight: "700" },

  // Home search bar
  searchWrap: {
    paddingHorizontal: CARD_PAD,
    marginTop: 6,
    marginBottom: 10,
    zIndex: 20,
  },
  searchInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 46,
    borderRadius: 999,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: luxe.borderSoft,
    paddingLeft: 14,
    paddingRight: 6,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: luxe.textHeading,
    paddingVertical: 0,
  },
  searchGoBtn: {
    width: 34, height: 34, borderRadius: 17,
    backgroundColor: luxe.rose,
    alignItems: "center", justifyContent: "center",
  },
  searchDropdown: {
    marginTop: 8,
    backgroundColor: "#fff",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: luxe.borderSoft,
    overflow: "hidden",
    shadowColor: "#000",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: luxe.borderSoft,
  },
  searchThumb: { width: 36, height: 36, borderRadius: 8, backgroundColor: luxe.blushWash },
  searchName: { fontSize: 13, fontWeight: "700", color: luxe.textHeading },
  searchCat: { fontSize: 11, color: luxe.textMuted, marginTop: 2, textTransform: "capitalize" },
  searchAllBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
    paddingVertical: 12,
    backgroundColor: luxe.blushWash,
  },
  searchAllTxt: { color: luxe.rose, fontSize: 12.5, fontWeight: "800" },
  searchEmpty: { padding: 14, fontSize: 12, color: luxe.textMuted, textAlign: "center" },

  // ADS label — small pill placed on sponsored banners
  adsPill: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    backgroundColor: "rgba(31,26,27,0.75)",
    marginBottom: 6,
  },
  adsPillTxt: {
    color: "#fff",
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 1,
  },

  // hero slideshow (full-width, edge-to-edge auto-rotating)
  heroSlideshowWrap: {
    marginTop: 0,
    marginHorizontal: 0,
    backgroundColor: luxe.blushSoft,
  },
  heroSlide: {
    width: SCREEN_W,
    height: 300,
    backgroundColor: luxe.blushSoft,
  },
  heroPlaceholder: {
    backgroundColor: luxe.blushSoft,
    alignItems: "center",
    justifyContent: "center",
  },
  heroOverlay: { ...StyleSheet.absoluteFillObject, padding: 16, justifyContent: "flex-end" },
  heroDots: {
    position: "absolute",
    bottom: 8,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },
  heroDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.6)",
  },
  heroDotActive: { width: 20, backgroundColor: "#fff" },

  // hero (legacy single banner — kept for fallback only)
  heroWrap: {
    height: 220,
    marginHorizontal: CARD_PAD,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: luxe.blushSoft,
  },
  heroImg: { ...StyleSheet.absoluteFillObject, width: undefined, height: undefined },
  heroBlurWrap: { ...StyleSheet.absoluteFillObject, padding: 16, justifyContent: "flex-end" },
  heroBlur: {
    padding: 16,
    borderRadius: 18,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.35)",
    backgroundColor: "rgba(255,255,255,0.18)",
  },
  heroTitle: { color: "#fff", fontSize: 20, fontWeight: "700", letterSpacing: -0.3, lineHeight: 26 },
  heroSub: { color: "rgba(255,255,255,0.85)", fontSize: 12, marginTop: 4 },
  // Hero slogan (top-left text overlay)
  heroSlogan: {
    position: "absolute",
    top: 24,
    left: 20,
    right: 20,
    maxWidth: "70%",
  },
  heroSloganTitle: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.5,
    lineHeight: 28,
    textShadowColor: "rgba(0,0,0,0.6)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 8,
    fontFamily: "serif" as any,
  },
  heroSloganSub: {
    color: "rgba(255,255,255,0.95)",
    fontSize: 12,
    lineHeight: 17,
    marginTop: 10,
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  heroCta: {
    alignSelf: "flex-start",
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: luxe.rose,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  heroCtaTxt: { color: "#fff", fontSize: 13, fontWeight: "700" },

  // section header
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: CARD_PAD,
    marginTop: spacing.lg,
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 18, fontWeight: "700", color: luxe.textHeading, letterSpacing: -0.3 },
  sectionSeeAll: { color: luxe.rose, fontSize: 13, fontWeight: "600" },

  // categories
  catRow: { paddingHorizontal: CARD_PAD, gap: 18, paddingBottom: spacing.lg },
  catItem: { alignItems: "center", width: 68 },
  catCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: luxe.blushWash,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: luxe.borderSoft,
  },
  catLabel: { marginTop: 8, fontSize: 11, color: luxe.textBody, fontWeight: "600", textAlign: "center" },

  // tools
  toolsRow: { paddingHorizontal: CARD_PAD, gap: 12 },
  toolCard: {
    width: 110,
    height: 110,
    backgroundColor: "#fff",
    borderRadius: 20,
    padding: 12,
    borderWidth: 1,
    borderColor: luxe.borderSoft,
    justifyContent: "space-between",
  },
  toolIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: luxe.blushWash,
    alignItems: "center",
    justifyContent: "center",
  },
  toolLabel: { fontSize: 12, fontWeight: "600", color: luxe.textHeading, lineHeight: 16 },
  toolBadge: {
    position: "absolute",
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    paddingHorizontal: 4,
    borderRadius: 9,
    backgroundColor: "#E63946",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#fff",
  },
  toolBadgeTxt: { color: "#fff", fontSize: 10, fontWeight: "800" },
  // Featured core services (big hero cards for Marketplace + Car Rental)
  featSection: {
    paddingHorizontal: spacing.lg,
    flexDirection: "row",
    gap: 10,
    marginBottom: spacing.lg,
  },
  featCard: {
    flex: 1,
    height: 200,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: luxe.blushWash,
    position: "relative",
  },
  featImg: { width: "100%", height: "100%", position: "absolute" },
  featBadge: {
    position: "absolute",
    top: 12,
    left: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "#D6577A",
  },
  featBadgeTxt: { color: "#fff", fontSize: 9, fontWeight: "800", letterSpacing: 0.8 },
  featBottom: {
    position: "absolute",
    left: 14,
    right: 14,
    bottom: 14,
    gap: 4,
  },
  featIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.25)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 6,
  },
  featTitle: { color: "#fff", fontSize: 16, fontWeight: "800", letterSpacing: -0.3 },
  featSub: { color: "rgba(255,255,255,0.9)", fontSize: 11 },
  featCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.22)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    marginTop: 6,
  },
  featCtaTxt: { color: "#fff", fontSize: 11, fontWeight: "700" },

  // venues
  venuesRow: { paddingHorizontal: CARD_PAD, gap: 14 },
  venueCard: {
    width: VENUE_CARD_W,
    backgroundColor: "#fff",
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: luxe.borderSoft,
  },
  venueImgWrap: { width: "100%", height: 100, backgroundColor: luxe.blushSoft },
  venueImg: { width: "100%", height: "100%" },
  venueHeart: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#F4EAE7",
    alignItems: "center",
    justifyContent: "center",
  },
  venueLogo: {
    position: "absolute",
    left: 10,
    bottom: -20,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#fff",
    borderWidth: 2,
    borderColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  venueLogoImg: { width: "100%", height: "100%", borderRadius: 22 },
  venueLogoTxt: { fontSize: 18, fontWeight: "800", color: luxe.rose, fontFamily: "serif" as any },
  venueFooterRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
  },
  venueCatPill: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: luxe.rose,
    alignItems: "center",
    justifyContent: "center",
  },
  venueCatLabel: { flex: 1, fontSize: 10, fontWeight: "600", color: luxe.textBody, textTransform: "capitalize" },
  venueRating: {
    position: "absolute",
    left: 10,
    bottom: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: "rgba(255,255,255,0.92)",
    borderRadius: 999,
  },
  venueRatingTxt: { fontSize: 11, fontWeight: "700", color: luxe.textHeading },
  venueName: { fontSize: 14, fontWeight: "700", color: luxe.textHeading },
  venueLoc: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 },
  venueLocTxt: { fontSize: 11, color: luxe.textMuted },
  venuePriceLabel: { fontSize: 10, color: luxe.textMuted, marginTop: 8 },
  venuePrice: { fontSize: 13, fontWeight: "700", color: luxe.rose, marginTop: 2 },

  // trends today
  trendsRow: { paddingHorizontal: CARD_PAD, gap: 12 },
  trendCard: {
    width: 160,
    height: 200,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: luxe.blushSoft,
    justifyContent: "flex-end",
    padding: 12,
  },
  trendBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: luxe.goldSoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 999,
  },
  trendBadgeTxt: { color: "#fff", fontSize: 9, fontWeight: "800", letterSpacing: 0.5 },
  trendTitle: { color: "#fff", fontSize: 13, fontWeight: "700", lineHeight: 17 },

  // services grid (3 columns — robust % widths)
  svcGrid: {
    paddingHorizontal: CARD_PAD,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 8,
  },
  svcCard: {
    width: "31.5%",
    minHeight: 110,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: "#fff",
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: luxe.borderSoft,
  },
  svcIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: luxe.blushWash,
    alignItems: "center",
    justifyContent: "center",
  },
  svcLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: luxe.textHeading,
    lineHeight: 14,
    textAlign: "center",
    paddingHorizontal: 2,
  },

  // bottom promotional image banner
  bottomPromo: {
    marginHorizontal: CARD_PAD,
    marginTop: spacing.lg,
    height: 200,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: luxe.blushSoft,
  },
  bottomPromoInner: { flex: 1, padding: 18, justifyContent: "flex-end" },
  bottomPromoBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(255,255,255,0.95)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 10,
  },
  bottomPromoBadgeTxt: { color: luxe.rose, fontSize: 10, fontWeight: "800", letterSpacing: 0.4 },
  bottomPromoTitle: { color: "#fff", fontSize: 18, fontWeight: "700", lineHeight: 22 },
  bottomPromoSub: { color: "rgba(255,255,255,0.92)", fontSize: 12, marginTop: 4 },
  bottomPromoCta: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 12,
    backgroundColor: "#fff",
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  bottomPromoCtaTxt: { color: luxe.rose, fontSize: 12, fontWeight: "700" },

  // promo
  promoWrap: {
    marginHorizontal: CARD_PAD,
    marginTop: spacing.lg,
    height: 140,
    borderRadius: 24,
    overflow: "hidden",
  },
  carouselSlide: {
    width: SCREEN_W - CARD_PAD * 2,
    height: 150,
    borderRadius: 24,
    overflow: "hidden",
  },
  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    marginTop: 10,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: luxe.border,
  },
  dotActive: { width: 18, backgroundColor: luxe.rose },

  // transport & logistics (compact 3-col grid — robust % widths)
  tlGrid: {
    paddingHorizontal: CARD_PAD,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 8,
  },
  tlCard: {
    width: "31.5%",
    minHeight: 120,
    backgroundColor: "#fff",
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderWidth: 1,
    borderColor: luxe.borderSoft,
    alignItems: "center",
    justifyContent: "flex-start",
    gap: 6,
  },
  tlIconWrap: {
    width: 36, height: 36, borderRadius: 12,
    backgroundColor: luxe.blushWash,
    alignItems: "center", justifyContent: "center",
  },
  tlTitle: { fontSize: 11, fontWeight: "700", color: luxe.textHeading, textAlign: "center", lineHeight: 14 },
  tlSub: { fontSize: 9, color: luxe.textMuted, textAlign: "center", lineHeight: 11 },

  // villas in your city (compact 3-col grid, 6 cards)
  villaGrid: {
    paddingHorizontal: CARD_PAD,
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  villaCard: {
    width: (SCREEN_W - CARD_PAD * 2 - 16) / 3,
    backgroundColor: "#fff",
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: luxe.borderSoft,
  },
  villaImgWrap: { width: "100%", height: 80, backgroundColor: luxe.blushSoft },
  villaHeart: {
    position: "absolute", top: 4, right: 4,
    width: 22, height: 22, borderRadius: 11,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center", justifyContent: "center",
  },
  villaName: { fontSize: 11, fontWeight: "700", color: luxe.textHeading },
  villaLoc: { fontSize: 9, color: luxe.textMuted, flex: 1 },
  villaPrice: { fontSize: 10, fontWeight: "700", color: luxe.rose, marginTop: 4 },
  promoInner: { flex: 1, padding: 18, justifyContent: "center" },
  promoTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: luxe.textHeading,
    maxWidth: "65%",
    lineHeight: 22,
  },
  promoSub: { fontSize: 12, color: luxe.textBody, marginTop: 4, maxWidth: "65%" },
  promoCta: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 10,
    backgroundColor: luxe.rose,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
  },
  promoCtaTxt: { color: "#fff", fontSize: 12, fontWeight: "700" },

  // countdown
  countdownCard: {
    marginHorizontal: CARD_PAD,
    backgroundColor: "#fff",
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: luxe.borderSoft,
    overflow: "hidden",
  },
  cdLabel: {
    color: luxe.rose,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  cdNames: { color: luxe.textHeading, fontSize: 18, fontWeight: "700", marginTop: 4 },
  cdRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 14, gap: 8 },
  cdBox: {
    flex: 1,
    alignItems: "center",
    backgroundColor: luxe.blushWash,
    paddingVertical: 10,
    borderRadius: 14,
  },
  cdNum: { color: luxe.textHeading, fontSize: 18, fontWeight: "700" },
  cdUnit: { color: luxe.textMuted, fontSize: 10, marginTop: 2, fontWeight: "600" },
  cdVenueRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 12 },
  cdVenue: { color: luxe.textBody, fontSize: 13 },
  cdHint: { fontSize: 18, marginTop: 6 },

  // tasks teaser
  taskRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: luxe.borderSoft,
  },
  taskDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: luxe.rose },
  taskTitle: { fontSize: 13, fontWeight: "600", color: luxe.textHeading },
  taskDate: { fontSize: 11, color: luxe.textMuted, marginTop: 2 },
});
