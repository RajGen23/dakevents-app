import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Platform, Text } from "react-native";

import { colors, luxe } from "@/src/theme";
import { useLang } from "@/src/i18n";
import { useAuth } from "@/src/auth";

/** One-line tab label: long FR words like "Réservations" shrink slightly
 *  instead of breaking in the middle of the word. */
function tabLabel(label: string, color: string) {
  return (
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      minimumFontScale={0.8}
      allowFontScaling={false}
      style={{
        fontSize: 10,
        fontWeight: "600",
        color,
        textAlign: "center",
        marginTop: -1,
        letterSpacing: -0.2,
        lineHeight: 12,
      }}
    >
      {label}
    </Text>
  );
}

export default function TabsLayout() {
  const { t } = useLang();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const isVendor = (user?.active_mode ?? user?.role) === "vendor";

  // Base footprint plus the device's bottom inset so the tab bar never sits
  // beneath the Android gesture pill / 3-button nav bar.
  // Slightly taller than default to allow 2-line French labels to render.
  const basePadBottom = Platform.OS === "android" ? 8 : 4;
  const baseHeight = Platform.OS === "android" ? 70 : 74;

  // Users see the luxe palette; vendors keep the legacy theme.
  const activeColor = isVendor ? colors.primary : luxe.rose;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: activeColor,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontSize: 11, fontWeight: "600" },
        tabBarItemStyle: { paddingVertical: 4, paddingHorizontal: 2 },
        tabBarStyle: {
          backgroundColor: "#fff",
          borderTopColor: colors.borderSubtle,
          paddingTop: 6,
          paddingBottom: basePadBottom + insets.bottom,
          height: baseHeight + insets.bottom,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          tabBarLabel: ({ color }) => tabLabel(t("home"), color),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name={isVendor ? "briefcase" : "home"} size={size} color={color} />
          ),
          tabBarTestID: "tab-home",
        }}
      />
      {/* Guests still exists for routing/back-compat but is hidden from the tab bar */}
      <Tabs.Screen
        name="guests"
        options={{
          tabBarLabel: ({ color }) => tabLabel(t("guests"), color),
          tabBarIcon: ({ color, size }) => <Ionicons name="people" size={size} color={color} />,
          tabBarTestID: "tab-guests",
          href: null,
        }}
      />
      <Tabs.Screen
        name="vendors"
        options={{
          tabBarLabel: ({ color }) => tabLabel(t("vendors"), color),
          tabBarIcon: ({ color, size }) => <Ionicons name="business" size={size} color={color} />,
          tabBarTestID: "tab-venues",
          href: isVendor ? null : "/vendors",
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          tabBarLabel: ({ color }) => tabLabel(t("tab_bookings"), color),
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="calendar-outline" size={size} color={color} />
          ),
          tabBarTestID: "tab-bookings",
          href: isVendor ? null : "/bookings",
        }}
      />
      <Tabs.Screen
        name="timeline"
        options={{
          tabBarLabel: ({ color }) => tabLabel(isVendor ? t("timeline") : t("tab_events"), color),
          tabBarIcon: ({ color, size }) => <Ionicons name="sparkles-outline" size={size} color={color} />,
          tabBarTestID: "tab-events",
          href: isVendor ? null : "/timeline",
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          tabBarLabel: ({ color }) => tabLabel(t("profile"), color),
          tabBarIcon: ({ color, size }) => <Ionicons name="person-circle-outline" size={size} color={color} />,
          tabBarTestID: "tab-profile",
        }}
      />
    </Tabs>
  );
}
