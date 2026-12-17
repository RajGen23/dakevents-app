// Vendor Portal entry. For vendor accounts the same content also lives on the
// Home tab — this route stays for direct navigation and back-compat.
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { useLang } from "@/src/i18n";
import { colors, spacing } from "@/src/theme";
import { H1 } from "@/src/ui";
import { VendorDashboardView } from "@/src/vendor-dashboard";

export default function VendorPortal() {
  const { t } = useLang();
  const router = useRouter();

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top"]}>
      <View style={{ flexDirection: "row", alignItems: "center", padding: spacing.lg, gap: 12 }}>
        <Pressable onPress={() => router.back()} testID="vp-back">
          <Ionicons name="chevron-back" size={26} color={colors.textHeading} />
        </Pressable>
        <H1>{t("vendor_portal")}</H1>
      </View>
      <VendorDashboardView showHeader={false} />
    </SafeAreaView>
  );
}
