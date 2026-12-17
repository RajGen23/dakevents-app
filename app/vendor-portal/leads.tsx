// Vendor leads / inquiries — accept, reject, reply.
import { useCallback, useEffect, useState } from "react";
import { Alert, FlatList, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { apiFetch } from "@/src/auth";
import { useLang } from "@/src/i18n";
import { colors, radii, spacing } from "@/src/theme";
import { Badge, Card, Field, GradientButton, H1, H2, Muted } from "@/src/ui";

type Lead = { lead_id: string; user_name: string; user_email: string; message: string; contact: string; status: string; created_at: string; reply?: string };

const STATUS_COLOR: any = { new: colors.primary, accepted: colors.success, rejected: colors.error, replied: colors.gold };
const FILTERS = ["all", "new", "accepted", "rejected", "replied"] as const;

export default function VendorLeads() {
  const { t } = useLang();
  const router = useRouter();
  const [items, setItems] = useState<Lead[]>([]);
  const [filter, setFilter] = useState<typeof FILTERS[number]>("all");
  const [active, setActive] = useState<Lead | null>(null);
  const [reply, setReply] = useState("");

  const load = useCallback(async () => {
    try {
      const r = await apiFetch<any>("/vendor-portal/leads");
      setItems(r.leads || []);
    } catch {}
  }, []);
  useEffect(() => { load(); }, [load]);

  const update = async (id: string, body: any) => {
    try { await apiFetch(`/vendor-portal/leads/${id}`, { method: "PUT", body: JSON.stringify(body) }); load(); }
    catch (e: any) { Alert.alert(t("vp_error"), e.message); }
  };

  const sendReply = async () => {
    if (!active || !reply.trim()) return;
    await update(active.lead_id, { status: "replied", reply });
    setActive(null);
    setReply("");
  };

  const filtered = items.filter((l) => filter === "all" ? true : (l.status || "new") === filter);
  const statusLabel = (st: string) => st === "accepted" ? t("vp_status_accepted") : st === "rejected" ? t("vp_status_rejected") : st === "replied" ? t("vp_status_replied") : t("vp_status_new");
  const filterLabel = (f: string) => f === "all" ? t("vp_filter_all") : statusLabel(f);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }} edges={["top"]}>
      <View style={{ flexDirection: "row", alignItems: "center", padding: spacing.lg, gap: 12 }}>
        <Pressable onPress={() => router.back()} testID="vp-leads-back"><Ionicons name="chevron-back" size={26} color={colors.textHeading} /></Pressable>
        <H1>{t("vp_requests_title")}</H1>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: 8, marginBottom: spacing.sm }}>
        {FILTERS.map((f) => (
          <Pressable key={f} onPress={() => setFilter(f)}
            style={[{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: "#fff", borderWidth: 1, borderColor: colors.borderSubtle },
              filter === f && { backgroundColor: colors.primary, borderColor: colors.primary }]} testID={`vp-leads-filter-${f}`}>
            <Text style={{ color: filter === f ? "#fff" : colors.textBody, fontWeight: "600" }}>{filterLabel(f)}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <FlatList
        data={filtered}
        keyExtractor={(l) => l.lead_id}
        contentContainerStyle={{ padding: spacing.lg, paddingBottom: 80 }}
        ListEmptyComponent={<Card><Muted>{t("vp_no_requests")}</Muted></Card>}
        renderItem={({ item }) => {
          const st = item.status || "new";
          return (
            <Card style={{ marginBottom: spacing.sm }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={{ fontSize: 16, fontWeight: "700", color: colors.textHeading }} numberOfLines={1}>{item.user_name}</Text>
                  <Muted>{item.user_email}</Muted>
                  <Text style={{ marginTop: 6, color: colors.textBody }}>{item.message}</Text>
                  {item.contact ? <Muted style={{ marginTop: 4 }}>📞 {item.contact}</Muted> : null}
                  {item.reply ? (
                    <View style={s.replyBox}>
                      <Text style={{ color: colors.primary, fontSize: 11, fontWeight: "700" }}>{t("vp_your_reply")}</Text>
                      <Text style={{ color: colors.textBody, marginTop: 4 }}>{item.reply}</Text>
                    </View>
                  ) : null}
                </View>
                <Badge label={statusLabel(st).toUpperCase()} color={STATUS_COLOR[st] || colors.primary} />
              </View>
              <View style={{ flexDirection: "row", gap: 8, marginTop: spacing.sm, flexWrap: "wrap" }}>
                {st === "new" ? (
                  <>
                    <Pressable onPress={() => update(item.lead_id, { status: "accepted" })} style={[s.actBtn, { backgroundColor: colors.success }]} testID={`vp-lead-accept-${item.lead_id}`}>
                      <Ionicons name="checkmark" size={16} color="#fff" /><Text style={s.actTxt}>{t("vp_accept")}</Text>
                    </Pressable>
                    <Pressable onPress={() => update(item.lead_id, { status: "rejected" })} style={[s.actBtn, { backgroundColor: colors.error }]} testID={`vp-lead-reject-${item.lead_id}`}>
                      <Ionicons name="close" size={16} color="#fff" /><Text style={s.actTxt}>{t("vp_reject")}</Text>
                    </Pressable>
                  </>
                ) : null}
                <Pressable onPress={() => { setActive(item); setReply(item.reply || ""); }} style={[s.actBtn, { backgroundColor: colors.primary }]} testID={`vp-lead-reply-${item.lead_id}`}>
                  <Ionicons name="chatbubble" size={16} color="#fff" /><Text style={s.actTxt}>{t("vp_reply")}</Text>
                </Pressable>
                {item.contact?.match(/\+?\d+/) ? (
                  <Pressable onPress={() => Linking.openURL(`https://wa.me/${item.contact.replace(/[^\d]/g, "")}`)} style={[s.actBtn, { backgroundColor: "#25D366" }]}>
                    <Ionicons name="logo-whatsapp" size={16} color="#fff" /><Text style={s.actTxt}>WhatsApp</Text>
                  </Pressable>
                ) : null}
              </View>
            </Card>
          );
        }}
      />

      <Modal visible={!!active} animationType="slide" onRequestClose={() => setActive(null)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
          <KeyboardAwareScrollView
            contentContainerStyle={{ padding: spacing.lg }}
            keyboardShouldPersistTaps="handled"
            bottomOffset={24}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: spacing.md }}>
              <H2>{t("vp_reply_title")}</H2>
              <Pressable onPress={() => setActive(null)}><Ionicons name="close" size={28} color={colors.textHeading} /></Pressable>
            </View>
            <Card style={{ marginBottom: spacing.md }}>
              <Text style={{ fontWeight: "700", color: colors.textHeading }}>{active?.user_name}</Text>
              <Muted>{active?.user_email}</Muted>
              <Text style={{ marginTop: 8, color: colors.textBody }}>{active?.message}</Text>
            </Card>
            <Field label={t("vp_reply_text")} value={reply} onChangeText={setReply} multiline numberOfLines={6} style={{ minHeight: 140, textAlignVertical: "top" }} testID="vp-lead-reply-text" />
            <GradientButton label={t("vp_send_reply")} onPress={sendReply} testID="vp-lead-reply-send" />
          </KeyboardAwareScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  actBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  actTxt: { color: "#fff", fontWeight: "700", fontSize: 13 },
  replyBox: { backgroundColor: colors.lightWash, borderRadius: radii.md, padding: 10, marginTop: 10, borderLeftWidth: 3, borderLeftColor: colors.primary },
});
