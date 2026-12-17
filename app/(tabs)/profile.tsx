import { Alert, Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View, Image } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";

import { apiFetch, useAuth } from "@/src/auth";
import { useLang } from "@/src/i18n";
import { PAYMENTS_ENABLED, PRIVACY_URL, SUPPORT_EMAIL, TERMS_URL } from "@/src/features";
import { colors, LOGO_LOCAL, radii, spacing } from "@/src/theme";
import { Card, GradientButton, H3, OutlineButton } from "@/src/ui";

export default function Profile() {
  const { t, lang, setLang } = useLang();
  const { user, signOut, switchMode, deleteAccount } = useAuth();
  const router = useRouter();
  const activeMode = user?.active_mode ?? user?.role;
  const isVendor = activeMode === "vendor";
  const canVendor = !!user && (user.can_vendor || user.role === "vendor" || user.role === "admin");
  const [unread, setUnread] = useState(0);
  const [switching, setSwitching] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const isStaff = user?.role === "admin" || user?.role === "superadmin";

  const runDelete = async () => {
    setDeleting(true);
    try {
      await deleteAccount();
      router.replace("/(auth)/login");
      Alert.alert(
        lang === "fr" ? "Compte supprimé" : "Account deleted",
        lang === "fr" ? "Votre compte et vos données ont été effacés." : "Your account and data have been erased.",
      );
    } catch (e: any) {
      Alert.alert(lang === "fr" ? "Suppression impossible" : "Could not delete", e?.message || "");
    } finally {
      setDeleting(false);
    }
  };

  const confirmDelete = () => {
    const title = lang === "fr" ? "Supprimer votre compte ?" : "Delete your account?";
    const msg = lang === "fr"
      ? "Votre mariage, vos invités, photos, invitations, messages et avis seront effacés définitivement."
      : "Your wedding, guests, photos, invitations, messages and reviews will be permanently erased.";
    if (Platform.OS === "web") {
      if ((globalThis as any).confirm(`${title}\n\n${msg}`)) runDelete();
      return;
    }
    Alert.alert(title, msg, [
      { text: lang === "fr" ? "Annuler" : "Cancel", style: "cancel" },
      { text: lang === "fr" ? "Supprimer" : "Delete", style: "destructive", onPress: runDelete },
    ]);
  };

  useEffect(() => {
    if (!user) return;
    Promise.all([
      apiFetch<{ items: any[]; unread: number }>("/my-inquiries").catch(() => ({ unread: 0 })),
      apiFetch<{ unread: number }>("/conversations/unread").catch(() => ({ unread: 0 })),
    ]).then(([inq, conv]) => setUnread((inq.unread || 0) + (conv.unread || 0)));
  }, [user]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}>
        <LinearGradient
          colors={colors.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={s.heroCard}
        >
          <Image
            source={LOGO_LOCAL}
            style={{ width: 160, height: 50, alignSelf: "center", marginBottom: spacing.md }}
            resizeMode="contain"
            testID="profile-logo"
          />
          {user ? (
          <>
          <View style={s.avatar}>
            {user?.picture ? (
              <Image source={{ uri: user.picture }} style={{ width: 84, height: 84, borderRadius: 42 }} />
            ) : (
              <Text style={s.avatarTxt}>{(user?.name || "U")[0].toUpperCase()}</Text>
            )}
          </View>
          <Text style={s.name} testID="profile-name">{user?.name}</Text>
          <Text style={s.email}>{user?.email}</Text>
          </>
          ) : (
            <Text style={[s.name, { fontSize: 18, textAlign: "center", marginTop: 0 }]}>
              {lang === "fr" ? "Préparez votre mariage avec DakEvents" : "Plan your wedding with DakEvents"}
            </Text>
          )}
        </LinearGradient>

        {!user ? (
          <View style={{ marginTop: spacing.lg, gap: spacing.sm }}>
            <Text style={{ color: colors.textBody, fontSize: 14, lineHeight: 20 }}>
              {lang === "fr"
                ? "Avec un compte, gérez vos invités, votre budget et vos tâches, et écrivez aux prestataires."
                : "With an account you can manage guests, budget and tasks, and message vendors."}
            </Text>
            <GradientButton label={t("register")} onPress={() => router.push("/(auth)/register")} testID="profile-guest-register" />
            <OutlineButton label={t("login")} onPress={() => router.push("/(auth)/login")} testID="profile-guest-login" />
          </View>
        ) : null}

        <H3 style={{ marginTop: spacing.lg, marginBottom: spacing.sm }}>{t("language")}</H3>
        <View style={{ flexDirection: "row", gap: spacing.sm }}>
          {(["fr", "en"] as const).map((l) => (
            <Pressable
              key={l}
              onPress={() => setLang(l)}
              style={[s.lang, lang === l && s.langActive]}
              testID={`profile-lang-${l}`}
            >
              <Text style={[s.langTxt, lang === l && { color: "#fff" }]}>
                {l === "fr" ? "🇫🇷 Français" : "🇬🇧 English"}
              </Text>
            </Pressable>
          ))}
        </View>

        {canVendor ? (
          <>
            <H3 style={{ marginTop: spacing.lg, marginBottom: spacing.sm }}>
              {lang === "fr" ? "Mode d'affichage" : "Display mode"}
            </H3>
            <View style={{ flexDirection: "row", gap: spacing.sm }}>
              {(["user", "vendor"] as const).map((m) => {
                const label =
                  m === "user"
                    ? (lang === "fr" ? "👤 Utilisateur" : "👤 User")
                    : (lang === "fr" ? "💼 Prestataire" : "💼 Vendor");
                return (
                  <Pressable
                    key={m}
                    disabled={switching || activeMode === m}
                    onPress={async () => {
                      if (activeMode === m) return;
                      setSwitching(true);
                      try {
                        await switchMode(m);
                        // After switching to user mode, drop them on the user home
                        // (Home tab); when switching to vendor, ensure the vendor
                        // dashboard reloads.
                        router.replace("/(tabs)" as any);
                      } catch (e) {
                        // no-op — errors bubble up in console
                      } finally {
                        setSwitching(false);
                      }
                    }}
                    style={[s.lang, activeMode === m && s.langActive, switching && { opacity: 0.6 }]}
                    testID={`profile-mode-${m}`}
                  >
                    <Text style={[s.langTxt, activeMode === m && { color: "#fff" }]}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}

        {!user ? null : isVendor ? (
          // Vendor view — shortcuts to manage business (dashboard is on Home tab)
          <>
            <H3 style={{ marginTop: spacing.lg, marginBottom: spacing.sm }}>{t("vendor_portal")}</H3>
            <Row icon="person-circle" label={t("vp_tile_profile")} onPress={() => router.push("/vendor-portal/profile")} testID="profile-vp-profile" />
            <Row icon="briefcase" label={t("vp_tile_services")} onPress={() => router.push("/vendor-portal/services")} testID="profile-vp-services" />
            <Row icon="images" label={t("vp_tile_gallery")} onPress={() => router.push("/vendor-portal/gallery")} testID="profile-vp-gallery" />
            <Row icon="chatbubbles" label={t("vp_tile_leads")} onPress={() => router.push("/vendor-portal/leads")} testID="profile-vp-leads" />
          </>
        ) : (
          // User view — wedding management shortcuts
          <>
            {user?.role === "admin" ? (
              <>
                <H3 style={{ marginTop: spacing.lg, marginBottom: spacing.sm }}>Admin</H3>
                <Row icon="shield-checkmark" label="Admin Dashboard" onPress={() => router.push("/admin")} testID="profile-admin" />
              </>
            ) : null}
            <H3 style={{ marginTop: spacing.lg, marginBottom: spacing.sm }}>{t("my_wedding")}</H3>
            <Row icon="heart" label={t("setup_wedding")} onPress={() => router.push("/wedding-setup")} testID="profile-wedding" />
            <Row icon="rose" label="Ceremony Details" onPress={() => router.push("/ceremony")} testID="profile-ceremony" />
            <Row icon="sparkles" label="Reception Details" onPress={() => router.push("/reception")} testID="profile-reception" />
            <Row icon="restaurant" label="Seating Plan" onPress={() => router.push("/seating")} testID="profile-seating" />
            <Row icon="time" label="Day Program" onPress={() => router.push("/day-program")} testID="profile-day-program" />
            <Row icon="bookmark" label={t("saved")} onPress={() => router.push("/saved")} testID="profile-saved" />
            <Row icon="sparkles" label={t("ideas")} onPress={() => router.push("/ideas")} testID="profile-ideas" />
            <Row icon="checkbox" label={t("checklist")} onPress={() => router.push("/checklist")} testID="profile-checklist" />
            <Row icon="wallet" label={t("budget")} onPress={() => router.push("/budget")} testID="profile-budget" />
            <Row icon="mail" label={t("invitation")} onPress={() => router.push("/invitation")} testID="profile-invitation" />
            <Row icon="color-palette" label={t("tool_templates")} onPress={() => router.push("/invitation-templates")} testID="profile-templates" />
            {PAYMENTS_ENABLED ? (
              <Row icon="diamond" label={t("tool_invitation_3d")} onPress={() => router.push("/invitation-3d")} testID="profile-inv3d" />
            ) : null}
            <Row icon="images" label={t("gallery")} onPress={() => router.push("/gallery")} testID="profile-gallery" />
            <Row icon="chatbubbles" label={t("my_messages")} onPress={() => router.push("/messages")} testID="profile-messages" badge={unread} />

            <H3 style={{ marginTop: spacing.lg, marginBottom: spacing.sm }}>{t("vendor_section_title")}</H3>
            <Pressable onPress={() => router.push("/become-vendor")} testID="profile-become-vendor">
              <LinearGradient
                colors={colors.gradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={s.becomeVendor}
              >
                <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: "rgba(255,255,255,0.25)", alignItems: "center", justifyContent: "center" }}>
                  <Ionicons name="storefront" size={22} color="#fff" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ color: "#fff", fontWeight: "800", fontSize: 15 }}>{t("become_vendor_title")}</Text>
                  <Text style={{ color: "rgba(255,255,255,0.9)", fontSize: 12, marginTop: 2 }}>{t("become_vendor_sub")}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#fff" />
              </LinearGradient>
            </Pressable>
          </>
        )}

        <H3 style={{ marginTop: spacing.lg, marginBottom: spacing.sm }}>
          {lang === "fr" ? "Aide et informations" : "Help and information"}
        </H3>
        <Row icon="help-circle" label={lang === "fr" ? "Nous contacter" : "Contact us"} onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}`)} testID="profile-contact" />
        <Row icon="lock-closed" label={lang === "fr" ? "Politique de confidentialité" : "Privacy policy"} onPress={() => Linking.openURL(PRIVACY_URL)} testID="profile-privacy" />
        <Row icon="document-text" label={lang === "fr" ? "Conditions d'utilisation" : "Terms of use"} onPress={() => Linking.openURL(TERMS_URL)} testID="profile-terms" />

        {user ? (
          <>
            <View style={{ height: spacing.lg }} />
            <OutlineButton
              testID="profile-logout-btn"
              label={t("logout")}
              onPress={signOut}
              icon={<Ionicons name="log-out" size={18} color={colors.primary} />}
            />
            {!isStaff ? (
              <Pressable onPress={confirmDelete} disabled={deleting} style={s.deleteBtn} testID="profile-delete-account">
                <Text style={[s.deleteTxt, deleting && { opacity: 0.5 }]}>
                  {deleting
                    ? (lang === "fr" ? "Suppression…" : "Deleting…")
                    : (lang === "fr" ? "Supprimer mon compte" : "Delete my account")}
                </Text>
              </Pressable>
            ) : null}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function Row({ icon, label, onPress, testID, badge }: { icon: any; label: string; onPress: () => void; testID: string; badge?: number }) {
  return (
    <Pressable onPress={onPress} testID={testID}>
      <Card style={{ marginBottom: spacing.sm, padding: spacing.md, flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.lightWash, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name={icon} size={20} color={colors.primary} />
        </View>
        <Text style={{ flex: 1, fontSize: 15, fontWeight: "600", color: colors.textHeading }}>{label}</Text>
        {badge && badge > 0 ? (
          <View style={{ minWidth: 22, height: 22, paddingHorizontal: 6, borderRadius: 11, backgroundColor: "#E63946", alignItems: "center", justifyContent: "center" }}>
            <Text style={{ color: "#fff", fontSize: 11, fontWeight: "800" }}>{badge > 9 ? "9+" : badge}</Text>
          </View>
        ) : null}
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </Card>
    </Pressable>
  );
}

const s = StyleSheet.create({
  heroCard: { borderRadius: radii.xl, padding: spacing.lg, alignItems: "center" },
  avatar: {
    width: 84, height: 84, borderRadius: 42, backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: "rgba(255,255,255,0.4)",
  },
  avatarTxt: { color: "#fff", fontSize: 36, fontWeight: "700" },
  name: { color: "#fff", fontSize: 22, fontWeight: "700", marginTop: 12 },
  email: { color: "rgba(255,255,255,0.85)", fontSize: 14, marginTop: 2 },
  lang: {
    flex: 1, padding: 14, borderRadius: radii.md, backgroundColor: "#fff",
    borderWidth: 1, borderColor: colors.borderSubtle, alignItems: "center",
  },
  langActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  langTxt: { fontWeight: "600", color: colors.textBody },
  deleteBtn: { minHeight: 48, marginTop: spacing.sm, alignItems: "center", justifyContent: "center" },
  deleteTxt: { color: "#B91C1C", fontSize: 15, fontWeight: "600" },
  becomeVendor: {
    flexDirection: "row", alignItems: "center", gap: 12,
    padding: spacing.md, borderRadius: radii.xl,
    marginBottom: spacing.sm,
  },
});
