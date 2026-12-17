import { useCallback, useEffect, useState } from "react";
import {
  AppState,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useFocusEffect, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { apiFetch, useAuth } from "@/src/auth";
import { useLang } from "@/src/i18n";
import { colors, LOGO_LOCAL, radii, spacing } from "@/src/theme";
import { Field, GradientButton } from "@/src/ui";

const HERO = require("../../assets/images/login-hero.jpg");

export default function Login() {
  const { t, lang, setLang } = useLang();
  const { signInEmail, signInGoogle } = useAuth();
  const router = useRouter();
  const { height: winH, width: winW } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Hero photo takes 40% of screen height, but the form card is pushed up so
  // it starts at 30% and overlaps the last 10% of the image → the picture
  // continues seamlessly behind the rounded top of the card (no blank gap).
  const heroH = Math.round(winH * 0.4);
  const overlap = Math.round(winH * 0.1);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  // Admin-managed hero image settings (custom photo + zoom / position),
  // configured from Admin → Login Screen Image. Falls back to the bundled
  // photo when nothing has been customised.
  const [heroCfg, setHeroCfg] = useState<{
    image_base64: string | null;
    zoom: number;
    offset_x: number;
    offset_y: number;
  } | null>(null);

  useEffect(() => {
    let alive = true;
    // Cache-buster ensures we never receive a stale response from the
    // ingress / mobile HTTP cache when the admin has just uploaded a new
    // hero image.
    const load = () => {
      apiFetch(`/settings/login-hero?t=${Date.now()}`)
        .then((r) => { if (alive) setHeroCfg(r); })
        .catch(() => {});
    };
    load();
    // Re-fetch every time the app is brought back to the foreground so a
    // freshly-uploaded hero shows up without needing a full restart.
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") load();
    });
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);

  // Re-fetch whenever the Login screen regains focus (e.g. user tapped
  // "Sign out" from within the app and returned here).
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      apiFetch(`/settings/login-hero?t=${Date.now()}`)
        .then((r) => { if (alive) setHeroCfg(r); })
        .catch(() => {});
      return () => { alive = false; };
    }, []),
  );

  const submit = async () => {
    setErr(null);
    setBusy(true);
    try {
      await signInEmail(email.trim(), password);
    } catch (e: any) {
      setErr(e.message || t("error_generic"));
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setErr(null);
    setBusy(true);
    try {
      const redirectUrl =
        Platform.OS === "web"
          ? `${(globalThis as any)?.window?.location?.origin || ""}/`
          : Linking.createURL("auth");
      const authUrl = `https://auth.emergentagent.com/?redirect=${encodeURIComponent(redirectUrl)}`;
      if (Platform.OS === "web") {
        (globalThis as any).window.location.href = authUrl;
        return;
      }
      const res = await WebBrowser.openAuthSessionAsync(authUrl, redirectUrl);
      if (res.type === "success" && res.url) {
        const u = res.url;
        // session_id may be in hash or query
        const m = u.match(/[#?&]session_id=([^&]+)/);
        if (m) await signInGoogle(decodeURIComponent(m[1]));
      }
    } catch (e: any) {
      setErr(e.message || t("error_generic"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["bottom"]}>
      <KeyboardAwareScrollView
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        bottomOffset={24}
        style={{ flex: 1 }}
      >
          <View style={[s.heroWrap, { height: heroH }]}>
            {/* Anchored to the top so faces are never cropped out; the admin
                can override the photo and its zoom/position from the admin
                dashboard (Login Screen Image). */}
            <Image
              source={
                heroCfg?.image_base64
                  ? { uri: `data:image/jpeg;base64,${heroCfg.image_base64}` }
                  : HERO
              }
              style={[
                heroCfg?.image_base64 ? StyleSheet.absoluteFill : s.heroImg,
                {
                  transform: [
                    { translateX: ((heroCfg?.offset_x ?? 0) / 100) * winW },
                    { translateY: ((heroCfg?.offset_y ?? 0) / 100) * heroH },
                    { scale: heroCfg?.zoom ?? 1 },
                  ],
                },
              ]}
              resizeMode="cover"
            />
            <Pressable
              onPress={() => setLang(lang === "fr" ? "en" : "fr")}
              style={[s.langPill, { position: "absolute", top: insets.top + spacing.md, right: spacing.md }]}
              testID="login-lang-toggle"
            >
              <Text style={s.langText}>{lang === "fr" ? "FR · EN" : "EN · FR"}</Text>
            </Pressable>
          </View>

          <View style={[s.form, { marginTop: -overlap }]}>
            <Image
              source={LOGO_LOCAL}
              style={s.logo}
              resizeMode="contain"
              testID="login-logo"
            />
            <Text style={s.title}>{t("login")}</Text>
            <Field
              testID="login-email-input"
              placeholder={t("email")}
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />
            <Field
              testID="login-password-input"
              placeholder={t("password")}
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />
            {err ? <Text style={s.error} testID="login-error">{err}</Text> : null}
            <GradientButton
              testID="login-submit-btn"
              label={t("login")}
              onPress={submit}
              loading={busy}
            />

            {/* Google sign-in is Android/web only: Apple requires an equivalent
                "Sign in with Apple" next to it on iOS (guideline 4.8). */}
            {Platform.OS !== "ios" ? (
            <>
            <View style={s.dividerRow}>
              <View style={s.dividerLine} />
              <Text style={s.dividerTxt}>{lang === "fr" ? "ou" : "or"}</Text>
              <View style={s.dividerLine} />
            </View>

            <Pressable
              testID="login-google-btn"
              onPress={google}
              disabled={busy}
              style={({ pressed }) => [s.googleBtn, pressed && { opacity: 0.85 }]}
            >
              <Image
                source={{
                  uri: "https://developers.google.com/identity/images/g-logo.png",
                }}
                style={s.googleLogo}
              />
              <Text style={s.googleTxt}>
                {lang === "fr" ? "Continuer avec Google" : "Continue with Google"}
              </Text>
            </Pressable>
            </>
            ) : null}
            <Pressable
              onPress={() => router.replace("/(tabs)")}
              style={{ marginTop: spacing.lg, minHeight: 44, alignItems: "center", justifyContent: "center" }}
              testID="login-browse-guest"
            >
              <Text style={{ color: colors.primary, fontSize: 15, fontWeight: "700" }}>
                {lang === "fr" ? "Découvrir sans compte" : "Browse without an account"}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => router.push("/(auth)/register")}
              style={{ marginTop: spacing.sm, minHeight: 44, alignItems: "center", justifyContent: "center" }}
              testID="login-go-register"
            >
              <Text style={s.switchText}>
                {t("no_account")} <Text style={{ color: colors.primary, fontWeight: "700" }}>{t("register")}</Text>
              </Text>
            </Pressable>
          </View>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  heroWrap: {
    width: "100%",
    backgroundColor: "#efe6df",
    overflow: "hidden",
  },
  heroImg: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    // login-hero.jpg is 1814x2000 → keep its ratio, anchored at the top
    aspectRatio: 1814 / 2000,
    minHeight: "100%",
  },
  langPill: {
    backgroundColor: "rgba(255,255,255,0.18)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
  },
  langText: { color: "#fff", fontWeight: "600", fontSize: 12 },
  form: {
    padding: spacing.lg,
    paddingTop: spacing.xl + 8,
    backgroundColor: colors.bg,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
  },
  logo: { width: 200, height: 72, alignSelf: "center", marginBottom: spacing.md },
  title: { fontSize: 26, fontWeight: "700", color: colors.textHeading, marginBottom: spacing.lg },
  error: { color: colors.error, marginBottom: spacing.sm, fontSize: 13 },
  switchText: { color: colors.textBody, fontSize: 14 },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: spacing.lg,
    marginBottom: spacing.md,
    gap: 10,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.borderSubtle },
  dividerTxt: { color: colors.textMuted, fontSize: 12, fontWeight: "600", textTransform: "uppercase" },
  googleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    height: 48,
    borderRadius: radii.pill,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  googleLogo: { width: 20, height: 20 },
  googleTxt: { color: colors.textHeading, fontSize: 15, fontWeight: "700" },
});
