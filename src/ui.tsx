// Reusable UI primitives for DakEvents.
import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextProps,
  View,
  ViewProps,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { colors, radii, shadows, spacing } from "@/src/theme";

export function GradientButton({
  label,
  onPress,
  testID,
  loading,
  disabled,
  icon,
  style,
}: {
  label: string;
  onPress: () => void;
  testID?: string;
  loading?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
  style?: any;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      testID={testID}
      style={[{ opacity: disabled ? 0.5 : 1 }, style]}
    >
      <LinearGradient
        colors={colors.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={ui.gradientBtn}
      >
        {icon}
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={ui.gradientBtnText}>{label}</Text>
        )}
      </LinearGradient>
    </Pressable>
  );
}

export function OutlineButton({
  label,
  onPress,
  testID,
  icon,
  style,
}: {
  label: string;
  onPress: () => void;
  testID?: string;
  icon?: React.ReactNode;
  style?: any;
}) {
  return (
    <Pressable onPress={onPress} testID={testID} style={[ui.outlineBtn, style]}>
      {icon}
      <Text style={ui.outlineBtnText}>{label}</Text>
    </Pressable>
  );
}

export function Card({ style, children, ...rest }: ViewProps) {
  return (
    <View style={[ui.card, style]} {...rest}>
      {children}
    </View>
  );
}

export function H1({ style, children, ...rest }: TextProps) {
  return (
    <Text style={[ui.h1, style]} {...rest}>
      {children}
    </Text>
  );
}

export function H2({ style, children, ...rest }: TextProps) {
  return (
    <Text style={[ui.h2, style]} {...rest}>
      {children}
    </Text>
  );
}

export function H3({ style, children, ...rest }: TextProps) {
  return (
    <Text style={[ui.h3, style]} {...rest}>
      {children}
    </Text>
  );
}

export function Muted({ style, children, ...rest }: TextProps) {
  return (
    <Text style={[ui.muted, style]} {...rest}>
      {children}
    </Text>
  );
}

export function Label({ style, children, ...rest }: TextProps) {
  return (
    <Text style={[ui.label, style]} {...rest}>
      {children}
    </Text>
  );
}

export function Field({
  label,
  ...rest
}: TextInputProps & { label?: string }) {
  return (
    <View style={{ marginBottom: spacing.md }}>
      {label ? <Text style={ui.fieldLabel}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.textMuted}
        style={ui.input}
        {...rest}
      />
    </View>
  );
}

export function Badge({
  label,
  color,
  testID,
}: {
  label: string;
  color?: string;
  testID?: string;
}) {
  return (
    <View
      testID={testID}
      style={[ui.badge, { backgroundColor: color || colors.lightWash }]}
    >
      <Text style={[ui.badgeText, { color: color ? "#fff" : colors.primary }]}>
        {label}
      </Text>
    </View>
  );
}

export const ui = StyleSheet.create({
  gradientBtn: {
    borderRadius: radii.pill,
    paddingVertical: 16,
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
    ...shadows.button,
  },
  gradientBtnText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  outlineBtn: {
    borderRadius: radii.pill,
    paddingVertical: 14,
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.borderActive,
  },
  outlineBtnText: { color: colors.primary, fontSize: 16, fontWeight: "600" },
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    ...shadows.card,
  },
  h1: { fontSize: 32, fontWeight: "700", color: colors.textHeading, letterSpacing: -0.5 },
  h2: { fontSize: 24, fontWeight: "700", color: colors.textHeading, letterSpacing: -0.3 },
  h3: { fontSize: 18, fontWeight: "600", color: colors.textHeading },
  muted: { fontSize: 14, color: colors.textMuted },
  label: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1.2,
    textTransform: "uppercase",
    color: colors.primary,
  },
  fieldLabel: {
    fontSize: 13,
    color: colors.textBody,
    marginBottom: 6,
    fontWeight: "600",
  },
  input: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    borderRadius: radii.md,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 15,
    color: colors.textHeading,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radii.pill,
    alignSelf: "flex-start",
  },
  badgeText: { fontSize: 11, fontWeight: "700", letterSpacing: 0.4 },
  // Reusable screen header (responsive, never wraps title)
  screenHeader: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
    gap: 10,
  },
  screenHeaderBack: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    alignItems: "center",
    justifyContent: "center",
  },
  screenHeaderTitle: {
    fontSize: 22,
    fontWeight: "700",
    color: colors.textHeading,
    letterSpacing: -0.4,
  },
  screenHeaderSub: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  screenHeaderActionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    height: 36,
    borderRadius: 999,
  },
  screenHeaderActionTxt: { color: "#fff", fontSize: 11, fontWeight: "700" },
});

// ScreenHeader — guarantees title never wraps and actions stay aligned.
export function ScreenHeader({
  title,
  subtitle,
  onBack,
  actions,
  testID,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  actions?: React.ReactNode;
  testID?: string;
}) {
  return (
    <View style={ui.screenHeader} testID={testID}>
      {onBack ? (
        <Pressable onPress={onBack} style={ui.screenHeaderBack} hitSlop={6}>
          <Ionicons name="chevron-back" size={20} color={colors.textHeading} />
        </Pressable>
      ) : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        {/* Two lines rather than "Programme du…" next to several buttons. */}
        <Text style={ui.screenHeaderTitle} numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={ui.screenHeaderSub} numberOfLines={1}>{subtitle}</Text>
        ) : null}
      </View>
      {actions ? (
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 0 }}>
          {actions}
        </View>
      ) : null}
    </View>
  );
}

// HeaderActionBtn — compact icon + label pill used inside ScreenHeader actions.
export function HeaderActionBtn({
  icon,
  label,
  accessibilityLabel,
  color = "#D6577A",
  onPress,
  testID,
}: {
  icon: any;
  label?: string;
  accessibilityLabel?: string;
  color?: string;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || label}
      style={[ui.screenHeaderActionBtn, { backgroundColor: color }]}
    >
      <Ionicons name={icon} size={14} color="#fff" />
      {label ? <Text style={ui.screenHeaderActionTxt}>{label}</Text> : null}
    </Pressable>
  );
}

// Convenience hook used by floating bottom action bars / FABs on
// non-tab screens to stay above the Android system nav bar / iOS home
// indicator. Returns a number to be added to the `bottom` offset.
import { useSafeAreaInsets } from "react-native-safe-area-context";
export function useFabBottomOffset(base = 16): number {
  const insets = useSafeAreaInsets();
  return base + insets.bottom;
}
