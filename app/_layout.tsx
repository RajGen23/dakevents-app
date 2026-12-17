import { Stack, useRouter, useSegments } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { useIconFonts } from "@/src/hooks/use-icon-fonts";
import { AuthProvider, setLoginRequiredHandler, useAuth } from "@/src/auth";
import { i18n } from "@/src/i18n";
import { colors } from "@/src/theme";

SplashScreen.preventAutoHideAsync();

// Screens a visitor can open without an account. Everything else is personal.
const GUEST_SCREENS = new Set([
  "", "vendor", "vendor-directory", "vendor-map", "marketplace", "offers", "offer", "ideas",
]);
const GUEST_TABS = new Set(["", "index", "vendors", "timeline", "profile"]);

function AuthGate() {
  const { loading, user } = useAuth();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    setLoginRequiredHandler(() => router.push("/(auth)/login"));
    return () => setLoginRequiredHandler(null);
  }, [router]);

  useEffect(() => {
    if (loading) return;
    const parts = segments as string[];
    const guestAllowed =
      parts[0] === "(tabs)" ? GUEST_TABS.has(parts[1] ?? "") : GUEST_SCREENS.has(parts[0] ?? "");
    const inAuth = segments[0] === "(auth)";
    // Allow the deep-link handler at /auth to run even when there is no user
    // yet – it's the screen responsible for actually creating that user.
    const isAuthCallback = segments[0] === "auth";
    const inSuper = segments[0] === "superadmin";
    if (!user && !inAuth && !isAuthCallback && !guestAllowed) {
      router.replace("/(auth)/login");
    } else if (user?.role === "superadmin" && !inSuper) {
      // The super-admin account only sees the image-management panel.
      router.replace("/superadmin");
    } else if (user && inAuth) {
      router.replace("/(tabs)");
    }
  }, [loading, user, segments, router]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", backgroundColor: colors.bg }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }} />;
}

// Shown by expo-router instead of a blank screen when any screen crashes.
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => Promise<void> }) {
  return (
    <View style={errStyles.wrap}>
      <Text style={errStyles.title}>Oups, un problème est survenu</Text>
      <Text style={errStyles.msg}>{error?.message || "Erreur inconnue"}</Text>
      <TouchableOpacity style={errStyles.btn} onPress={retry} testID="error-retry">
        <Text style={errStyles.btnText}>Réessayer</Text>
      </TouchableOpacity>
    </View>
  );
}

const errStyles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: "center", alignItems: "center", padding: 24, backgroundColor: colors.bg },
  title: { fontSize: 20, fontWeight: "700", color: colors.textHeading, marginBottom: 8, textAlign: "center" },
  msg: { fontSize: 14, color: colors.textMuted, textAlign: "center", marginBottom: 24 },
  btn: { backgroundColor: colors.primary, paddingHorizontal: 24, paddingVertical: 14, borderRadius: 12, minHeight: 48 },
  btnText: { color: colors.textInverse, fontWeight: "700", fontSize: 16 },
});

export default function RootLayout() {
  const [loaded, error] = useIconFonts();

  useEffect(() => {
    i18n.init();
    if (loaded || error) SplashScreen.hideAsync();
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <SafeAreaProvider>
      <KeyboardProvider>
        <AuthProvider>
          <AuthGate />
        </AuthProvider>
      </KeyboardProvider>
    </SafeAreaProvider>
  );
}
