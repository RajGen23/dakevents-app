// Deep-link handler for Emergent Google Auth callback.
//
// On native devices the auth provider redirects the user back to
// `dakevents://auth?session_id=xxx` (or `#session_id=xxx`). If the OS delivers
// that URL to the app before `WebBrowser.openAuthSessionAsync` intercepts it,
// expo-router lands here instead of returning to the login screen. This
// screen extracts the `session_id`, completes the sign-in and forwards the
// user to the main app – preventing the "Unmatched Route" screen.
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Linking from "expo-linking";

import { useAuth } from "@/src/auth";
import { useLang } from "@/src/i18n";
import { colors, spacing } from "@/src/theme";

function extractSessionId(...urls: (string | null | undefined)[]): string | null {
  for (const url of urls) {
    if (!url) continue;
    // Match session_id in either the query string or the URL fragment.
    const m = url.match(/[#?&]session_id=([^&]+)/);
    if (m && m[1]) return decodeURIComponent(m[1]);
  }
  return null;
}

export default function AuthCallback() {
  const params = useLocalSearchParams<{ session_id?: string | string[] }>();
  const { signInGoogle, user } = useAuth();
  const router = useRouter();
  const { t } = useLang();
  const [error, setError] = useState<string | null>(null);
  const attempted = useRef(false);

  useEffect(() => {
    // The AuthGate in _layout will bounce logged-in users into the tabs; make
    // absolutely sure we do the same in case this screen was reached with an
    // already-valid session.
    if (user) {
      router.replace("/(tabs)");
      return;
    }
    if (attempted.current) return;
    attempted.current = true;

    (async () => {
      // 1. Try query params from expo-router.
      let sid: string | null = null;
      const raw = params.session_id;
      if (typeof raw === "string") sid = raw;
      else if (Array.isArray(raw) && raw.length > 0) sid = raw[0];

      // 2. Fall back to parsing the raw initial URL (covers hash fragments
      //    like `dakevents://auth#session_id=xxx`, which expo-router doesn't
      //    surface via useLocalSearchParams).
      if (!sid) {
        try {
          const initial = await Linking.getInitialURL();
          sid = extractSessionId(initial);
        } catch {}
      }

      if (!sid) {
        setError(t("error_generic"));
        setTimeout(() => router.replace("/(auth)/login"), 1200);
        return;
      }

      try {
        await signInGoogle(sid);
        router.replace("/(tabs)");
      } catch (e: any) {
        setError(e?.message || t("error_generic"));
        setTimeout(() => router.replace("/(auth)/login"), 1500);
      }
    })();
  }, [params.session_id, signInGoogle, router, t, user]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.primary} />
      <Text style={styles.text}>
        {error ? error : t("signing_in") || "Connexion en cours…"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg,
    padding: spacing.lg,
  },
  text: {
    marginTop: spacing.md,
    color: colors.textMuted ?? "#6b6b6b",
    fontSize: 15,
    textAlign: "center",
  },
});
