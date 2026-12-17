import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Image,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";

import { apiFetch } from "@/src/auth";
import { useLang } from "@/src/i18n";
import { colors, radii, spacing } from "@/src/theme";
import { Badge, Card, Field, GradientButton, H2, Muted, useFabBottomOffset } from "@/src/ui";
import VendorMap from "@/src/vendor-map";

type Review = {
  review_id: string;
  user_name: string;
  user_picture?: string | null;
  rating: number;
  comment: string;
  created_at: string;
};

type Vendor = {
  vendor_id: string;
  name: string;
  category: string;
  slogan?: string;
  description?: string;
  logo?: string;
  cover?: string;
  gallery?: string[];
  phone?: string;
  whatsapp?: string;
  website?: string;
  email?: string;
  region?: string;
  address?: string;
  city?: string;
  lat?: number | null;
  lng?: number | null;
  rating?: number;
  reviews_count?: number;
  price_range?: string;
  tags?: string[];
  social?: Record<string, string>;
};

type Service = {
  service_id: string;
  title: string;
  category: string;
  description: string;
  price: number;
  price_label: string;
  images: string[];
};

export default function VendorDetail() {
  const { id, product, intent, prefill } = useLocalSearchParams<{ id: string; product?: string; intent?: string; prefill?: string }>();
  const { t, lang } = useLang();
  const router = useRouter();
  const fabBottom = useFabBottomOffset();
  const [v, setV] = useState<Vendor | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewSummary, setReviewSummary] = useState<{ avg: number; count: number }>({ avg: 0, count: 0 });
  const [reviewOpen, setReviewOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [activeService, setActiveService] = useState<Service | null>(null);
  const [msg, setMsg] = useState("");
  const [contact, setContact] = useState("");
  const [busy, setBusy] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await apiFetch<{ vendor: Vendor }>(`/vendors/${id}`);
      setV(r.vendor);
      const rev = await apiFetch<{ items: Review[]; summary: { avg: number; count: number } }>(
        `/vendors/${id}/reviews`,
      );
      setReviews(rev.items);
      setReviewSummary(rev.summary);
      const svc = await apiFetch<{ items: Service[] }>(`/vendors/${id}/services`);
      setServices(svc.items || []);
    } catch {
      setNotFound(true);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  // Pre-fill inquiry message from URL params (e.g. when arriving from Marketplace / Car Rental)
  useEffect(() => {
    if (!v) return;
    const productStr = typeof product === "string" ? product : "";
    const intentStr = typeof intent === "string" ? intent : "";
    const prefillStr = typeof prefill === "string" ? prefill : "";
    if (productStr || prefillStr) {
      const intentLabel = intentStr === "rent" ? (lang === "fr" ? "louer" : "rent")
                        : intentStr === "buy" ? (lang === "fr" ? "acheter" : "buy")
                        : (lang === "fr" ? "discuter de" : "discuss");
      const base = prefillStr ||
        (lang === "fr"
          ? `Bonjour ${v.name},\nJe suis intéressé(e) par "${productStr}" et je souhaiterais ${intentLabel === "louer" ? "le louer" : intentLabel === "acheter" ? "l'acheter" : "en discuter"}.\nPourriez-vous me communiquer le prix, la disponibilité et les conditions ?\nMerci.`
          : `Hello ${v.name},\nI'm interested in "${productStr}" and would like to ${intentLabel} it.\nCould you please share the price, availability and terms?\nThank you.`);
      setMsg(base);
      // Auto-open the inquiry modal so the user goes straight to chat
      setTimeout(() => setQuoteOpen(true), 250);
    }
  }, [v, product, intent, prefill, lang]);

  const coverImages = useMemo(() => {
    if (!v) return [];
    const arr = [v.cover, ...(v.gallery || [])].filter(Boolean) as string[];
    return Array.from(new Set(arr));
  }, [v]);

  if (notFound) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
        <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: spacing.lg, gap: 12 }}>
          <Ionicons name="alert-circle" size={56} color={colors.textMuted} />
          <Text style={{ fontSize: 18, fontWeight: "700", color: colors.textHeading, textAlign: "center" }}>
            {lang === "fr" ? "Prestataire introuvable" : "Vendor not found"}
          </Text>
          <Text style={{ fontSize: 13, color: colors.textBody, textAlign: "center", lineHeight: 18 }}>
            {lang === "fr"
              ? "Cette fiche n'est plus disponible. Choisissez un autre prestataire dans l'annuaire."
              : "This listing is no longer available. Pick another vendor from the directory."}
          </Text>
          <Pressable
            onPress={() => router.back()}
            style={{ marginTop: 8, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 999, backgroundColor: colors.primary }}
          >
            <Text style={{ color: "#fff", fontWeight: "700" }}>{lang === "fr" ? "Retour" : "Back"}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if (!v) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  const call = () => v.phone && Linking.openURL(`tel:${v.phone}`);
  const openSite = () => v.website && Linking.openURL(v.website);
  const wa = () => {
    const num = (v.whatsapp || v.phone || "").replace(/[^\d]/g, "");
    if (num) Linking.openURL(`https://wa.me/${num}`);
  };
  const openChat = async () => {
    try {
      const r = await apiFetch<{ conversation: { conv_id: string } }>("/conversations", {
        method: "POST",
        body: JSON.stringify({ vendor_id: v.vendor_id }),
      });
      router.push(`/chat/${r.conversation.conv_id}`);
    } catch (e: any) {
      Alert.alert("Erreur", e?.message || "Impossible d'ouvrir la discussion");
    }
  };
  const shareVendor = async () => {
    const url = "https://dakevents.ci";
    const text = `Découvrez ${v.name} sur DakEvents — ${v.slogan || ""}`.trim();
    const message = `${text}\n${v.website || url}`;
    try {
      if (Platform.OS === "web") {
        const nav: any = (globalThis as any).navigator;
        if (nav?.share) {
          await nav.share({ title: v.name, text, url: v.website || url });
        } else if (nav?.clipboard?.writeText) {
          await nav.clipboard.writeText(message);
          Alert.alert("Copié", "Lien copié dans le presse-papier");
        } else {
          Alert.alert("Partager", message);
        }
        return;
      }
      await Share.share({ message, title: v.name, url: v.website || url });
    } catch (e: any) {
      // User cancelled or web Share rejected — show fallback
      if (e?.message && !/cancel/i.test(e.message)) {
        Alert.alert("Partage indisponible", message);
      }
    }
  };

  const report = (type: "vendor" | "review", targetId: string) => {
    const send = async (reason: string) => {
      try {
        await apiFetch("/reports", { method: "POST", body: JSON.stringify({ target_type: type, target_id: targetId, reason }) });
        Alert.alert(
          lang === "fr" ? "Signalement envoyé" : "Report sent",
          lang === "fr" ? "Notre équipe va l'examiner." : "Our team will review it.",
        );
      } catch (e: any) {
        Alert.alert(lang === "fr" ? "Signalement non envoyé" : "Report not sent", e?.message || "");
      }
    };
    if (Platform.OS === "web") { send("web"); return; }
    Alert.alert(
      lang === "fr" ? "Signaler ce contenu ?" : "Report this content?",
      lang === "fr" ? "Choisissez la raison." : "Choose a reason.",
      [
        { text: lang === "fr" ? "Contenu offensant" : "Offensive content", onPress: () => send("offensive") },
        { text: lang === "fr" ? "Faux ou arnaque" : "Fake or scam", onPress: () => send("fake") },
        { text: lang === "fr" ? "Annuler" : "Cancel", style: "cancel" },
      ],
    );
  };

  const submitQuote = async () => {
    if (!msg.trim() || !contact.trim()) return;
    setBusy(true);
    try {
      await apiFetch(`/vendors/${v.vendor_id}/leads`, {
        method: "POST",
        body: JSON.stringify({ vendor_id: v.vendor_id, message: msg, contact }),
      });
      setQuoteOpen(false);
      setMsg("");
      Alert.alert("✅", "Demande envoyée. Le prestataire vous contactera bientôt.");
    } catch (e: any) {
      Alert.alert("Erreur", e.message);
    } finally {
      setBusy(false);
    }
  };

  const submitReview = async () => {
    if (!v || !reviewRating) return;
    setBusy(true);
    try {
      await apiFetch(`/vendors/${v.vendor_id}/reviews`, {
        method: "POST",
        body: JSON.stringify({ rating: reviewRating, comment: reviewComment }),
      });
      setReviewOpen(false);
      setReviewComment("");
      setReviewRating(5);
      load();
    } catch (e: any) {
      Alert.alert("Erreur", e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom"]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        {/* Cover — auto-sliding carousel of cover + gallery */}
        <View style={s.coverWrap}>
          <CoverCarousel images={coverImages} />
          <LinearGradient
            colors={["rgba(0,0,0,0.35)", "transparent", "rgba(0,0,0,0.25)"]}
            style={StyleSheet.absoluteFillObject}
            pointerEvents="none"
          />
          <SafeAreaView style={s.coverInner} pointerEvents="box-none">
            <Pressable onPress={() => router.back()} style={s.iconCircle} testID="vendor-back">
              <Ionicons name="chevron-back" size={22} color="#fff" />
            </Pressable>
            <Pressable onPress={shareVendor} style={s.iconCircle} testID="vendor-share-top">
              <Ionicons name="share-social" size={18} color="#fff" />
            </Pressable>
          </SafeAreaView>
        </View>

        {/* Logo overlapping the cover */}
        <View style={s.logoWrap}>
          {v.logo ? <Image source={{ uri: v.logo }} style={s.logo} /> : <View style={[s.logo, { backgroundColor: colors.lightWash }]} />}
        </View>

        {/* Header */}
        <View style={s.headerCard}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Text style={s.name} numberOfLines={1} ellipsizeMode="tail">{v.name}</Text>
              {v.approved !== false ? (
                <Ionicons name="checkmark-circle" size={20} color="#1DA1F2" />
              ) : null}
            </View>
            {v.slogan ? (
              <Text style={s.slogan} numberOfLines={2} ellipsizeMode="tail">{v.slogan}</Text>
            ) : null}
            {v.phone ? (
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 }}>
                <Ionicons name="call" size={13} color={colors.textMuted} />
                <Text style={{ fontSize: 13, color: colors.textHeading, fontWeight: "600" }}>{v.phone}</Text>
              </View>
            ) : null}
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 }}>
              <Ionicons name="star" size={14} color={colors.gold} />
              <Text style={s.rating}>{v.rating?.toFixed(1)}</Text>
              <Muted>({v.reviews_count} avis)</Muted>
            </View>
          </View>
          <View style={s.headerActions}>
            <Pressable style={s.waBtn} onPress={wa} testID="vendor-wa-top">
              <Ionicons name="logo-whatsapp" size={22} color="#fff" />
            </Pressable>
            <Pressable style={s.chatBtn} onPress={openChat} testID="vendor-chat">
              <Ionicons name="chatbubble-ellipses" size={22} color="#fff" />
            </Pressable>
          </View>
        </View>

        {/* Action row */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: 12, paddingTop: spacing.md }}
        >
          <ActionCircle icon="call" label={t("call")} onPress={call} testID="vendor-action-call" />
          <ActionCircle icon="chatbubble-ellipses" label={t("chat_title")} onPress={openChat} testID="vendor-action-chat" />
          <ActionCircle icon="logo-whatsapp" label="WhatsApp" onPress={wa} testID="vendor-action-wa" />
          <ActionCircle icon="globe" label={t("site")} onPress={openSite} testID="vendor-action-site" />
          <ActionCircle icon="document-text" label={t("quote")} onPress={() => setQuoteOpen(true)} testID="vendor-action-quote" />
          <ActionCircle icon="share-social" label={t("share")} onPress={shareVendor} testID="vendor-action-share" />
          <ActionCircle icon="star" label={t("review")} onPress={() => setReviewOpen(true)} testID="vendor-action-review" />
        </ScrollView>

        {/* Description */}
        <View style={{ padding: spacing.lg }}>
          <Text style={s.section}>{t("description")}</Text>
          <Card>
            <Text style={s.body}>{v.description}</Text>
          </Card>

          {/* Contact / details */}
          <Text style={s.section}>{t("contact")}</Text>
          <Card>
            {v.phone ? <Row icon="call" text={v.phone} onPress={call} /> : null}
            {v.email ? <Row icon="mail" text={v.email} onPress={() => Linking.openURL(`mailto:${v.email}`)} /> : null}
            {v.website ? <Row icon="globe" text={v.website} onPress={openSite} /> : null}
            {v.region ? <Row icon="location" text={`${v.region}${v.address ? ` · ${v.address}` : ""}`} /> : null}
          </Card>

          {/* Localisation — mini map + directions */}
          {(() => {
            const addr = [v.address, v.city, v.region].filter(Boolean).join(", ");
            const hasCoords =
              typeof v.lat === "number" && typeof v.lng === "number" &&
              !Number.isNaN(v.lat) && !Number.isNaN(v.lng);
            if (!addr && !hasCoords) return null;
            const openDirections = () => {
              const target = hasCoords
                ? `${v.lat},${v.lng}`
                : encodeURIComponent(addr);
              const url =
                Platform.OS === "ios"
                  ? `http://maps.apple.com/?daddr=${target}`
                  : `https://www.google.com/maps/dir/?api=1&destination=${target}`;
              Linking.openURL(url).catch(() => {});
            };
            return (
              <>
                <View style={s.locHeader}>
                  <Ionicons name="location-outline" size={18} color={colors.textMuted} />
                  <Text style={[s.section, { marginTop: 0 }]}>
                    {lang === "fr" ? "Localisation" : "Location"}
                  </Text>
                </View>
                <Card style={{ padding: 0, overflow: "hidden" }}>
                  <VendorMap
                    lat={v.lat ?? null}
                    lng={v.lng ?? null}
                    address={addr || v.name}
                    height={220}
                    radius={0}
                  />
                  <View style={s.locFooter}>
                    <Text style={s.locAddress} numberOfLines={2}>
                      {addr || v.name}
                    </Text>
                    <Pressable
                      onPress={openDirections}
                      testID="vendor-directions"
                      style={s.locBtn}
                    >
                      <Ionicons name="navigate" size={14} color={colors.primary} />
                      <Text style={s.locBtnTxt}>
                        {lang === "fr" ? "Obtenir l'itinéraire" : "Get directions"}
                      </Text>
                    </Pressable>
                  </View>
                </Card>
              </>
            );
          })()}

          {/* Tags */}
          {v.tags?.length ? (
            <>
              <Text style={s.section}>Tags</Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                {v.tags.map((tg) => (
                  <Badge key={tg} label={tg} />
                ))}
              </View>
            </>
          ) : null}

          {/* Price */}
          {v.price_range ? (
            <>
              <Text style={s.section}>Prix</Text>
              <Card>
                <Text style={{ color: colors.primary, fontSize: 18, fontWeight: "700" }}>{v.price_range}</Text>
              </Card>
            </>
          ) : null}

          {/* Services / Products / Packages */}
          {services.length > 0 ? (
            <>
              <Text style={s.section}>{t("vp_services_title")}</Text>
              {services.map((svc) => (
                <Pressable key={svc.service_id} onPress={() => setActiveService(svc)} testID={`vendor-svc-${svc.service_id}`}>
                  <Card style={{ marginBottom: spacing.sm }}>
                    {svc.images?.[0] ? (
                      <Image source={{ uri: svc.images[0] }} style={s.svcImg} />
                    ) : null}
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: svc.images?.[0] ? 8 : 0 }}>
                      <Badge label={svc.category.toUpperCase()} color={colors.primary} />
                    </View>
                    <Text style={s.svcTitle} numberOfLines={1}>{svc.title}</Text>
                    {svc.description ? (
                      <Muted style={{ marginTop: 4 }} numberOfLines={2}>{svc.description}</Muted>
                    ) : null}
                    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 8 }}>
                      <Text style={s.svcPrice}>
                        {svc.price_label || (svc.price > 0 ? `${svc.price.toLocaleString()} ₣` : "")}
                      </Text>
                      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                    </View>
                  </Card>
                </Pressable>
              ))}
            </>
          ) : null}

          {/* Gallery */}
          {v.gallery?.length ? (
            <>
              <Text style={s.section}>{t("gallery")}</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                {v.gallery.map((u, i) => (
                  <Pressable
                    key={i}
                    onPress={() => { setGalleryIndex(i); setGalleryOpen(true); }}
                    testID={`gallery-img-${i}`}
                  >
                    <Image source={{ uri: u }} style={s.galleryImg} />
                    <View style={s.zoomHint}>
                      <Ionicons name="expand" size={14} color="#fff" />
                    </View>
                  </Pressable>
                ))}
              </ScrollView>
            </>
          ) : null}

          {/* Full-screen lightbox for gallery (swipe + close) */}
          {v.gallery?.length ? (
            <Modal visible={galleryOpen} transparent={false} animationType="fade" onRequestClose={() => setGalleryOpen(false)}>
              <View style={{ flex: 1, backgroundColor: "#000" }}>
                <Pressable
                  onPress={() => setGalleryOpen(false)}
                  style={{ position: "absolute", top: 40, right: 20, zIndex: 10, width: 42, height: 42, borderRadius: 21, backgroundColor: "rgba(255,255,255,0.15)", alignItems: "center", justifyContent: "center" }}
                  testID="gallery-close"
                >
                  <Ionicons name="close" size={26} color="#fff" />
                </Pressable>
                <FlatList
                  horizontal
                  pagingEnabled
                  showsHorizontalScrollIndicator={false}
                  data={v.gallery}
                  keyExtractor={(_, i) => `g${i}`}
                  initialScrollIndex={galleryIndex}
                  getItemLayout={(_d, i) => ({ length: Dimensions.get("window").width, offset: Dimensions.get("window").width * i, index: i })}
                  onMomentumScrollEnd={(e) => {
                    const w = Dimensions.get("window").width;
                    setGalleryIndex(Math.round(e.nativeEvent.contentOffset.x / w));
                  }}
                  renderItem={({ item }) => {
                    const w = Dimensions.get("window").width;
                    const h = Dimensions.get("window").height;
                    return (
                      <View style={{ width: w, height: h, justifyContent: "center", alignItems: "center", backgroundColor: "#000" }}>
                        <Image source={{ uri: item }} style={{ width: w, height: h * 0.85 }} resizeMode="contain" />
                      </View>
                    );
                  }}
                />
                <View style={{ position: "absolute", bottom: 40, alignSelf: "center", backgroundColor: "rgba(0,0,0,0.6)", paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999 }}>
                  <Text style={{ color: "#fff", fontSize: 13, fontWeight: "700" }}>{galleryIndex + 1} / {v.gallery.length}</Text>
                </View>
              </View>
            </Modal>
          ) : null}

          {/* Reviews */}
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
            <Text style={s.section}>Avis ({reviewSummary.count || v.reviews_count})</Text>
            <Pressable onPress={() => setReviewOpen(true)} testID="vendor-add-review">
              <Text style={{ color: colors.primary, fontWeight: "700", marginTop: spacing.lg, marginBottom: spacing.sm }}>
                + {t("review")}
              </Text>
            </Pressable>
          </View>
          <Card style={{ marginBottom: spacing.sm }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={{ fontSize: 36, fontWeight: "700", color: colors.textHeading }}>
                {(reviewSummary.avg || v.rating || 0).toFixed(1)}
              </Text>
              <View style={{ flexDirection: "row", gap: 2 }}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <Ionicons
                    key={i}
                    name={i <= Math.round(reviewSummary.avg || v.rating || 0) ? "star" : "star-outline"}
                    size={18}
                    color={colors.gold}
                  />
                ))}
              </View>
              <Muted style={{ marginLeft: 8 }}>{(reviewSummary.count || v.reviews_count) ?? 0} avis</Muted>
            </View>
          </Card>
          {reviews.length === 0 ? (
            <Card><Muted>Aucun avis utilisateur. Soyez le premier !</Muted></Card>
          ) : (
            reviews.map((r) => (
              <Card key={r.review_id} style={{ marginBottom: spacing.sm }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                  <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: colors.lightWash, alignItems: "center", justifyContent: "center" }}>
                    {r.user_picture ? (
                      <Image source={{ uri: r.user_picture }} style={{ width: 36, height: 36, borderRadius: 18 }} />
                    ) : (
                      <Text style={{ color: colors.primary, fontWeight: "700" }}>{(r.user_name || "?")[0].toUpperCase()}</Text>
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontWeight: "700", color: colors.textHeading }}>{r.user_name}</Text>
                    <View style={{ flexDirection: "row", gap: 2, marginTop: 2 }}>
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Ionicons key={i} name={i <= r.rating ? "star" : "star-outline"} size={12} color={colors.gold} />
                      ))}
                    </View>
                  </View>
                  <Muted>{new Date(r.created_at).toLocaleDateString()}</Muted>
                </View>
                {r.comment ? <Text style={{ marginTop: 8, color: colors.textBody }}>{r.comment}</Text> : null}
                <Pressable onPress={() => report("review", r.review_id)} hitSlop={10} style={{ alignSelf: "flex-end", marginTop: 6 }} testID={`report-review-${r.review_id}`}>
                  <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: "600" }}>{lang === "fr" ? "Signaler" : "Report"}</Text>
                </Pressable>
              </Card>
            ))
          )}
          <Pressable onPress={() => report("vendor", v.vendor_id)} style={{ minHeight: 44, justifyContent: "center", marginTop: 8 }} testID="report-vendor">
            <Text style={{ color: colors.textMuted, fontSize: 13, fontWeight: "600" }}>
              {lang === "fr" ? "Signaler cette fiche" : "Report this listing"}
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      <View style={[s.fab, { bottom: fabBottom }]}>
        <GradientButton
          testID="vendor-cta-quote"
          label={t("request_quote")}
          onPress={() => setQuoteOpen(true)}
          icon={<Ionicons name="document-text" size={18} color="#fff" />}
        />
      </View>

      <Modal visible={quoteOpen} animationType="slide" onRequestClose={() => setQuoteOpen(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
          <KeyboardAwareScrollView
            contentContainerStyle={{ padding: spacing.lg }}
            keyboardShouldPersistTaps="handled"
            bottomOffset={24}
          >
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.lg }}>
                <H2>{t("request_quote")}</H2>
                <Pressable onPress={() => setQuoteOpen(false)}>
                  <Ionicons name="close" size={28} color={colors.textHeading} />
                </Pressable>
              </View>
              <Field
                testID="quote-input-contact"
                label={t("phone") + " / " + t("email")}
                value={contact}
                onChangeText={setContact}
                autoCapitalize="none"
              />
              <Field
                testID="quote-input-message"
                label={t("message")}
                value={msg}
                onChangeText={setMsg}
                multiline
                numberOfLines={5}
                style={{ minHeight: 120, textAlignVertical: "top" }}
              />
              <GradientButton testID="quote-submit" label={t("send")} onPress={submitQuote} loading={busy} />
          </KeyboardAwareScrollView>
        </SafeAreaView>
      </Modal>

      {/* Review modal */}
      <Modal visible={reviewOpen} animationType="slide" onRequestClose={() => setReviewOpen(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
          <KeyboardAwareScrollView
            contentContainerStyle={{ padding: spacing.lg }}
            keyboardShouldPersistTaps="handled"
            bottomOffset={24}
          >
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.lg }}>
                <H2>Laisser un avis</H2>
                <Pressable onPress={() => setReviewOpen(false)} testID="review-modal-close">
                  <Ionicons name="close" size={28} color={colors.textHeading} />
                </Pressable>
              </View>
              <Text style={{ color: colors.primary, fontWeight: "700", marginBottom: 8 }}>Note</Text>
              <View style={{ flexDirection: "row", gap: 6, marginBottom: spacing.md }}>
                {[1, 2, 3, 4, 5].map((i) => (
                  <Pressable key={i} onPress={() => setReviewRating(i)} testID={`review-star-${i}`}>
                    <Ionicons
                      name={i <= reviewRating ? "star" : "star-outline"}
                      size={36}
                      color={colors.gold}
                    />
                  </Pressable>
                ))}
              </View>
              <Field
                testID="review-comment"
                label="Votre avis"
                value={reviewComment}
                onChangeText={setReviewComment}
                multiline
                numberOfLines={5}
                placeholder="Partagez votre expérience avec ce prestataire..."
                style={{ minHeight: 120, textAlignVertical: "top" }}
              />
              <GradientButton
                testID="review-submit"
                label="Publier l'avis"
                onPress={submitReview}
                loading={busy}
                icon={<Ionicons name="star" size={18} color="#fff" />}
              />
          </KeyboardAwareScrollView>
        </SafeAreaView>
      </Modal>
      {/* Service detail modal */}
      <Modal visible={!!activeService} animationType="slide" onRequestClose={() => setActiveService(null)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
          <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 140 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: spacing.md }}>
              <H2 style={{ flex: 1 }} numberOfLines={2}>{activeService?.title}</H2>
              <Pressable onPress={() => setActiveService(null)} testID="vendor-svc-close">
                <Ionicons name="close" size={28} color={colors.textHeading} />
              </Pressable>
            </View>
            {activeService?.images?.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, marginBottom: spacing.md }}>
                {activeService.images.map((u, i) => (
                  <Image key={i} source={{ uri: u }} style={{ width: 260, height: 200, borderRadius: radii.lg }} />
                ))}
              </ScrollView>
            ) : null}
            <Badge label={(activeService?.category || "").toUpperCase()} color={colors.primary} />
            {activeService?.price_label || (activeService?.price ?? 0) > 0 ? (
              <Text style={{ fontSize: 22, fontWeight: "700", color: colors.primary, marginTop: spacing.md }}>
                {activeService?.price_label || `${(activeService?.price || 0).toLocaleString()} ₣`}
              </Text>
            ) : null}
            {activeService?.description ? (
              <Text style={{ marginTop: spacing.md, color: colors.textBody, lineHeight: 22 }}>{activeService.description}</Text>
            ) : null}
          </ScrollView>
          <View style={{ position: "absolute", left: spacing.lg, right: spacing.lg, bottom: fabBottom }}>
            <GradientButton
              testID="vendor-svc-request"
              label={t("request_quote")}
              icon={<Ionicons name="document-text" size={18} color="#fff" />}
              onPress={() => {
                setMsg(`Bonjour, je suis intéressé(e) par votre offre "${activeService?.title}". Merci de me contacter.`);
                setActiveService(null);
                setQuoteOpen(true);
              }}
            />
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

