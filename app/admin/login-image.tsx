// Admin — Login Screen Image manager.
// Lets the admin replace the login hero photo and adjust its framing:
// drag the preview to reposition, use the zoom buttons to zoom in/out.
// Settings are stored server-side and applied on every device.
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";

import { apiFetch } from "@/src/auth";
import { luxe, spacing } from "@/src/theme";
import { AdminHeader } from "@/src/admin/AdminHeader";

const DEFAULT_HERO = require("../../assets/images/login-hero.jpg");

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export default function AdminLoginImage() {
  const { width: winW } = useWindowDimensions();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [img, setImg] = useState<string | null>(null); // base64 (no prefix)
  const [zoom, setZoom] = useState(1);
  const [ox, setOx] = useState(0); // % of hero width
  const [oy, setOy] = useState(0); // % of hero height
  const [msg, setMsg] = useState<string | null>(null);

  // Phone-mock preview dimensions (matches the real login screen ratios:
  // hero = 40% of screen height, card overlaps the last 10%).
  const pw = Math.min(winW - spacing.lg * 2, 340);
  const ph = Math.round(pw * (844 / 390));
  const heroH = Math.round(ph * 0.4);
  const cardTop = Math.round(ph * 0.3);

  // Refs so the PanResponder always sees fresh values.
  const start = useRef({ ox: 0, oy: 0 });
  const oxRef = useRef(0);
  const oyRef = useRef(0);
  oxRef.current = ox;
  oyRef.current = oy;

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 2 || Math.abs(g.dy) > 2,
      onPanResponderGrant: () => {
        start.current = { ox: oxRef.current, oy: oyRef.current };
      },
      onPanResponderMove: (_e, g) => {
        setOx(clamp(start.current.ox + (g.dx / pw) * 100, -100, 100));
        setOy(clamp(start.current.oy + (g.dy / heroH) * 100, -100, 100));
      },
    }),
  ).current;

  useEffect(() => {
    apiFetch<any>("/settings/login-hero")
      .then((r) => {
        setImg(r.image_base64 || null);
        setZoom(r.zoom ?? 1);
        setOx(r.offset_x ?? 0);
        setOy(r.offset_y ?? 0);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const pick = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert("Permission needed", "Allow photo library access to choose an image.");
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      base64: true,
      quality: 0.7,
    });
    if (!res.canceled && res.assets?.[0]?.base64) {
      setImg(res.assets[0].base64);
      setZoom(1);
      setOx(0);
      setOy(0);
      setMsg(null);
    }
  };

  const save = async () => {
    setSaving(true);
    setMsg(null);
    try {
      await apiFetch("/admin/settings/login-hero", {
        method: "PUT",
        body: JSON.stringify({ image_base64: img, zoom, offset_x: ox, offset_y: oy }),
      });
      setMsg("Saved — the login screen now uses these settings on all devices.");
    } catch (e: any) {
      setMsg(`Error: ${e.message}`);
    } finally {
      setSaving(false);
    }
  };

  const resetDefault = async () => {
    setSaving(true);
    setMsg(null);
    try {
      await apiFetch("/admin/settings/login-hero", { method: "DELETE" });
      setImg(null);
      setZoom(1);
      setOx(0);
      setOy(0);
      setMsg("Reset — the login screen uses the default bundled photo again.");
    } catch (e: any) {
      setMsg(`Error: ${e.message}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={luxe.rose} />
      </View>
    );
  }

  const heroTransform = {
    transform: [
      { translateX: (ox / 100) * pw },
      { translateY: (oy / 100) * heroH },
      { scale: zoom },
    ],
  };

  return (
    <ScrollView contentContainerStyle={{ paddingBottom: 48 }}>
      <AdminHeader title="Login Screen Image" subtitle="Replace & adjust the hero photo" />

      <View style={{ paddingHorizontal: spacing.lg }}>
        <Text style={s.hint}>
          Drag the photo to reposition it, use the buttons to zoom. The white card shows
          exactly where the login form covers the picture.
        </Text>

        {/* Phone-mock preview */}
        <View style={[s.phone, { width: pw, height: ph }]}>
          <View
            style={{ position: "absolute", top: 0, left: 0, right: 0, height: heroH, overflow: "hidden", backgroundColor: "#efe6df" }}
            {...pan.panHandlers}
          >
            <Image
              source={img ? { uri: `data:image/jpeg;base64,${img}` } : DEFAULT_HERO}
              style={[StyleSheet.absoluteFill as any, heroTransform]}
              resizeMode="cover"
            />
          </View>
          {/* Login card mock (overlaps the hero exactly like the real screen) */}
          <View style={[s.cardMock, { top: cardTop }]} pointerEvents="none">
            <View style={s.logoLine} />
            <View style={s.fieldLine} />
            <View style={s.fieldLine} />
            <View style={[s.fieldLine, { backgroundColor: luxe.roseSoft }]} />
          </View>
        </View>

        {/* Zoom + position controls */}
        <View style={s.controlsRow}>
          <Pressable
            testID="hero-zoom-out"
            onPress={() => setZoom((z) => clamp(Math.round((z - 0.1) * 10) / 10, 0.5, 4))}
            style={s.ctrlBtn}
          >
            <Ionicons name="remove" size={20} color={luxe.textHeading} />
          </Pressable>
          <Text style={s.zoomTxt}>{Math.round(zoom * 100)}%</Text>
          <Pressable
            testID="hero-zoom-in"
            onPress={() => setZoom((z) => clamp(Math.round((z + 0.1) * 10) / 10, 0.5, 4))}
            style={s.ctrlBtn}
          >
            <Ionicons name="add" size={20} color={luxe.textHeading} />
          </Pressable>
          <Pressable
            testID="hero-recenter"
            onPress={() => { setOx(0); setOy(0); setZoom(1); }}
            style={[s.ctrlBtn, { width: undefined, paddingHorizontal: 14, flexDirection: "row", gap: 6 }]}
          >
            <Ionicons name="locate" size={16} color={luxe.textHeading} />
            <Text style={{ fontSize: 12, fontWeight: "700", color: luxe.textHeading }}>Recenter</Text>
          </Pressable>
        </View>

        {/* Actions */}
        <Pressable testID="hero-pick-image" onPress={pick} style={s.pickBtn}>
          <Ionicons name="image" size={18} color="#fff" />
          <Text style={s.pickTxt}>Choose a new photo</Text>
        </Pressable>

        <Pressable
          testID="hero-save"
          onPress={save}
          disabled={saving}
          style={[s.saveBtn, saving && { opacity: 0.6 }]}
        >
          {saving ? (
            <ActivityIndicator color="#fff" size="small" />
          ) : (
            <Text style={s.pickTxt}>Save</Text>
          )}
        </Pressable>

        <Pressable testID="hero-reset" onPress={resetDefault} disabled={saving} style={s.resetBtn}>
          <Text style={{ color: luxe.rose, fontWeight: "700", fontSize: 13 }}>
            Reset to default photo
          </Text>
        </Pressable>

        {msg ? (
          <Text testID="hero-msg" style={[s.msg, msg.startsWith("Error") && { color: "#B91C1C" }]}>
            {msg}
          </Text>
        ) : null}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  hint: { fontSize: 12, color: luxe.textMuted, marginBottom: spacing.md, lineHeight: 18 },
  phone: {
    alignSelf: "center",
    borderRadius: 28,
    overflow: "hidden",
    backgroundColor: "#FBF8F5",
    borderWidth: Platform.OS === "web" ? 1 : StyleSheet.hairlineWidth,
    borderColor: luxe.borderSoft,
    ...Platform.select({
      web: { boxShadow: "0 10px 30px rgba(0,0,0,0.12)" } as any,
      default: { elevation: 4, shadowColor: "#000", shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 6 } },
    }),
  },
  cardMock: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 18,
    gap: 10,
  },
  logoLine: { width: 110, height: 34, borderRadius: 8, backgroundColor: luxe.blushWash, alignSelf: "center", marginBottom: 6 },
  fieldLine: { height: 26, borderRadius: 13, backgroundColor: "#F3EEE9" },
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    marginTop: spacing.lg,
  },
  ctrlBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: "#fff",
    borderWidth: 1, borderColor: luxe.borderSoft,
    alignItems: "center", justifyContent: "center",
  },
  zoomTxt: { fontSize: 14, fontWeight: "800", color: luxe.textHeading, minWidth: 52, textAlign: "center" },
  pickBtn: {
    marginTop: spacing.lg,
    flexDirection: "row",
    gap: 8,
    height: 48,
    borderRadius: 24,
    backgroundColor: luxe.textHeading,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtn: {
    marginTop: spacing.sm,
    height: 48,
    borderRadius: 24,
    backgroundColor: luxe.rose,
    alignItems: "center",
    justifyContent: "center",
  },
  resetBtn: { marginTop: spacing.md, alignItems: "center", padding: 8 },
  pickTxt: { color: "#fff", fontWeight: "700", fontSize: 14 },
  msg: { marginTop: spacing.md, fontSize: 12, color: "#15803D", textAlign: "center" },
});
