// Shared header for every admin screen. Provides a back button (or menu
// when on /admin), the page title, and a logout action.
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, usePathname } from "expo-router";

import { useAuth } from "@/src/auth";
import { luxe, spacing } from "@/src/theme";

export function AdminHeader({ title, subtitle, right }: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { signOut } = useAuth();
  const isRoot = pathname === "/admin" || pathname === "/admin/";

  return (
    <View style={s.wrap}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <Pressable
          onPress={() => (isRoot ? router.push("/(tabs)") : router.back())}
          style={s.iconBtn}
          testID="admin-back"
        >
          <Ionicons
            name={isRoot ? "close" : "chevron-back"}
            size={20}
            color={luxe.textHeading}
          />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>{title}</Text>
          {subtitle ? <Text style={s.subtitle}>{subtitle}</Text> : null}
        </View>
        {right}
        {isRoot ? (
          <Pressable onPress={signOut} style={s.iconBtn} testID="admin-logout">
            <Ionicons name="log-out-outline" size={20} color={luxe.rose} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  iconBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: "#fff",
    borderWidth: 1, borderColor: luxe.borderSoft,
    alignItems: "center", justifyContent: "center",
  },
  title: { fontSize: 22, fontWeight: "700", color: luxe.textHeading, letterSpacing: -0.4 },
  subtitle: { fontSize: 12, color: luxe.textMuted, marginTop: 2 },
});
