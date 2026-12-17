// Vendor directory — two parent tabs (Venues, Vendors) with full subcategory list.
// Tapping a subcategory navigates back to the vendors tab with a search query
// that surfaces matching vendor profiles.
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { useLang, type Lang } from "@/src/i18n";
import { colors, radii, spacing } from "@/src/theme";
import { H1, H3, Muted } from "@/src/ui";
import { VENDOR_DIRECTORY } from "@/src/vendor-categories";

export default function VendorDirectory() {
  const { t, lang } = useLang();
  const router = useRouter();
  const [active, setActive] = useState<"venues" | "vendors">("venues");

  const parent = VENDOR_DIRECTORY.find((p) => p.key === active)!;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top"]}>
      <View style={{ flexDirection: "row", alignItems: "center", padding: spacing.lg, gap: 12 }}>
        <Pressable onPress={() => router.back()} testID="dir-back">
          <Ionicons name="chevron-back" size={26} color={colors.textHeading} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <H1>{t("vendor_directory")}</H1>
          <Muted>{t("pick_a_category")}</Muted>
        </View>
      </View>

      {/* Parent toggle */}
      <View style={s.parentRow}>
        {VENDOR_DIRECTORY.map((p) => (
          <Pressable
            key={p.key}
            onPress={() => setActive(p.key)}
            style={[s.parentBtn, active === p.key && s.parentBtnActive]}
            testID={`dir-parent-${p.key}`}
          >
            <Ionicons
              name={p.icon as any}
              size={18}
              color={active === p.key ? "#fff" : colors.primary}
            />
            <Text style={[s.parentTxt, active === p.key && { color: "#fff" }]}>
              {(p as any)[lang as Lang]}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 80 }}>
        <H3 style={{ marginBottom: spacing.sm }}>{(parent as any)[lang as Lang]}</H3>
        <View style={s.grid}>
          {parent.subs.map((sub) => (
            <Pressable
              key={sub.key}
              onPress={() => router.push({ pathname: "/vendors", params: { q: sub.q, label: (sub as any)[lang as Lang] } })}
              style={s.tile}
              testID={`dir-sub-${sub.key}`}
            >
              <View style={s.tileIcon}>
                <Ionicons name={sub.icon as any} size={22} color={colors.primary} />
              </View>
              <Text style={s.tileLabel} numberOfLines={2}>
                {(sub as any)[lang as Lang]}
              </Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  parentRow: {
    flexDirection: "row", gap: spacing.sm,
    paddingHorizontal: spacing.lg, marginBottom: spacing.md,
  },
  parentBtn: {
    flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8,
    paddingVertical: 14, borderRadius: radii.lg, backgroundColor: "#fff",
    borderWidth: 1, borderColor: colors.borderSubtle,
  },
  parentBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  parentTxt: { color: colors.textHeading, fontWeight: "700", fontSize: 14 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  tile: {
    width: "31%", padding: spacing.md, borderRadius: radii.lg,
    backgroundColor: "#fff", borderWidth: 1, borderColor: colors.borderSubtle,
    alignItems: "center", minHeight: 110,
  },
  tileIcon: {
    width: 48, height: 48, borderRadius: 24, backgroundColor: colors.lightWash,
    alignItems: "center", justifyContent: "center", marginBottom: 8,
  },
  tileLabel: { fontSize: 12, fontWeight: "600", color: colors.textHeading, textAlign: "center" },
});
