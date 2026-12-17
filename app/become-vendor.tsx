// Become a Vendor — self-serve onboarding form for existing users.
import { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { apiFetch, useAuth } from "@/src/auth";
import { useLang } from "@/src/i18n";
import { colors, radii, spacing } from "@/src/theme";
import { Field, GradientButton } from "@/src/ui";

type Category = { key: string; fr: string; en: string; icon: string };

export default function BecomeVendor() {
  const { t, lang } = useLang();
  const router = useRouter();
  const { user, refresh } = useAuth();
  const [cats, setCats] = useState<Category[]>([]);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    business_name: "",
    category: "",
    phone: "",
    city: "",
    description: "",
  });

  useEffect(() => {
    apiFetch<{ items: Category[] }>("/vendors/categories")
      .then((r) => setCats(r.items || []))
      .catch(() => {});
  }, []);

  // If already vendor, redirect.
  useEffect(() => {
    if (user?.role === "vendor") {
      router.replace("/(tabs)" as any);
    }
  }, [user?.role, router]);

  const submit = async () => {
    if (!form.business_name.trim() || !form.category) {
      Alert.alert(
        lang === "fr" ? "Champs requis" : "Required fields",
        lang === "fr"
          ? "Veuillez saisir le nom de votre entreprise et choisir une catégorie."
          : "Please enter your business name and choose a category.",
      );
      return;
    }
    setBusy(true);
    try {
      await apiFetch("/auth/upgrade-to-vendor", {
        method: "POST",
        body: JSON.stringify(form),
      });
      await refresh();
      Alert.alert(
        lang === "fr" ? "Bienvenue !" : "Welcome!",
        t("bv_pending_review"),
        [{ text: "OK", onPress: () => router.replace("/(tabs)" as any) }],
      );
    } catch (e: any) {
      Alert.alert("Erreur", e.message || "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top"]}>
      <KeyboardAwareScrollView
        contentContainerStyle={{ paddingBottom: 60 }}
        keyboardShouldPersistTaps="handled"
        bottomOffset={24}
      >
        <LinearGradient
          colors={colors.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={s.hero}
        >
          <Pressable onPress={() => router.back()} style={s.back} testID="bv-back">
            <Ionicons name="chevron-back" size={26} color="#fff" />
          </Pressable>
          <View style={s.heroIcon}>
            <Ionicons name="storefront" size={32} color="#fff" />
          </View>
          <Text style={s.heroTitle}>{t("bv_hero_title")}</Text>
          <Text style={s.heroSub}>{t("bv_hero_sub")}</Text>
        </LinearGradient>

        <View style={{ padding: spacing.lg }}>
          <Benefit icon="search" title={t("bv_benefit_1_title")} desc={t("bv_benefit_1_desc")} />
          <Benefit icon="chatbubbles" title={t("bv_benefit_2_title")} desc={t("bv_benefit_2_desc")} />
          <Benefit icon="bar-chart" title={t("bv_benefit_3_title")} desc={t("bv_benefit_3_desc")} />

          <Text style={s.formLabel}>{t("bv_business_name")}</Text>
          <Field
            testID="bv-name"
            placeholder={t("bv_business_name")}
            value={form.business_name}
            onChangeText={(v) => setForm({ ...form, business_name: v })}
          />

          <Text style={s.formLabel}>{t("bv_category")}</Text>
          <View style={s.catGrid}>
            {cats.map((c) => (
              <Pressable
                key={c.key}
                onPress={() => setForm({ ...form, category: c.key })}
                style={[s.catPill, form.category === c.key && s.catPillActive]}
                testID={`bv-cat-${c.key}`}
              >
                <Ionicons
                  name={c.icon as any}
                  size={14}
                  color={form.category === c.key ? "#fff" : colors.primary}
                />
                <Text
                  style={[
                    s.catPillTxt,
                    form.category === c.key && { color: "#fff" },
                  ]}
                  numberOfLines={1}
                >
                  {lang === "fr" ? c.fr : c.en}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={s.formLabel}>{t("bv_phone")}</Text>
          <Field
            testID="bv-phone"
            placeholder="+225 ..."
            value={form.phone}
            keyboardType="phone-pad"
            onChangeText={(v) => setForm({ ...form, phone: v })}
          />

          <Text style={s.formLabel}>{t("bv_city")}</Text>
          <Field
            testID="bv-city"
            placeholder="Abidjan"
            value={form.city}
            onChangeText={(v) => setForm({ ...form, city: v })}
          />

          <Text style={s.formLabel}>{t("bv_description")}</Text>
          <Field
            testID="bv-desc"
            placeholder={t("bv_description")}
            value={form.description}
            onChangeText={(v) => setForm({ ...form, description: v })}
            multiline
            numberOfLines={3}
          />

          <View style={{ height: spacing.md }} />
          <GradientButton
            testID="bv-submit"
            label={t("bv_submit")}
            onPress={submit}
            loading={busy}
          />
        </View>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}

function Benefit({ icon, title, desc }: { icon: any; title: string; desc: string }) {
  return (
    <View style={s.benefit}>
      <View style={s.benefitIcon}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={s.benefitTitle}>{title}</Text>
        <Text style={s.benefitDesc}>{desc}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  hero: {
    padding: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    alignItems: "center",
  },
  back: {
    alignSelf: "flex-start",
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(255,255,255,0.25)",
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.sm,
  },
  heroTitle: {
    color: "#fff",
    fontSize: 22,
    fontWeight: "800",
    textAlign: "center",
    marginTop: 12,
    paddingHorizontal: spacing.md,
  },
  heroSub: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 14,
    textAlign: "center",
    marginTop: 6,
    paddingHorizontal: spacing.lg,
  },
  benefit: {
    flexDirection: "row",
    gap: 12,
    paddingVertical: spacing.sm,
    marginBottom: spacing.sm,
  },
  benefitIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.lightWash,
    alignItems: "center",
    justifyContent: "center",
  },
  benefitTitle: { fontSize: 14, fontWeight: "700", color: colors.textHeading },
  benefitDesc: { fontSize: 12, color: colors.textBody, lineHeight: 17, marginTop: 2 },
  formLabel: {
    fontSize: 11,
    fontWeight: "800",
    color: colors.primary,
    letterSpacing: 0.8,
    textTransform: "uppercase",
    marginTop: spacing.md,
    marginBottom: 6,
  },
  catGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginBottom: spacing.sm,
  },
  catPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  catPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  catPillTxt: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.textBody,
    maxWidth: 140,
  },
});
