// Offer detail — full description, conditions, promo code and the real
// participating vendors resolved live from the directory.
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Clipboard from "expo-clipboard";

import { apiFetch } from "@/src/auth";
import { useLang } from "@/src/i18n";
import { luxe, spacing } from "@/src/theme";
import type { Offer } from "../offers";

type OfferVendor = {
  vendor_id: string; name: string; cover?: string; logo?: string;
  rating?: number; reviews_count?: number; city?: string; category_label?: string;
};

export default function OfferDetail() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { lang } = useLang();
  const [offer, setOffer] = useState<Offer | null>(null);
  const [vendors, setVendors] = useState<OfferVendor[]>([]);
  const [busy, setBusy] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!id) return;
    apiFetch<{ offer: Offer; vendors: OfferVendor[] }>(`/offers/${id}`)
      .then((r) => {
        setOffer(r.offer);
        setVendors(r.vendors || []);
      })
      .catch(() => {})
      .finally(() => setBusy(false));
  }, [id]);

  const copyCode = async () => {
    if (!offer) return;
    try {
      await Clipboard.setStringAsync(offer.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  };

  const fmtDate = (d: string) => {
    try {
      return new Date(d).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-US", {
        day: "numeric", month: "long", year: "numeric",
      });
    } catch {
      return d;
    }
  };

  if (busy) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: luxe.bg }}>
        <ActivityIndicator color={luxe.rose} />
      </View>
    );
  }

  if (!offer) {
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: luxe.bg, alignItems: "center", justifyContent: "center", gap: 10 }}>
        <Ionicons name="pricetag-outline" size={48} color={luxe.textMuted} />
        <Text style={{ color: luxe.textMuted }}>{lang === "fr" ? "Offre introuvable" : "Offer not found"}</Text>
        <Pressable onPress={() => router.back()} style={s.backPill}>
          <Text style={{ color: "#fff", fontWeight: "700" }}>{lang === "fr" ? "Retour" : "Back"}</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: luxe.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 60 }} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View>
          <Image source={{ uri: offer.image }} style={s.hero} />
          <SafeAreaView edges={["top"]} style={s.heroTop}>
            <Pressable onPress={() => router.back()} style={s.heroBack} testID="offer-back">
              <Ionicons name="chevron-back" size={22} color={luxe.textHeading} />
            </Pressable>
          </SafeAreaView>
          <View style={s.heroBadge}>
            <Text style={s.heroBadgeTxt}>{offer.discount_label}</Text>
          </View>
        </View>

        <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md }}>
          <Text style={s.title}>{offer.title}</Text>
          <Text style={s.subtitle}>{offer.subtitle}</Text>

          <View style={s.validRow}>
            <Ionicons name="time-outline" size={15} color={luxe.rose} />
            <Text style={s.validTxt}>
              {lang === "fr" ? "Valable jusqu'au" : "Valid until"} {fmtDate(offer.valid_until)}
            </Text>
          </View>

          <Text style={s.desc}>{offer.description}</Text>

          {/* Promo code */}
          <Pressable onPress={copyCode} style={s.codeBox} testID="offer-code">
            <View style={{ flex: 1 }}>
              <Text style={s.codeLbl}>{lang === "fr" ? "Code promo" : "Promo code"}</Text>
              <Text style={s.codeTxt}>{offer.code}</Text>
            </View>
            <View style={s.codeCopy}>
              <Ionicons name={copied ? "checkmark" : "copy-outline"} size={16} color="#fff" />
              <Text style={s.codeCopyTxt}>
                {copied ? (lang === "fr" ? "Copié !" : "Copied!") : (lang === "fr" ? "Copier" : "Copy")}
              </Text>
            </View>
          </Pressable>

          {/* Conditions */}
          <Text style={s.sectionLbl}>{lang === "fr" ? "Conditions de l'offre" : "Offer conditions"}</Text>
          {offer.conditions?.map((c) => (
            <View key={c} style={s.condRow}>
              <Ionicons name="checkmark-circle" size={16} color={luxe.rose} />
              <Text style={s.condTxt}>{c}</Text>
            </View>
          ))}
        </View>

        {/* Participating vendors */}
        {vendors.length > 0 && (
          <>
            <Text style={[s.sectionLbl, { paddingHorizontal: spacing.lg, marginTop: spacing.lg }]}>
              {lang === "fr" ? "Prestataires participants" : "Participating vendors"}
            </Text>
            <FlatList
              data={vendors}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(v) => v.vendor_id}
              contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: 10, paddingTop: 8 }}
              renderItem={({ item }) => (
                <Pressable
                  style={s.vCard}
                  onPress={() => router.push({ pathname: "/vendor/[id]" as any, params: { id: item.vendor_id } })}
                  testID={`offer-vendor-${item.vendor_id}`}
                >
                  <Image
                    source={{ uri: item.cover || item.logo || offer.image }}
                    style={s.vImg}
                  />
                  <View style={{ padding: 10 }}>
                    <Text style={s.vName} numberOfLines={1}>{item.name}</Text>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 3 }}>
                      {item.rating ? (
                        <>
                          <Ionicons name="star" size={11} color="#F5B942" />
                          <Text style={s.vMeta}>{Number(item.rating).toFixed(1)}</Text>
                        </>
                      ) : null}
                      {item.city ? <Text style={s.vMeta} numberOfLines={1}>· {item.city}</Text> : null}
                    </View>
                  </View>
                </Pressable>
              )}
            />
          </>
        )}

        {/* CTA */}
        <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.lg }}>
          <Pressable
            onPress={() => router.push(`/vendors?category=${offer.category}` as any)}
            style={s.ctaBtn}
            testID="offer-cta"
          >
            <Ionicons name="storefront-outline" size={17} color="#fff" />
            <Text style={s.ctaTxt}>
              {lang === "fr" ? "Voir tous les prestataires" : "Browse all vendors"}
            </Text>
          </Pressable>
          <Text style={s.ctaHint}>
            {lang === "fr"
              ? "Mentionnez le code promo lors de votre demande de devis pour bénéficier de la réduction."
              : "Mention the promo code in your quote request to get the discount."}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  hero: { width: "100%", height: 240, backgroundColor: luxe.blushWash },
  heroTop: { position: "absolute", top: 0, left: 0, right: 0, paddingHorizontal: spacing.lg },
  heroBack: {
    width: 40, height: 40, borderRadius: 20, marginTop: 8,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center", justifyContent: "center",
  },
  heroBadge: {
    position: "absolute", bottom: 14, right: 14,
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999,
    backgroundColor: luxe.rose,
  },
  heroBadgeTxt: { color: "#fff", fontSize: 18, fontWeight: "800" },
  title: { fontSize: 24, fontWeight: "800", color: luxe.textHeading, letterSpacing: -0.4 },
  subtitle: { fontSize: 13, color: luxe.textBody, marginTop: 4 },
  validRow: {
    flexDirection: "row", alignItems: "center", gap: 6, marginTop: 12,
    alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 7,
    borderRadius: 999, backgroundColor: luxe.blushWash,
  },
  validTxt: { fontSize: 12, fontWeight: "700", color: luxe.rose },
  desc: { fontSize: 13, color: luxe.textBody, lineHeight: 20, marginTop: 14 },
  codeBox: {
    flexDirection: "row", alignItems: "center", gap: 12,
    marginTop: 16, padding: 14, borderRadius: 14,
    borderWidth: 1.5, borderColor: luxe.rose, borderStyle: "dashed",
    backgroundColor: "#fff",
  },
  codeLbl: { fontSize: 10, fontWeight: "800", color: luxe.textMuted, letterSpacing: 1, textTransform: "uppercase" },
  codeTxt: { fontSize: 20, fontWeight: "800", color: luxe.textHeading, letterSpacing: 2, marginTop: 2 },
  codeCopy: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999,
    backgroundColor: luxe.rose,
  },
  codeCopyTxt: { color: "#fff", fontSize: 12, fontWeight: "800" },
  sectionLbl: {
    fontSize: 11, fontWeight: "800", color: luxe.rose,
    letterSpacing: 0.8, textTransform: "uppercase", marginTop: 20, marginBottom: 8,
  },
  condRow: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginBottom: 8 },
  condTxt: { flex: 1, fontSize: 13, color: luxe.textBody, lineHeight: 18 },
  vCard: {
    width: 160, backgroundColor: "#fff", borderRadius: 14,
    borderWidth: 1, borderColor: luxe.borderSoft, overflow: "hidden",
  },
  vImg: { width: "100%", height: 90, backgroundColor: luxe.blushWash },
  vName: { fontSize: 13, fontWeight: "700", color: luxe.textHeading },
  vMeta: { fontSize: 11, color: luxe.textMuted },
  ctaBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    height: 52, borderRadius: 26, backgroundColor: luxe.rose,
  },
  ctaTxt: { color: "#fff", fontSize: 15, fontWeight: "800" },
  ctaHint: { fontSize: 11, color: luxe.textMuted, textAlign: "center", marginTop: 10, lineHeight: 16 },
  backPill: { paddingHorizontal: 20, paddingVertical: 10, borderRadius: 999, backgroundColor: luxe.rose },
});
