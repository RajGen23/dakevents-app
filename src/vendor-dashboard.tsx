// Reusable Vendor Dashboard view — used as the vendor's Home tab and
// as the destination of the `/vendor-portal` route from the User profile menu.
import { useCallback, useEffect, useState } from "react";
import { Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";

import { apiFetch, useAuth } from "@/src/auth";
import { useLang } from "@/src/i18n";
import { colors, LOGO_LOCAL, radii, spacing } from "@/src/theme";
import { Card, H1, H3, Muted } from "@/src/ui";

type VendorPortalData = {
  vendor: any | null;
  leads: any[];
  stats: { leads: number; pending: number; accepted: number; views: number; earnings: number };
};

export function VendorDashboardView({ showHeader = true }: { showHeader?: boolean }) {
  const { t } = useLang();
  const { user } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<VendorPortalData | null>(null);
  const [refresh, setRefresh] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await apiFetch<VendorPortalData>("/vendor-portal/leads");
      setData(r);
    } catch {
      // keep last data
    } finally {
      setRefresh(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const v = data?.vendor;
  const stats = data?.stats || { leads: 0, pending: 0, accepted: 0, views: 0, earnings: 0 };

  return (
    <ScrollView
      contentContainerStyle={{ padding: spacing.lg, paddingBottom: spacing.xxl }}
      refreshControl={<RefreshControl refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} />}
    >
      {showHeader ? (
        <View style={s.headerRow}>
          <Image source={LOGO_LOCAL} style={s.headerLogo} resizeMode="contain" testID="vendor-home-logo" />
          <Pressable onPress={() => router.push("/profile")} style={s.avatar} testID="vendor-home-avatar">
            {user?.picture ? (
              <Image source={{ uri: user.picture }} style={s.avatarImg} />
            ) : (
              <Text style={s.avatarTxt}>{(user?.name || "V")[0].toUpperCase()}</Text>
            )}
          </Pressable>
        </View>
      ) : null}

      {!v ? (
        <Card>
          <Muted>{t("vp_no_profile")}</Muted>
        </Card>
      ) : (
        <>
          <LinearGradient
            colors={colors.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={s.hero}
            testID="vendor-hero"
          >
            {v.cover ? <Image source={{ uri: v.cover }} style={[StyleSheet.absoluteFillObject, { opacity: 0.35 }]} /> : null}
            <View style={s.heroRow}>
              {v.logo ? (
                <Image source={{ uri: v.logo }} style={s.heroLogo} />
              ) : (
                <View style={[s.heroLogo, { backgroundColor: "rgba(255,255,255,0.25)", alignItems: "center", justifyContent: "center" }]}>
                  <Ionicons name="briefcase" size={26} color="#fff" />
                </View>
              )}
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={s.hName} numberOfLines={1}>{v.name}</Text>
                {v.slogan ? <Text style={s.hSlogan} numberOfLines={2}>{v.slogan}</Text> : null}
              </View>
            </View>
          </LinearGradient>

          {/* Stats grid */}
          <View style={s.statGrid}>
            <Stat icon="mail" label={t("vp_stat_requests")} value={stats.leads} color={colors.primary} />
            <Stat icon="time" label={t("vp_stat_pending")} value={stats.pending} color={colors.gold} />
            <Stat icon="checkmark-circle" label={t("vp_stat_accepted")} value={stats.accepted} color={colors.success} />
            <Stat icon="eye" label={t("vp_stat_views")} value={stats.views} color={colors.pink} />
            <Stat icon="cash" label={t("vp_stat_earnings")} value={Math.round(stats.earnings).toLocaleString()} color={colors.primary} wide />
          </View>

          <H3 style={{ marginTop: spacing.lg, marginBottom: spacing.sm }}>{t("vp_manage_activity")}</H3>
          <Tile icon="person-circle" label={t("vp_tile_profile")} sub={t("vp_tile_profile_sub")} onPress={() => router.push("/vendor-portal/profile")} testID="vp-tile-profile" />
          <Tile icon="briefcase" label={t("vp_tile_services")} sub={t("vp_tile_services_sub")} onPress={() => router.push("/vendor-portal/services")} testID="vp-tile-services" />
          <Tile icon="images" label={t("vp_tile_gallery")} sub={t("vp_tile_gallery_sub")} onPress={() => router.push("/vendor-portal/gallery")} testID="vp-tile-gallery" />
          <Tile
            icon="chatbubbles"
            label={t("vp_tile_leads")}
            sub={t("vp_tile_leads_sub").replace("{n}", String(stats.pending))}
            onPress={() => router.push("/vendor-portal/leads")}
            testID="vp-tile-leads"
          />

          {/* Latest pending leads preview */}
          {(data?.leads || []).filter((l) => (l.status || "new") === "new").slice(0, 3).length > 0 ? (
            <>
              <H3 style={{ marginTop: spacing.lg, marginBottom: spacing.sm }}>{t("vp_recent_inquiries")}</H3>
              {(data?.leads || []).filter((l) => (l.status || "new") === "new").slice(0, 3).map((l) => (
                <Pressable key={l.lead_id} onPress={() => router.push("/vendor-portal/leads")} testID={`vp-recent-${l.lead_id}`}>
                  <Card style={{ marginBottom: spacing.sm }}>
                    <Text style={{ fontSize: 15, fontWeight: "700", color: colors.textHeading }} numberOfLines={1}>{l.user_name}</Text>
                    <Muted style={{ marginTop: 2 }}>{l.user_email}</Muted>
                    <Text style={{ marginTop: 6, color: colors.textBody }} numberOfLines={2}>{l.message}</Text>
                  </Card>
                </Pressable>
              ))}
            </>
          ) : null}
        </>
      )}
    </ScrollView>
  );
}

function Stat({ icon, label, value, color, wide }: any) {
  return (
    <View style={[s.stat, wide && { width: "100%" }]}>
      <View style={[s.statIcon, { backgroundColor: `${color}22` }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <Text style={s.statValue}>{value}</Text>
      <Muted>{label}</Muted>
    </View>
  );
}

function Tile({ icon, label, sub, onPress, testID }: any) {
  return (
    <Pressable onPress={onPress} testID={testID}>
      <Card style={{ marginBottom: spacing.sm, flexDirection: "row", alignItems: "center", gap: 12 }}>
        <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.lightWash, alignItems: "center", justifyContent: "center" }}>
          <Ionicons name={icon} size={22} color={colors.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 15, fontWeight: "700", color: colors.textHeading }}>{label}</Text>
          <Muted>{sub}</Muted>
        </View>
        <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
      </Card>
    </Pressable>
  );
}

const s = StyleSheet.create({
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: spacing.md },
  headerLogo: { width: 140, height: 40 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.lightWash, alignItems: "center", justifyContent: "center" },
  avatarImg: { width: 44, height: 44, borderRadius: 22 },
  avatarTxt: { color: colors.primary, fontSize: 18, fontWeight: "700" },
  hero: { borderRadius: radii.xl, padding: spacing.lg, overflow: "hidden", marginBottom: spacing.md },
  heroRow: { flexDirection: "row", alignItems: "center", gap: 14 },
  heroLogo: { width: 56, height: 56, borderRadius: 28, backgroundColor: "#fff" },
  hName: { color: "#fff", fontSize: 22, fontWeight: "700" },
  hSlogan: { color: "rgba(255,255,255,0.85)", fontSize: 13, marginTop: 4 },
  statGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  stat: { width: "48%", backgroundColor: "#fff", borderRadius: radii.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.borderSubtle, gap: 6 },
  statIcon: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  statValue: { fontSize: 20, fontWeight: "700", color: colors.textHeading },
});