function ActionCircle({
  icon, label, onPress, testID,
}: { icon: any; label: string; onPress: () => void; testID: string }) {
  return (
    <Pressable onPress={onPress} style={{ alignItems: "center", width: 70 }} testID={testID}>
      <View style={s.actionCircle}>
        <Ionicons name={icon} size={20} color={colors.primary} />
      </View>
      <Text style={{ marginTop: 6, fontSize: 11, color: colors.textBody, fontWeight: "600" }}>{label}</Text>
    </Pressable>
  );
}

function Row({ icon, text, onPress }: { icon: any; text: string; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 }}>
      <Ionicons name={icon} size={16} color={colors.primary} />
      <Text style={{ flex: 1, color: colors.textBody, fontSize: 14 }}>{text}</Text>
    </Pressable>
  );
}

const COVER_W = Dimensions.get("window").width;

function CoverCarousel({ images }: { images: string[] }) {
  const listRef = useRef<FlatList<string>>(null);
  const idx = useRef(0);

  useEffect(() => {
    if (images.length < 2) return;
    const id = setInterval(() => {
      idx.current = (idx.current + 1) % images.length;
      try {
        listRef.current?.scrollToIndex({ index: idx.current, animated: true });
      } catch {}
    }, 3500);
    return () => clearInterval(id);
  }, [images.length]);

  if (images.length === 0) {
    return <View style={{ ...StyleSheet.absoluteFillObject, backgroundColor: colors.lightWash } as any} />;
  }

  return (
    <FlatList
      ref={listRef}
      data={images}
      keyExtractor={(u, i) => `${u}-${i}`}
      horizontal
      pagingEnabled
      showsHorizontalScrollIndicator={false}
      onScrollToIndexFailed={() => {}}
      getItemLayout={(_, i) => ({ length: COVER_W, offset: COVER_W * i, index: i })}
      renderItem={({ item }) => (
        <Image source={{ uri: item }} style={{ width: COVER_W, height: 240 }} />
      )}
      style={StyleSheet.absoluteFillObject}
      testID="vendor-cover-carousel"
    />
  );
}

