// 3D Invitation — PAID premium feature. Mock paywall (Stripe / Mobile Money ready).
import { useEffect, useRef, useState } from "react";
import { Alert, Animated, Easing, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";

import { apiFetch } from "@/src/auth";
import { useLang } from "@/src/i18n";
import { PAYMENTS_ENABLED } from "@/src/features";
import { luxe, spacing } from "@/src/theme";
import { ScreenHeader } from "@/src/ui";

export default function Invitation3DScreen() {
  if (!PAYMENTS_ENABLED) return <Redirect href={"/invitation-templates" as any} />;
  return <Invitation3D />;
}

function Invitation3D() {
  const router = useRouter();
  const { t, lang } = useLang();
  const [unlocked, setUnlocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [bride, setBride] = useState("");
  const [groom, setGroom] = useState("");
  const [date, setDate] = useState("");
  const [venue, setVenue] = useState("");
  const [open, setOpen] = useState(false);

  // Restore previous unlock state from server (mock - reads local state)
  useEffect(() => {
    apiFetch<{ unlocked: boolean }>("/inv3d/status").then(r => setUnlocked(!!r.unlocked)).catch(() => {});
  }, []);

  // Animated flip when previewing
  const flip = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(flip, { toValue: open ? 1 : 0, duration: 1200, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [open, flip]);
  const rotateY = flip.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "180deg"] });
  const rotateYInner = flip.interpolate({ inputRange: [0, 1], outputRange: ["180deg", "0deg"] });
  const frontOpacity = flip.interpolate({ inputRange: [0, 0.5, 0.51, 1], outputRange: [1, 1, 0, 0] });
  const backOpacity = flip.interpolate({ inputRange: [0, 0.49, 0.5, 1], outputRange: [0, 0, 1, 1] });

  const unlockNow = async () => {
    setBusy(true);
    try {
      // MOCKED PAYMENT: real integration (Stripe/Orange Money) goes here.
      await apiFetch("/inv3d/unlock", { method: "POST", body: JSON.stringify({ provider: "mock", amount: 1000, currency: "FCFA" }) });
      setUnlocked(true);
      Alert.alert(t("inv3d_unlocked"), "");
    } catch (e: any) {
      Alert.alert("Erreur", e.message || "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: luxe.bg }} edges={["top"]}>
      <ScreenHeader title={t("inv3d_title")} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 60 }}>
        {/* Animated 3D card preview */}
        <Pressable onPress={() => unlocked && setOpen(o => !o)} style={s.stage}>
          <View style={{ width: 280, height: 380, alignItems: "center", justifyContent: "center" }}>
            <Animated.View style={[s.card, { transform: [{ perspective: 1000 }, { rotateY }], opacity: frontOpacity }]}>
              <LinearGradient colors={["#fff5f7", "#fce0e8"]} style={s.cardInner}>
                <Text style={s.cardSmall}>{lang === "fr" ? "Vous êtes invité au mariage de" : "You are invited to the wedding of"}</Text>
                <Text style={s.cardBig}>{bride || "Aïcha"}</Text>
                <Text style={s.cardAnd}>&</Text>
                <Text style={s.cardBig}>{groom || "Kwame"}</Text>
                <View style={{ width: 60, height: 1, backgroundColor: luxe.rose, marginVertical: 18 }} />
                <Text style={s.cardSmall}>{date || "15 février 2027"}</Text>
                <Text style={s.cardSmall}>{venue || "Villa Belle Étoile, Abidjan"}</Text>
                <Text style={[s.cardSmall, { marginTop: 30, fontSize: 9, opacity: 0.6 }]}>{unlocked ? (lang === "fr" ? "Touchez pour ouvrir" : "Tap to open") : "💎 Premium"}</Text>
              </LinearGradient>
            </Animated.View>
            <Animated.View style={[s.card, s.cardBack, { transform: [{ perspective: 1000 }, { rotateY: rotateYInner }], opacity: backOpacity }]}>
              <LinearGradient colors={["#D6577A", "#A347B5"]} style={s.cardInner}>
                <Ionicons name="heart" size={42} color="#fff" />
                <Text style={[s.cardBig, { color: "#fff" }]}>{bride || "Aïcha"} & {groom || "Kwame"}</Text>
                <Text style={[s.cardSmall, { color: "#fff" }]}>{date || "15 février 2027"}</Text>
                <Text style={[s.cardSmall, { color: "rgba(255,255,255,0.85)" }]}>{venue || "Villa Belle Étoile, Abidjan"}</Text>
                <Text style={[s.cardSmall, { color: "rgba(255,255,255,0.9)", textAlign: "center", marginTop: 14, paddingHorizontal: 20 }]}>{lang === "fr" ? "Joignez-nous pour célébrer notre union" : "Join us to celebrate our union"}</Text>
              </LinearGradient>
            </Animated.View>
          </View>
        </Pressable>

        {/* Form (only if unlocked) */}
        {unlocked ? (
          <View style={{ marginTop: spacing.lg, gap: 10 }}>
            <Text style={s.formLabel}>{lang === "fr" ? "Personnaliser" : "Personalize"}</Text>
            <TextInput value={bride} onChangeText={setBride} placeholder={lang === "fr" ? "Prénom mariée" : "Bride first name"} style={s.input} placeholderTextColor={luxe.textMuted} />
            <TextInput value={groom} onChangeText={setGroom} placeholder={lang === "fr" ? "Prénom marié" : "Groom first name"} style={s.input} placeholderTextColor={luxe.textMuted} />
            <TextInput value={date} onChangeText={setDate} placeholder={lang === "fr" ? "Date du mariage" : "Wedding date"} style={s.input} placeholderTextColor={luxe.textMuted} />
            <TextInput value={venue} onChangeText={setVenue} placeholder={lang === "fr" ? "Lieu" : "Venue"} style={s.input} placeholderTextColor={luxe.textMuted} />
            <Pressable onPress={() => setOpen(o => !o)} style={s.primaryBtn}>
              <Ionicons name={open ? "refresh" : "sparkles"} size={16} color="#fff" />
              <Text style={s.primaryBtnTxt}>{open ? (lang === "fr" ? "Réinitialiser" : "Reset") : (lang === "fr" ? "Ouvrir l'invitation" : "Open invitation")}</Text>
            </Pressable>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 4 }}>
              <Pressable style={[s.secondaryBtn, { backgroundColor: "#25D366" }]} onPress={() => Alert.alert("WhatsApp", lang === "fr" ? "Lien copié pour WhatsApp" : "WhatsApp link copied")}>
                <Ionicons name="logo-whatsapp" size={14} color="#fff" /><Text style={s.secondaryBtnTxt}>WhatsApp</Text>
              </Pressable>
              <Pressable style={[s.secondaryBtn, { backgroundColor: "#0EA5E9" }]} onPress={() => Alert.alert("Lien", "https://dakevents.app/inv/abc123")}>
                <Ionicons name="link" size={14} color="#fff" /><Text style={s.secondaryBtnTxt}>Lien</Text>
              </Pressable>
              <Pressable style={[s.secondaryBtn, { backgroundColor: "#A347B5" }]} onPress={() => Alert.alert("QR Code", lang === "fr" ? "QR généré" : "QR generated")}>
                <Ionicons name="qr-code" size={14} color="#fff" /><Text style={s.secondaryBtnTxt}>QR</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={s.paywall}>
            <View style={s.premiumBadge}>
              <Ionicons name="diamond" size={14} color="#fff" />
              <Text style={s.premiumTxt}>{t("inv3d_premium")}</Text>
            </View>
            <Text style={s.priceTxt}>{t("inv3d_price")}</Text>
            <View style={{ marginTop: 14, gap: 10 }}>
              <Bullet text={t("inv3d_feat_1")} />
              <Bullet text={t("inv3d_feat_2")} />
              <Bullet text={t("inv3d_feat_3")} />
              <Bullet text={t("inv3d_feat_4")} />
            </View>
            <Pressable onPress={unlockNow} disabled={busy} style={[s.unlockBtn, busy && { opacity: 0.6 }]} testID="inv3d-unlock-btn">
              <LinearGradient colors={["#D6577A", "#A347B5"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={s.unlockBtnGrad}>
                <Ionicons name="lock-open" size={16} color="#fff" />
                <Text style={s.unlockBtnTxt}>{busy ? "..." : t("inv3d_unlock")}</Text>
              </LinearGradient>
            </Pressable>
            <Text style={{ fontSize: 10, color: luxe.textMuted, marginTop: 8, textAlign: "center" }}>
              {lang === "fr" ? "Paiement sécurisé · Mobile Money & Carte" : "Secure payment · Mobile Money & Card"}
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Bullet({ text }: { text: string }) {
  return (
    <View style={{ flexDirection: "row", gap: 8, alignItems: "flex-start" }}>
      <Ionicons name="checkmark-circle" size={16} color={luxe.rose} />
      <Text style={{ flex: 1, fontSize: 13, color: luxe.textBody, lineHeight: 18 }}>{text}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  stage: { alignItems: "center", justifyContent: "center", paddingVertical: spacing.lg },
  card: { position: "absolute", width: 280, height: 380, borderRadius: 24, overflow: "hidden", borderWidth: 1, borderColor: luxe.borderSoft, backfaceVisibility: "hidden" as any },
  cardBack: { transform: [{ rotateY: "180deg" }] },
  cardInner: { flex: 1, alignItems: "center", justifyContent: "center", padding: 30 },
  cardSmall: { fontSize: 12, color: luxe.textBody, textAlign: "center", marginVertical: 4 },
  cardBig: { fontSize: 30, fontFamily: "serif" as any, fontWeight: "700", color: luxe.textHeading, fontStyle: "italic", textAlign: "center" },
  cardAnd: { fontSize: 22, color: luxe.rose, marginTop: 4 },
  paywall: { marginTop: spacing.lg, padding: spacing.lg, borderRadius: 20, borderWidth: 1, borderColor: luxe.borderSoft, backgroundColor: "#fff" },
  premiumBadge: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: "#A347B5", alignSelf: "flex-start" },
  premiumTxt: { color: "#fff", fontSize: 11, fontWeight: "800", letterSpacing: 0.5 },
  priceTxt: { fontSize: 28, fontWeight: "800", color: luxe.textHeading, marginTop: 10 },
  unlockBtn: { marginTop: 18, borderRadius: 14, overflow: "hidden" },
  unlockBtnGrad: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 16 },
  unlockBtnTxt: { color: "#fff", fontSize: 15, fontWeight: "800" },
  formLabel: { fontSize: 11, fontWeight: "800", color: luxe.rose, letterSpacing: 0.8, textTransform: "uppercase" },
  input: { backgroundColor: "#fff", borderRadius: 12, padding: 14, borderWidth: 1, borderColor: luxe.borderSoft, fontSize: 14, color: luxe.textHeading },
  primaryBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, marginTop: 8, paddingVertical: 14, borderRadius: 14, backgroundColor: luxe.rose },
  primaryBtnTxt: { color: "#fff", fontWeight: "800", fontSize: 14 },
  secondaryBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 10, borderRadius: 12 },
  secondaryBtnTxt: { color: "#fff", fontWeight: "700", fontSize: 11 },
});
