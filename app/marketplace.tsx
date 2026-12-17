// Marketplace — vendor products / e-commerce browsing with in-app chat.
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { apiFetch } from "@/src/auth";
import { useLang } from "@/src/i18n";
import { luxe, spacing } from "@/src/theme";
import { ScreenHeader } from "@/src/ui";

type Product = {
  product_id?: string; service_id?: string; vendor_id: string; vendor_name?: string;
  title: string; description?: string; price?: number; price_label?: string;
  images?: string[]; category?: string;
};

export default function Marketplace() {
  const router = useRouter();
  const { t, lang } = useLang();
  const [items, setItems] = useState<Product[]>([]);
  const [busy, setBusy] = useState(true);
  const [cat, setCat] = useState<string>("all");

  const load = useCallback(async () => {
    try {
      const r = await apiFetch<{ items?: Product[] }>("/products?active=true");
      setItems(r.items || []);
    } catch {
      setItems([]);
    }
    setBusy(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const cats = Array.from(new Set(["all", ...items.map(i => i.category || "autre")]));
  const filtered = cat === "all" ? items : items.filter(i => (i.category || "autre") === cat);

  const chat = async (p: Product) => {
    if (!p.vendor_id) return;
    try {
      const r = await apiFetch<{ conversation: { conv_id: string } }>("/conversations", {
        method: "POST",
        body: JSON.stringify({
          vendor_id: p.vendor_id,
          text: lang === "fr"
            ? `Bonjour, je suis intéressé(e) par "${p.title}". Pouvez-vous me donner plus de détails (prix, disponibilité) ?`
            : `Hello, I'm interested in "${p.title}". Could you share more details (price, availability)?`,
          product: p.title,
          intent: "buy",
        }),
      });
      router.push(`/chat/${r.conversation.conv_id}`);
    } catch (e) {
      // fallback to vendor profile
      router.push({ pathname: "/vendor/[id]" as any, params: { id: p.vendor_id } });
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: luxe.bg }} edges={["top"]}>
      <ScreenHeader
        title={t("marketplace_title")}
        subtitle={t("marketplace_sub")}
        onBack={() => router.back()}
      />
      {/* Category chips */}
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, paddingHorizontal: spacing.lg, marginBottom: spacing.sm }}>
        {cats.map(c => (
          <Pressable key={c} onPress={() => setCat(c)} style={[s.chip, cat === c && s.chipActive]}>
            <Text style={[s.chipTxt, cat === c && { color: "#fff" }]}>{c === "all" ? (lang === "fr" ? "Tout" : "All") : c}</Text>
          </Pressable>
        ))}
      </View>
      {busy ? <ActivityIndicator color={luxe.rose} style={{ marginTop: 30 }} /> : (
        <FlatList
          data={filtered}
          numColumns={2}
          keyExtractor={(it, idx) => (it.product_id || it.service_id || `${it.vendor_id}-${idx}`)}
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: 60 }}
          columnWrapperStyle={{ gap: 10 }}
          ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
          ListEmptyComponent={
            <View style={{ alignItems: "center", gap: 14, paddingVertical: 48 }}>
              <Text style={{ color: luxe.textBody, fontSize: 15, lineHeight: 21, textAlign: "center" }}>
                {lang === "fr"
                  ? "Aucun produit en vente pour le moment. Contactez directement les prestataires."
                  : "No products on sale right now. Contact vendors directly."}
              </Text>
              <Pressable onPress={() => router.push("/vendor-directory" as any)} style={[s.chatBtn, { paddingHorizontal: 18 }]} testID="market-empty-directory">
                <Text style={s.chatBtnTxt}>{lang === "fr" ? "Voir les prestataires" : "See vendors"}</Text>
              </Pressable>
            </View>
          }
          renderItem={({ item }) => (
            <View style={s.card}>
              <Image source={{ uri: item.images?.[0] }} style={s.cardImg} />
              <View style={{ padding: 10, flex: 1 }}>
                {item.category ? <Text style={s.cardCat}>{item.category.toUpperCase()}</Text> : null}
                <Text style={s.cardTitle} numberOfLines={2}>{item.title}</Text>
                {item.vendor_name ? (
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 }}>
                    <Text style={s.cardVendor} numberOfLines={1}>{item.vendor_name}</Text>
                    <Ionicons name="checkmark-circle" size={12} color="#1DA1F2" />
                  </View>
                ) : null}
                <Text style={s.cardPrice}>{item.price_label || (item.price ? `${item.price.toLocaleString()} FCFA` : "—")}</Text>
                <Pressable onPress={() => chat(item)} style={s.chatBtn}>
                  <Ionicons name="chatbubble-ellipses" size={12} color="#fff" />
                  <Text style={s.chatBtnTxt}>{t("chat_vendor")}</Text>
                </Pressable>
              </View>
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: "#fff", borderWidth: 1, borderColor: luxe.borderSoft },
  chipActive: { backgroundColor: luxe.rose, borderColor: luxe.rose },
  chipTxt: { fontSize: 11, fontWeight: "700", color: luxe.textBody, textTransform: "capitalize" },
  card: { flex: 1, backgroundColor: "#fff", borderRadius: 16, borderWidth: 1, borderColor: luxe.borderSoft, overflow: "hidden" },
  cardImg: { width: "100%", height: 130, backgroundColor: luxe.blushWash },
  cardCat: { fontSize: 9, fontWeight: "800", color: luxe.rose, letterSpacing: 0.6 },
  cardTitle: { fontSize: 13, fontWeight: "700", color: luxe.textHeading, marginTop: 4, minHeight: 32 },
  cardVendor: { fontSize: 10, color: luxe.textMuted, marginTop: 2 },
  cardPrice: { fontSize: 13, fontWeight: "800", color: luxe.textHeading, marginTop: 6 },
  chatBtn: { marginTop: 8, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 4, backgroundColor: luxe.rose, paddingVertical: 8, borderRadius: 10 },
  chatBtnTxt: { color: "#fff", fontSize: 11, fontWeight: "700" },
});