const s = StyleSheet.create({
  coverWrap: { height: 240, backgroundColor: colors.lightWash },
  coverInner: { flex: 1, flexDirection: "row", justifyContent: "space-between", padding: spacing.md },
  iconCircle: { width: 38, height: 38, borderRadius: 19, backgroundColor: "rgba(0,0,0,0.4)", alignItems: "center", justifyContent: "center" },
  headerCard: {
    flexDirection: "row", alignItems: "center", paddingHorizontal: spacing.lg,
    paddingTop: spacing.md, gap: 12,
  },
  logoWrap: {
    paddingHorizontal: spacing.lg,
    marginTop: -36,
  },
  logo: { width: 72, height: 72, borderRadius: 36, borderWidth: 4, borderColor: "#fff", backgroundColor: "#fff" },
  name: { fontSize: 20, fontWeight: "700", color: colors.textHeading },
  slogan: { fontSize: 13, color: colors.textBody, marginTop: 2 },
  rating: { fontWeight: "700", color: colors.textHeading },
  chatBtn: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary,
    alignItems: "center", justifyContent: "center",
  },
  waBtn: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: "#25D366",
    alignItems: "center", justifyContent: "center",
  },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  actionCircle: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.lightWash, alignItems: "center", justifyContent: "center" },
  section: { color: colors.primary, fontSize: 12, fontWeight: "700", letterSpacing: 1.2, textTransform: "uppercase", marginTop: spacing.lg, marginBottom: spacing.sm },
  body: { fontSize: 14, color: colors.textBody, lineHeight: 22 },
  locHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  locFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.md,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
    backgroundColor: "#fff",
  },
  locAddress: {
    flex: 1,
    color: colors.textBody,
    fontSize: 13,
    lineHeight: 18,
  },
  locBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "#F6EFEA",
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  locBtnTxt: {
    color: colors.primary,
    fontWeight: "700",
    fontSize: 12,
  },
  galleryImg: { width: 160, height: 160, borderRadius: radii.lg },
  zoomHint: {
    position: "absolute", right: 8, bottom: 8,
    width: 26, height: 26, borderRadius: 13,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center", justifyContent: "center",
  },
  svcImg: { width: "100%", height: 160, borderRadius: radii.md },
  svcTitle: { fontSize: 16, fontWeight: "700", color: colors.textHeading, marginTop: 6 },
  svcPrice: { color: colors.primary, fontWeight: "700", fontSize: 15 },
  fab: { position: "absolute", left: spacing.lg, right: spacing.lg, bottom: spacing.lg },
});
