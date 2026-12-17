// Super Admin layout — guards access to the in-app image-management panel.
// Only the dedicated superadmin account (and full admins) can enter.
import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Slot, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "@/src/auth";
import { luxe } from "@/src/theme";

const allowed = (role?: string) => role === "superadmin" || role === "admin";

export default function SuperAdminLayout() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && (!user || !allowed(user.role))) {
      router.replace("/(tabs)");
    }
  }, [user, loading, router]);

  if (loading || !user || !allowed(user.role)) {
    return (
      <View style={s.center}>
        <ActivityIndicator color={luxe.rose} />
        <Text style={{ marginTop: 8, color: luxe.textMuted, fontSize: 12 }}>
          Vérification de l’accès…
        </Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: luxe.bg }} edges={["top"]}>
      <Slot />
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: luxe.bg },
});
