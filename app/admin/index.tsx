// Admin Dashboard — analytics overview with stat cards + quick links.
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useRouter } from "expo-router";

import { apiFetch, useAuth } from "@/src/auth";
import { luxe, spacing } from "@/src/theme";
import { AdminHeader } from "@/src/admin/AdminHeader";

type Stats = {
  total_vendors: number;
  active_vendors: number;
  pending_approvals: number;
  featured_vendors: number;
  premium_vendors: number;
  total_categories: number;
  total_services: number;
  total_products: number;
  total_users: number;
  total_events: number;
  total_reviews: number;
  total_tickets: number;
  ticket_revenue: number;
};

const STAT_CARDS: { key: keyof Stats; label: string; icon: any; color: string }[] = [
  { key: "total_vendors", label: "Total Vendors", icon: "storefront", color: "#D6577A" },
  { key: "active_vendors", label: "Active Vendors", icon: "checkmark-circle", color: "#22C55E" },
  { key: "pending_approvals", label: "Pending Approvals", icon: "hourglass", color: "#F59E0B" },
  { key: "featured_vendors", label: "Featured", icon: "star", color: "#D9B68E" },
  { key: "premium_vendors", label: "Premium", icon: "diamond", color: "#7C3AED" },
  { key: "total_categories", label: "Categories", icon: "grid", color: "#0EA5E9" },
  { key: "total_services", label: "Services", icon: "options", color: "#EC4899" },
  { key: "total_products", label: "Products", icon: "cube", color: "#14B8A6" },
  { key: "total_users", label: "Users", icon: "people", color: "#6366F1" },
  { key: "total_events", label: "Events", icon: "calendar", color: "#9d2e4f" },
  { key: "total_tickets", label: "Tickets", icon: "ticket", color: "#F97316" },
  { key: "total_reviews", label: "Reviews", icon: "star-half", color: "#FACC15" },
];

