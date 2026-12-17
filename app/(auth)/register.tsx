import { useState } from "react";
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";

import { useAuth } from "@/src/auth";
import { useLang } from "@/src/i18n";
import { PRIVACY_URL, TERMS_URL } from "@/src/features";
import { colors, radii, spacing } from "@/src/theme";
import { Field, GradientButton } from "@/src/ui";

export default function Register() {
  const { t, lang } = useLang();
  const { signUpEmail, signInGoogle } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"user" | "vendor">("user");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    setErr(null);
    if (!name.trim() || !email.trim() || password.length < 6) {
      setErr(t("required"));
      return;
    }
    setBusy(true);
    try {
      await signUpEmail(email.trim(), password, name.trim());
      // If user signed up as vendor, route them to onboarding form
      if (role === "vendor") {
        router.replace("/become-vendor" as any);
      }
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
        const m = res.url.match(/[#?&]session_id=([^&]+)/);
        if (m) await signInGoogle(decodeURIComponent(m[1]));
      }
    } catch (e: any) {
      setErr(e.message || t("error_generic"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <LinearGradient
        colors={colors.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={s.headerBg}
      >
        <Pressable onPress={() => router.back()} style={s.back} testID="register-back">
          <Ionicons name="chevron-back" size={26} color="#fff" />
        </Pressable>
        <Text style={s.headerTitle}>{t("register")}</Text>
        <Text style={s.headerSub}>{t("tagline")}</Text>
      </LinearGradient>

      <KeyboardAwareScrollView
        contentContainerStyle={s.form}
        keyboardShouldPersistTaps="handled"
        bottomOffset={24}
        style={{ flex: 1 }}
      >
        {/* Role selector */}
        <View style={s.roleRow}>
          <Pressable
            onPress={() => setRole("user")}
            style={[s.roleCard, role === "user" && s.roleCardActive]}
            testID="register-role-user"
          >
            <Ionicons
              name="heart"
              size={24}
              color={role === "user" ? "#fff" : colors.primary}
            />
            <Text style={[s.roleTxt, role === "user" && { color: "#fff" }]}>
              {t("bv_role_user")}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setRole("vendor")}
            style={[s.roleCard, role === "vendor" && s.roleCardActive]}
            testID="register-role-vendor"
          >
            <Ionicons
              name="storefront"
              size={24}
              color={role === "vendor" ? "#fff" : colors.primary}
            />
            <Text style={[s.roleTxt, role === "vendor" && { color: "#fff" }]}>
              {t("bv_role_vendor")}
            </Text>
          </Pressable>
        </View>

        <Field
          testID="register-name-input"
          placeholder={t("full_name")}
          value={name}
          onChangeText={setName}
        />
        <Field
          testID="register-email-input"
          placeholder={t("email")}
          keyboardType="email-address"
          autoCapitalize="none"
          value={email}
          onChangeText={setEmail}
        />
        <Field
          testID="register-password-input"
          placeholder={t("password")}
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        <Text style={s.legal}>
          {lang === "fr" ? "En créant un compte, vous acceptez les " : "By creating an account, you accept the "}
          <Text style={s.legalLink} onPress={() => Linking.openURL(TERMS_URL)} testID="register-terms">
            {lang === "fr" ? "conditions d'utilisation" : "terms of use"}
          </Text>
          {lang === "fr" ? " et la " : " and the "}
          <Text style={s.legalLink} onPress={() => Linking.openURL(PRIVACY_URL)} testID="register-privacy">
            {lang === "fr" ? "politique de confidentialité" : "privacy policy"}
          </Text>
          .
        </Text>
        {err ? <Text style={s.err} testID="register-error">{err}</Text> : null}
        <GradientButton
          testID="register-submit-btn"
          label={role === "vendor" ? t("bv_submit") : t("register")}
          onPress={submit}
          loading={busy}
        />

        {Platform.OS !== "ios" ? (
        <>
        <View style={s.dividerRow}>
          <View style={s.dividerLine} />
          <Text style={s.dividerTxt}>{lang === "fr" ? "ou" : "or"}</Text>
          <View style={s.dividerLine} />
        </View>

        <Pressable
          testID="register-google-btn"
          onPress={google}
          disabled={busy}
          style={({ pressed }) => [s.googleBtn, pressed && { opacity: 0.85 }]}
        >
          <Image
            source={{ uri: "https://developers.google.com/identity/images/g-logo.png" }}
            style={s.googleLogo}
          />
          <Text style={s.googleTxt}>
            {lang === "fr" ? "S'inscrire avec Google" : "Sign up with Google"}
          </Text>
        </Pressable>
        </>
        ) : null}
        <Pressable
          onPress={() => router.replace("/(auth)/login")}
          style={{ marginTop: spacing.lg, alignItems: "center" }}
          testID="register-go-login"
        >
          <Text style={{ color: colors.textBody, fontSize: 14 }}>
            {t("have_account")}{" "}
            <Text style={{ color: colors.primary, fontWeight: "700" }}>{t("login")}</Text>
          </Text>
        </Pressable>
      </KeyboardAwareScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  headerBg: {
    padding: spacing.lg,
    paddingTop: spacing.xl,
    paddingBottom: spacing.xxl,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  back: { width: 36, height: 36, justifyContent: "center" },
  headerTitle: { color: "#fff", fontSize: 32, fontWeight: "700", marginTop: 8 },
  headerSub: { color: "rgba(255,255,255,0.85)", fontSize: 14, marginTop: 4 },
  form: { padding: spacing.lg, paddingTop: spacing.xl },
  legal: { color: colors.textBody, fontSize: 13, lineHeight: 19, marginBottom: spacing.md },
  legalLink: { color: colors.primary, fontWeight: "700" },
  err: { color: colors.error, marginBottom: spacing.sm, fontSize: 13 },
  roleRow: { flexDirection: "row", gap: 10, marginBottom: spacing.lg },
  roleCard: {
    flex: 1,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: colors.borderSubtle,
    backgroundColor: "#fff",
    alignItems: "center",
    gap: 8,
  },
  roleCardActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  roleTxt: {
    fontSize: 13,
    fontWeight: "700",
    color: colors.textBody,
    textAlign: "center",
  },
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
