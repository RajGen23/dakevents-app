// Admin — Import vendors from a WordPress / Dokan site.
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { apiFetch } from "@/src/auth";
import { luxe, spacing } from "@/src/theme";
import { AdminHeader } from "@/src/admin/AdminHeader";

type ImportResult = {
  ok: boolean;
  imported: number;
  updated: number;
  skipped: number;
  total_processed: number;
  items: { id: number; name?: string; status: string; reason?: string; vendor_id?: string }[];
};

type WpConfig = {
  enabled: boolean;
  base_url: string;
  username: string;
  has_password: boolean;
  interval_minutes: number;
  auto_approve: boolean;
  default_city: string;
  default_category: string;
  last_run_at?: string | null;
  last_result?: {
    imported?: number;
    updated?: number;
    skipped?: number;
    error?: string;
    products?: { imported?: number; updated?: number; skipped?: number; error?: string };
  } | null;
};

export default function WpImport() {
  const [baseUrl, setBaseUrl] = useState("https://dakevents.ci");
  const [username, setUsername] = useState("");
  const [appPwd, setAppPwd] = useState("");
  const [defaultCity, setDefaultCity] = useState("Abidjan");
  const [defaultCategory, setDefaultCategory] = useState("service");
  const [skipEmpty, setSkipEmpty] = useState(true);
  const [autoApprove, setAutoApprove] = useState(true);
  const [autoSyncEnabled, setAutoSyncEnabled] = useState(false);
  const [intervalMin, setIntervalMin] = useState("15");
  const [hasStoredPwd, setHasStoredPwd] = useState(false);
  const [cfgLoaded, setCfgLoaded] = useState(false);
  const [savingCfg, setSavingCfg] = useState(false);
  const [lastRunAt, setLastRunAt] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<WpConfig["last_result"]>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);

  const loadCfg = async () => {
    try {
      const c = await apiFetch<WpConfig>("/admin/wp-import/config");
      setAutoSyncEnabled(!!c.enabled);
      if (c.base_url) setBaseUrl(c.base_url);
      if (c.username) setUsername(c.username);
      if (c.default_city) setDefaultCity(c.default_city);
      if (c.default_category) setDefaultCategory(c.default_category);
      setAutoApprove(!!c.auto_approve);
      setIntervalMin(String(c.interval_minutes || 15));
      setHasStoredPwd(!!c.has_password);
      setLastRunAt(c.last_run_at || null);
      setLastResult(c.last_result || null);
    } catch {}
    setCfgLoaded(true);
  };

  useEffect(() => { loadCfg(); }, []);

  const saveConfig = async (patch: Partial<WpConfig>) => {
    setSavingCfg(true);
    try {
      const payload: any = {
        enabled: autoSyncEnabled,
        base_url: baseUrl,
        username,
        interval_minutes: parseInt(intervalMin, 10) || 15,
        auto_approve: autoApprove,
        default_city: defaultCity,
        default_category: defaultCategory,
        ...patch,
      };
      if (appPwd.trim()) payload.app_password = appPwd;
      const c = await apiFetch<WpConfig>("/admin/wp-import/config", { method: "PUT", body: JSON.stringify(payload) });
      setHasStoredPwd(!!c.has_password);
      if (appPwd.trim()) setAppPwd("");
    } catch (e: any) {
      Alert.alert("Erreur", e?.message || "save");
    } finally {
      setSavingCfg(false);
    }
  };

  const run = async () => {
    const pwd = appPwd.trim();
    if (!pwd && !hasStoredPwd) return Alert.alert("Erreur", "App password requis");
    setBusy(true);
    setResult(null);
    try {
      const r = await apiFetch<ImportResult>("/admin/wp-import/dokan", {
        method: "POST",
        body: JSON.stringify({
          base_url: baseUrl,
          username,
          app_password: pwd || "dummy_will_be_ignored", // triggered via config route below if empty
          default_city: defaultCity,
          default_category: defaultCategory,
          skip_empty_name: skipEmpty,
          auto_approve: autoApprove,
        }),
      });
      setResult(r);
      loadCfg();
    } catch (e: any) {
      Alert.alert("Erreur", e?.message || "Import failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={{ flex: 1, backgroundColor: luxe.bg }}>
      <AdminHeader title="Import from WordPress" subtitle="Pull vendors from a Dokan-powered WP site" />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 80 }}>
        <View style={s.banner}>
          <Ionicons name="information-circle" size={18} color={luxe.rose} />
          <Text style={s.bannerText}>
            Live connection with your WordPress site. Turn on Auto-sync so new vendors created on WordPress appear in the app automatically. Existing records match by WP store id (safe to re-run).
          </Text>
        </View>

        {/* Auto-sync banner */}
        <View style={s.autoCard}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <View style={[s.dot, autoSyncEnabled ? { backgroundColor: "#22C55E" } : { backgroundColor: "#94A3B8" }]} />
              <Text style={s.autoTitle}>Auto-sync {autoSyncEnabled ? "ON" : "OFF"}</Text>
            </View>
            <Text style={s.autoSub}>
              {autoSyncEnabled ? `Every ${intervalMin} min` : "Toggle on to pull new WP stores automatically"}
            </Text>
            {lastRunAt ? (
              <>
                <Text style={s.autoSub}>
                  Last run: {new Date(lastRunAt).toLocaleString()}
                </Text>
                {lastResult && lastResult.error ? (
                  <Text style={[s.autoSub, { color: "#DC2626" }]}>Error: {lastResult.error.slice(0, 60)}</Text>
                ) : lastResult ? (
                  <Text style={s.autoSub}>
                    Vendors: +{lastResult.imported ?? 0} / ~{lastResult.updated ?? 0}
                    {lastResult.products ? ` • Products: +${lastResult.products.imported ?? 0} / ~${lastResult.products.updated ?? 0}` : ""}
                  </Text>
                ) : null}
              </>
            ) : null}
          </View>
          <Switch
            value={autoSyncEnabled}
            onValueChange={(v) => { setAutoSyncEnabled(v); saveConfig({ enabled: v } as any); }}
            testID="wp-autosync-toggle"
          />
        </View>

        <Label>WordPress base URL</Label>
        <TextInput value={baseUrl} onChangeText={setBaseUrl} autoCapitalize="none" style={s.input} placeholder="https://example.com" />

        <Label>Admin username / email</Label>
        <TextInput value={username} onChangeText={setUsername} autoCapitalize="none" style={s.input} placeholder="you@example.com" />

        <Label>Application Password</Label>
        <TextInput
          value={appPwd}
          onChangeText={setAppPwd}
          autoCapitalize="none"
          secureTextEntry
          style={s.input}
          placeholder="xxxx xxxx xxxx xxxx xxxx xxxx"
          testID="wp-app-password"
        />
        <Text style={s.hint}>Generate at: WP-admin → Users → Profile → &quot;Application Passwords&quot;</Text>

        <Label>Default city (when blank in WP)</Label>
        <TextInput value={defaultCity} onChangeText={setDefaultCity} style={s.input} />

        <Label>Default category</Label>
        <TextInput value={defaultCategory} onChangeText={setDefaultCategory} style={s.input} placeholder="service / venue / etc." />

        <View style={s.switchRow}>
          <Text style={s.switchLabel}>Skip stores with empty name</Text>
          <Switch value={skipEmpty} onValueChange={setSkipEmpty} />
        </View>
        <View style={s.switchRow}>
          <Text style={s.switchLabel}>Auto-approve imported vendors</Text>
          <Switch value={autoApprove} onValueChange={setAutoApprove} />
        </View>

        <Pressable onPress={run} disabled={busy} style={[s.runBtn, busy && { opacity: 0.5 }]} testID="wp-import-run">
          {busy ? <ActivityIndicator color="#fff" /> : (
            <>
              <Ionicons name="cloud-download" size={18} color="#fff" />
              <Text style={s.runTxt}>Run sync now</Text>
            </>
          )}
        </Pressable>
        <Pressable onPress={() => saveConfig({})} disabled={savingCfg} style={[s.saveCfgBtn, savingCfg && { opacity: 0.5 }]} testID="wp-cfg-save">
          <Ionicons name="save" size={16} color={luxe.rose} />
          <Text style={s.saveCfgTxt}>Save auto-sync settings</Text>
        </Pressable>

        {result ? (
          <View style={s.resultCard}>
            <Text style={s.resultTitle}>Sync complete</Text>
            <Text style={{ fontSize: 11, fontWeight: "700", color: luxe.textMuted, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.4 }}>Vendors</Text>
            <View style={s.statsRow}>
              <Stat label="Imported" value={result.imported} color="#22C55E" />
              <Stat label="Updated" value={result.updated} color="#0EA5E9" />
              <Stat label="Skipped" value={result.skipped} color="#94A3B8" />
            </View>
            {(result as any).products ? (
              <>
                <Text style={{ fontSize: 11, fontWeight: "700", color: luxe.textMuted, marginBottom: 6, marginTop: 4, textTransform: "uppercase", letterSpacing: 0.4 }}>Products</Text>
                <View style={s.statsRow}>
                  <Stat label="Imported" value={(result as any).products.imported ?? 0} color="#22C55E" />
                  <Stat label="Updated" value={(result as any).products.updated ?? 0} color="#0EA5E9" />
                  <Stat label="Skipped" value={(result as any).products.skipped ?? 0} color="#94A3B8" />
                </View>
              </>
            ) : null}
            <Text style={s.detailHeading}>Vendor Details</Text>
            {(result.items || []).map((it, i) => (
              <View key={i} style={s.detailRow}>
                <Text style={s.detailId}>#{it.id}</Text>
                <Text style={s.detailName} numberOfLines={1}>{it.name || "(no name)"}</Text>
                <Text style={[s.detailStatus, statusColor(it.status)]}>{it.status}</Text>
                {it.reason ? <Text style={s.detailReason}> {it.reason}</Text> : null}
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Label({ children }: { children: any }) {
  return <Text style={s.label}>{children}</Text>;
}
function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={[s.statCard, { borderColor: color }]}>
      <Text style={[s.statNum, { color }]}>{value}</Text>
      <Text style={s.statLabel}>{label}</Text>
    </View>
  );
}
function statusColor(st: string) {
  if (st === "imported") return { color: "#22C55E" };
  if (st === "updated") return { color: "#0EA5E9" };
  return { color: "#94A3B8" };
}

const s = StyleSheet.create({
  banner: { flexDirection: "row", gap: 10, padding: 12, backgroundColor: luxe.blushWash, borderRadius: 12, marginBottom: 16 },
  bannerText: { flex: 1, fontSize: 12, color: luxe.textHeading, lineHeight: 17 },
  label: { fontSize: 11, fontWeight: "700", color: luxe.textHeading, marginBottom: 5, marginTop: 10, textTransform: "uppercase", letterSpacing: 0.4 },
  input: { backgroundColor: "#fff", borderWidth: 1, borderColor: luxe.borderSoft, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, fontSize: 13, color: luxe.textHeading },
  hint: { fontSize: 10, color: luxe.textMuted, marginTop: 4, fontStyle: "italic" },
  switchRow: { flexDirection: "row", alignItems: "center", padding: 12, backgroundColor: "#fff", borderRadius: 10, borderWidth: 1, borderColor: luxe.borderSoft, marginTop: 10 },
  switchLabel: { flex: 1, fontSize: 13, fontWeight: "600", color: luxe.textHeading },
  runBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: luxe.rose, borderRadius: 14, paddingVertical: 14, marginTop: 16 },
  runTxt: { color: "#fff", fontWeight: "800", fontSize: 14 },
  saveCfgBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderColor: luxe.rose, borderWidth: 1, borderRadius: 12, paddingVertical: 10, marginTop: 10, backgroundColor: "#fff" },
  saveCfgTxt: { color: luxe.rose, fontWeight: "700", fontSize: 13 },
  autoCard: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, backgroundColor: "#fff", borderRadius: 12, borderWidth: 1, borderColor: luxe.borderSoft, marginBottom: 16 },
  autoTitle: { fontSize: 14, fontWeight: "800", color: luxe.textHeading },
  autoSub: { fontSize: 11, color: luxe.textMuted, marginTop: 2 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  resultCard: { marginTop: 16, padding: 14, backgroundColor: "#fff", borderRadius: 14, borderWidth: 1, borderColor: luxe.borderSoft },
  resultTitle: { fontSize: 14, fontWeight: "800", color: luxe.textHeading, marginBottom: 10 },
  statsRow: { flexDirection: "row", gap: 8, marginBottom: 14 },
  statCard: { flex: 1, alignItems: "center", padding: 10, borderRadius: 10, borderWidth: 1, backgroundColor: "#fff" },
  statNum: { fontSize: 20, fontWeight: "800" },
  statLabel: { fontSize: 10, color: luxe.textMuted, marginTop: 2, fontWeight: "600" },
  detailHeading: { fontSize: 11, fontWeight: "700", color: luxe.textMuted, marginBottom: 6, textTransform: "uppercase", letterSpacing: 0.4 },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: luxe.borderSoft },
  detailId: { fontSize: 11, color: luxe.textMuted, width: 36, fontWeight: "700" },
  detailName: { flex: 1, fontSize: 12, color: luxe.textHeading },
  detailStatus: { fontSize: 11, fontWeight: "700", textTransform: "uppercase" },
  detailReason: { fontSize: 10, color: luxe.textMuted, fontStyle: "italic" },
});
