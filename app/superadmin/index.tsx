// Super Admin panel — image management only (login hero + home slideshow).
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { useAuth } from "@/src/auth";
import { luxe, spacing } from "@/src/theme";

export default function SuperAdminHome() {
  const router = useRouter();
  const { user, signOut } = useAuth();

  return (
    <View style={{ flex: 1, paddingHorizontal: spacing.lg }}>
      <View style={s.header}>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>Super Admin</Text>
          <Text style={s.subtitle}>{user?.email}</Text>
        </View>
        <Pressable onPress={signOut} style={s.logoutBtn} testID="superadmin-logout">
          <Ionicons name="log-out-outline" size={20} color={luxe.rose} />
        </Pressable>
      </View>

      <Text style={s.hint}>
        Gérez les images de l’application. Les modifications sont appliquées
        immédiatement sur tous les appareils, sans mise à jour de l’application.
      </Text>

      <Pressable
        onPress={() => router.push("/superadmin/login-image")}
        style={s.card}
        testID="superadmin-login-image"
      >
        <View style={[s.cardIcon, { backgroundColor: luxe.blushWash }]}>
          <Ionicons name="image-outline" size={22} color={luxe.rose} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.cardTitle}>Image de l’écran de connexion</Text>
          <Text style={s.cardSub}>Remplacer, zoomer et repositionner la photo</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={luxe.textMuted} />
      </Pressable>

      <Pressable
        onPress={() => router.push("/superadmin/home-hero")}
        style={s.card}
        testID="superadmin-home-hero"
      >
        <View style={[s.cardIcon, { backgroundColor: "#F3EEE9" }]}>
          <Ionicons name="images-outline" size={22} color={luxe.textHeading} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.cardTitle}>Images d’accueil (diaporama)</Text>
          <Text style={s.cardSub}>Ajouter, supprimer et réordonner les photos du diaporama</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={luxe.textMuted} />
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  title: { fontSize: 24, fontWeight: "800", color: luxe.textHeading, letterSpacing: -0.4 },
  subtitle: { fontSize: 12, color: luxe.textMuted, marginTop: 2 },
  logoutBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: "#fff",
    borderWidth: 1, borderColor: luxe.borderSoft,
    alignItems: "center", justifyContent: "center",
  },
  hint: { fontSize: 12, color: luxe.textMuted, lineHeight: 18, marginBottom: spacing.lg },
  card: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#fff",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: luxe.borderSoft,
    padding: spacing.md,
    marginBottom: spacing.md,
    minHeight: 76,
  },
  cardIcon: {
    width: 46, height: 46, borderRadius: 23,
    alignItems: "center", justifyContent: "center",
  },
  cardTitle: { fontSize: 15, fontWeight: "700", color: luxe.textHeading },
  cardSub: { fontSize: 12, color: luxe.textMuted, marginTop: 2, lineHeight: 16 },
});
