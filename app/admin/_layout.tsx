// Admin dashboard layout — guards non-admin users and renders the
// shared header for every /admin/* screen.
import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { Slot, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { useAuth } from "@/src/auth";
import { luxe } from "@/src/theme";

export default function AdminLayout() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && (!user || (user.role !== "admin" && user.role !== "superadmin"))) {
      // Bounce non-admins back to the home screen.
      router.replace("/(tabs)");
    }
  }, [user, loading, router]);

  if (loading || !user || (user.role !== "admin" && user.role !== "superadmin")) {
    return (
      <View style={s.center}>
        <ActivityIndicator color={luxe.rose} />
        <Text style={{ marginTop: 8, color: luxe.textMuted, fontSize: 12 }}>
          Checking access…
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
