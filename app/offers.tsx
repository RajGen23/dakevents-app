// Exclusive offers — full list of active promotional offers.
import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { apiFetch } from "@/src/auth";
import { useLang } from "@/src/i18n";
import { luxe, spacing } from "@/src/theme";
import { ScreenHeader } from "@/src/ui";

export type Offer = {
  offer_id: string;
  title: string;
  subtitle: string;
  discount_label: string;
  category: string;
  image: string;
  valid_until: string;
  code: string;
  description: string;
  conditions: string[];
};

export default function Offers() {
  const router = useRouter();
  const { lang } = useLang();
  const [items, setItems] = useState<Offer[]>([]);
  const [busy, setBusy] = useState(true);

  useEffect(() => {
    apiFetch<{ items: Offer[] }>("/offers")
      .then((r) => setItems(r.items || []))
      .catch(() => {})
      .finally(() => setBusy(false));
  }, []);

  const fmtDate = (d: string) => {
    try {
      return new Date(d).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-US", {
        day: "numeric", month: "long", year: "numeric",
      });
    } catch {
      return d;
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: luxe.bg }} edges={["top"]}>
      <ScreenHeader
        title={lang === "fr" ? "Offres exclusives" : "Exclusive offers"}
        subtitle={lang === "fr" ? `${items.length} offres en cours` : `${items.length} active offers`}
        onBack={() => router.back()}
      />
      {busy ? (
        <ActivityIndicator color={luxe.rose} style={{ marginTop: 30 }} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(o) => o.offer_id}
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: 60, gap: 12 }}
          renderItem={({ item }) => (
            <Pressable
              style={s.card}
              onPress={() => router.push(`/offer/${item.offer_id}` as any)}
              testID={`offer-${item.offer_id}`}
            >
              <Image source={{ uri: item.image }} style={s.cardImg} />
              <View style={s.discountBadge}>
                <Text style={s.discountTxt}>{item.discount_label}</Text>
              </View>
              <View style={{ padding: 14 }}>
                <Text style={s.cardTitle}>{item.title}</Text>
                <Text style={s.cardSub} numberOfLines={2}>{item.subtitle}</Text>
                <View style={s.metaRow}>
                  <Ionicons name="time-outline" size={13} color={luxe.textMuted} />
                  <Text style={s.metaTxt}>
                    {lang === "fr" ? "Valable jusqu'au" : "Valid until"} {fmtDate(item.valid_until)}
                  </Text>
                  <View style={{ flex: 1 }} />
                  <Text style={s.seeTxt}>{lang === "fr" ? "Voir l'offre" : "View offer"}</Text>
                  <Ionicons name="chevron-forward" size={14} color={luxe.rose} />
                </View>
              </View>
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: "#fff", borderRadius: 18, borderWidth: 1, borderColor: luxe.borderSoft, overflow: "hidden" },
  cardImg: { width: "100%", height: 150, backgroundColor: luxe.blushWash },
  discountBadge: {
    position: "absolute", top: 12, right: 12,
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999,
    backgroundColor: luxe.rose,
  },
  discountTxt: { color: "#fff", fontSize: 14, fontWeight: "800" },
  cardTitle: { fontSize: 17, fontWeight: "800", color: luxe.textHeading },
  cardSub: { fontSize: 12, color: luxe.textBody, marginTop: 4, lineHeight: 17 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 12 },
  metaTxt: { fontSize: 11, color: luxe.textMuted },
  seeTxt: { fontSize: 12, fontWeight: "800", color: luxe.rose },
});