export default function AdminDashboard() {
  const router = useRouter();
  const { user } = useAuth();
  const [stats, setStats] = useState<Stats | null>(null);
  const [busy, setBusy] = useState(true);
  const [refresh, setRefresh] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await apiFetch<Stats>("/admin/stats");
      setStats(r);
    } finally {
      setBusy(false);
      setRefresh(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (busy && !stats) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={luxe.rose} />
      </View>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={{ paddingBottom: 40 }}
      refreshControl={<RefreshControl tintColor={luxe.rose} refreshing={refresh} onRefresh={() => { setRefresh(true); load(); }} />}
    >
      <AdminHeader
        title="Admin"
        subtitle={user ? `Logged in as ${user.email}` : "Dashboard"}
      />

      {/* stat grid */}
      <View style={s.statsGrid}>
        {STAT_CARDS.map((c) => (
          <View key={c.key} style={s.statCard}>
            <View style={[s.statIconWrap, { backgroundColor: c.color + "22" }]}>
              <Ionicons name={c.icon} size={18} color={c.color} />
            </View>
            <Text style={s.statNum}>{stats?.[c.key] ?? 0}</Text>
            <Text style={s.statLabel}>{c.label}</Text>
          </View>
        ))}
      </View>

      <Text style={s.sectionTitle}>Manage</Text>
      <View style={{ paddingHorizontal: spacing.lg, gap: 10 }}>
        <NavRow
          icon="grid"
          title="Categories"
          subtitle={`${stats?.total_categories ?? 0} categories • manage images & order`}
          onPress={() => router.push("/admin/categories")}
        />
        <NavRow
          icon="storefront"
          title="Vendors"
          subtitle={`${stats?.total_vendors ?? 0} vendors • search, edit, services & products`}
          onPress={() => router.push("/admin/vendors")}
        />
        <NavRow
          icon="calendar"
          title="Events"
          subtitle={`${stats?.total_events ?? 0} events • create, edit, hide tickets`}
          onPress={() => router.push("/admin/events")}
        />
        <NavRow
          icon="ticket"
          title="Tickets"
          subtitle={`${stats?.total_tickets ?? 0} reservations • ${(stats?.ticket_revenue ?? 0).toLocaleString()} F CFA revenue`}
          onPress={() => router.push("/admin/tickets")}
        />
        <NavRow
          icon="people"
          title="Users"
          subtitle={`${stats?.total_users ?? 0} users • change role, block, delete`}
          onPress={() => router.push("/admin/users")}
        />
        <NavRow
          icon="star-half"
          title="Reviews"
          subtitle={`${stats?.total_reviews ?? 0} reviews • moderate & remove`}
          onPress={() => router.push("/admin/reviews")}
        />
        <NavRow
          icon="flag"
          title="Reports"
          subtitle="Contenus signalés par les utilisateurs"
          onPress={() => router.push("/admin/reports" as any)}
        />
        <NavRow
          icon="chatbubbles"
          title="Conversations"
          subtitle="Moderate user ↔ vendor chats"
          onPress={() => router.push("/admin/conversations")}
        />
        <NavRow
          icon="mail"
          title="Invitation Templates"
          subtitle="Create custom designs • hide builtins"
          onPress={() => router.push("/admin/templates")}
        />
        <NavRow
          icon="megaphone"
          title="Promo Carousel"
          subtitle="Bannières auto du haut de l'accueil"
          onPress={() => router.push("/admin/promo-banners")}
        />
        <NavRow
          icon="images"
          title="Bottom Promo Banner"
          subtitle="Grande bannière sponsorisée en bas d'accueil"
          onPress={() => router.push("/admin/bottom-promo")}
        />
        <NavRow
          icon="pricetags"
          title="Offers & Promotions"
          subtitle="Créer, modifier, supprimer les offres du site"
          onPress={() => router.push("/admin/offers")}
        />
        <NavRow
          icon="settings"
          title="App Settings"
          subtitle="WhatsApp support · slogan · email de contact"
          onPress={() => router.push("/admin/app-config")}
        />
        <NavRow
          icon="image"
          title="Login Screen Image"
          subtitle="Replace the hero photo • zoom & reposition"
          onPress={() => router.push("/admin/login-image")}
        />
        <NavRow
          icon="cloud-download"
          title="Import from WordPress"
          subtitle="Sync vendors from a Dokan-powered WP site"
          onPress={() => router.push("/admin/wp-import")}
        />
        <NavRow
          icon="add-circle"
          title="Add New Vendor"
          subtitle="Create a vendor profile with full details"
          onPress={() => router.push("/admin/vendor/new")}
          accent
        />
      </View>
    </ScrollView>
  );
}

function NavRow({ icon, title, subtitle, onPress, accent }: {
  icon: any; title: string; subtitle: string; onPress: () => void; accent?: boolean;
}) {
  return (
    <Pressable onPress={onPress} style={[s.navRow, accent && { backgroundColor: luxe.rose }]}>
      <View style={[s.navIcon, accent && { backgroundColor: "rgba(255,255,255,0.2)" }]}>
        <Ionicons name={icon} size={20} color={accent ? "#fff" : luxe.rose} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[s.navTitle, accent && { color: "#fff" }]}>{title}</Text>
        <Text style={[s.navSub, accent && { color: "rgba(255,255,255,0.85)" }]}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={accent ? "#fff" : luxe.textMuted} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  statsGrid: {
    paddingHorizontal: spacing.lg,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 10,
  },
  statCard: {
    width: "31.5%",
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: luxe.borderSoft,
  },
  statIconWrap: {
    width: 32, height: 32, borderRadius: 10,
    alignItems: "center", justifyContent: "center",
    marginBottom: 8,
  },
  statNum: { fontSize: 20, fontWeight: "800", color: luxe.textHeading },
  statLabel: { fontSize: 10, color: luxe.textMuted, marginTop: 2, fontWeight: "600" },
  sectionTitle: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
    fontSize: 16, fontWeight: "700", color: luxe.textHeading,
  },
  navRow: {
    flexDirection: "row", alignItems: "center",
    backgroundColor: "#fff", borderRadius: 16,
    padding: 14, gap: 12,
    borderWidth: 1, borderColor: luxe.borderSoft,
  },
  navIcon: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: luxe.blushWash,
    alignItems: "center", justifyContent: "center",
  },
  navTitle: { fontSize: 14, fontWeight: "700", color: luxe.textHeading },
  navSub: { fontSize: 11, color: luxe.textMuted, marginTop: 2 },
});
