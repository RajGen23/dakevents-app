// Public Events tab — nationwide events with ticket purchase.
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Image, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";

import { apiFetch, useAuth } from "@/src/auth";
import { useLang } from "@/src/i18n";
import { PAYMENTS_ENABLED } from "@/src/features";
import { luxe, spacing } from "@/src/theme";
import { ScreenHeader } from "@/src/ui";

type Tier = { name: string; price: number; available: number };
type Event = {
  event_id: string; title: string; description: string;
  date: string; time: string; venue: string; city: string;
  category: string; capacity: number; image: string; tiers: Tier[];
  organizer?: string; contact_phone?: string; dress_code?: string;
  program?: { time: string; label: string }[];
  includes?: string[];
};

export default function PublicEvents() {
  const router = useRouter();
  const { user } = useAuth();
  const { lang } = useLang();
  const [items, setItems] = useState<Event[]>([]);
  const [busy, setBusy] = useState(true);
  const [city, setCity] = useState<string>("all");
  const [showMyTickets, setShowMyTickets] = useState(false);
  const [myTickets, setMyTickets] = useState<any[]>([]);
  const [selected, setSelected] = useState<Event | null>(null);
  const [tierName, setTierName] = useState<string>("");
  const [qty, setQty] = useState(1);
  const [buying, setBuying] = useState(false);
  const chipScrollRef = useRef<ScrollView>(null);

  const load = useCallback(async () => {
    setBusy(true);
    try {
      const r = await apiFetch<{ items: Event[] }>("/public-events");
      setItems(r.items || []);
    } catch {}
    setBusy(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const loadMyTickets = async () => {
    try {
      const r = await apiFetch<{ items: any[] }>("/my-tickets");
      setMyTickets(r.items || []);
    } catch {}
  };

  const cities = ["all", ...Array.from(new Set(items.map((e) => e.city)))];
  const [when, setWhen] = useState<"upcoming" | "past">("upcoming");
  const today = new Date().toISOString().slice(0, 10);
  const byCity = city === "all" ? items : items.filter((e) => e.city === city);
  const upcoming = byCity.filter((e) => e.date >= today);
  const past = byCity.filter((e) => e.date < today);
  const filtered = when === "upcoming" ? upcoming : past;

  const selectedTier = selected?.tiers.find((t) => t.name === tierName);
  // Only free tickets can be booked until a payment provider is connected.
  const canBook = !!selectedTier && (selectedTier.price === 0 || PAYMENTS_ENABLED);
  const openEvent = (e: Event) => {
    setSelected(e);
    setQty(1);
    setTierName((e.tiers.find((t) => t.price === 0) || e.tiers[0])?.name || "");
  };

  const reserve = async () => {
    if (!selected || !tierName) return;
    if (!user) { setSelected(null); router.push("/(auth)/login"); return; }
    setBuying(true);
    try {
      const r = await apiFetch<{ ticket: any }>(`/public-events/${selected.event_id}/reserve`, {
        method: "POST",
        body: JSON.stringify({ tier_name: tierName, quantity: qty, payment_provider: PAYMENTS_ENABLED ? "mock" : "free" }),
      });
      Alert.alert(
        lang === "fr" ? "🎉 Billet confirmé !" : "🎉 Ticket confirmed!",
        `${r.ticket.tier_name} × ${r.ticket.quantity}\n${lang === "fr" ? "Total" : "Total"}: ${r.ticket.total.toLocaleString()} FCFA\n${lang === "fr" ? "Code QR" : "QR Code"}: ${r.ticket.qr_code}`,
      );
      setSelected(null);
      setTierName("");
      setQty(1);
      load();
    } catch (e: any) {
      Alert.alert("Erreur", e.message || "Failed");
    } finally {
      setBuying(false);
    }
  };

  const fmtDate = (d: string) => {
    try { return new Date(d).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-US", { day: "numeric", month: "long", year: "numeric" }); } catch { return d; }
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: luxe.bg }} edges={["top"]}>
      <ScreenHeader
        title={lang === "fr" ? "Événements" : "Events"}
        subtitle={lang === "fr" ? `${items.length} événements en Côte d'Ivoire` : `${items.length} events across the country`}
        actions={
          <Pressable
            onPress={() => {
              if (!user) { router.push("/(auth)/login"); return; }
              setShowMyTickets(true); loadMyTickets();
            }}
            style={s.myTicketsBtn}
            testID="my-tickets-btn"
          >
            <Ionicons name="ticket" size={14} color="#fff" />
            <Text style={s.myTicketsTxt}>{lang === "fr" ? "Mes billets" : "My tickets"}</Text>
          </Pressable>
        }
      />

      {/* City filter */}
      <View style={{ height: 60, justifyContent: "center" }}>
        <ScrollView
          horizontal
          ref={chipScrollRef}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, gap: 8, alignItems: "center", flexGrow: 1 }}
        >
          {cities.map((c) => (
            <Pressable
              key={c}
              onPress={() => setCity(c)}
              style={[s.chip, city === c && s.chipActive]}
              testID={`evt-city-${c}`}
            >
              <Text style={[s.chipTxt, city === c && { color: "#fff" }]} numberOfLines={1}>{c === "all" ? (lang === "fr" ? "Toutes les villes" : "All cities") : c}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Upcoming / past toggle */}
      <View style={s.whenRow}>
        {(["upcoming", "past"] as const).map((k) => (
          <Pressable
            key={k}
            onPress={() => setWhen(k)}
            style={[s.whenBtn, when === k && s.whenBtnActive]}
            testID={`evt-when-${k}`}
          >
            <Text style={[s.whenTxt, when === k && { color: "#fff" }]}>
              {k === "upcoming"
                ? `${lang === "fr" ? "À venir" : "Upcoming"} (${upcoming.length})`
                : `${lang === "fr" ? "Passés" : "Past"} (${past.length})`}
            </Text>
          </Pressable>
        ))}
      </View>

      {busy ? <ActivityIndicator color={luxe.rose} style={{ marginTop: 30 }} /> : (
        <FlatList
          data={filtered}
          keyExtractor={(e) => e.event_id}
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: 80, gap: 12 }}
          ListEmptyComponent={
            <View style={{ alignItems: "center", gap: 8, paddingVertical: 40 }}>
              <Ionicons name="calendar-outline" size={44} color={luxe.textMuted} />
              <Text style={{ color: luxe.textMuted, fontSize: 13, textAlign: "center" }}>
                {when === "past"
                  ? (lang === "fr" ? "Aucun événement passé pour cette ville." : "No past events for this city.")
                  : (lang === "fr" ? "Aucun événement à venir pour cette ville." : "No upcoming events for this city.")}
              </Text>
            </View>
          }
          renderItem={({ item }) => {
            const minPrice = Math.min(...item.tiers.map((t) => t.price));
            const seatsLeft = item.tiers.reduce((sum, t) => sum + (t.available || 0), 0);
            return (
              <Pressable
                style={s.card}
                onPress={() => openEvent(item)}
                testID={`evt-${item.event_id}`}
              >
                <Image source={{ uri: item.image }} style={s.cardImg} />
                <View style={s.cityBadge}>
                  <Ionicons name="location" size={11} color="#fff" />
                  <Text style={s.cityBadgeTxt}>{item.city}</Text>
                </View>
                <View style={s.dateBox}>
                  <Text style={s.dateMonth}>{new Date(item.date).toLocaleDateString(lang === "fr" ? "fr-FR" : "en-US", { month: "short" }).toUpperCase()}</Text>
                  <Text style={s.dateDay}>{new Date(item.date).getDate()}</Text>
                </View>
                <View style={{ padding: 14 }}>
                  <Text style={s.cardCat}>{item.category.toUpperCase()}</Text>
                  <Text style={s.cardTitle}>{item.title}</Text>
                  <Text style={s.cardDesc} numberOfLines={2}>{item.description}</Text>
                  <View style={s.metaRow}>
                    <Ionicons name="time" size={12} color={luxe.textMuted} />
                    <Text style={s.metaTxt}>{item.time}</Text>
                    <Ionicons name="business" size={12} color={luxe.textMuted} style={{ marginLeft: 10 }} />
                    <Text style={s.metaTxt} numberOfLines={1}>{item.venue}</Text>
                  </View>
                  <View style={s.metaRow}>
                    {item.organizer ? (
                      <>
                        <Ionicons name="people" size={12} color={luxe.textMuted} />
                        <Text style={s.metaTxt} numberOfLines={1}>{item.organizer}</Text>
                      </>
                    ) : null}
                    <View style={s.seatsPill}>
                      <Text style={s.seatsPillTxt}>
                        {seatsLeft > 0
                          ? `${seatsLeft} ${lang === "fr" ? "places restantes" : "seats left"}`
                          : (lang === "fr" ? "Complet" : "Sold out")}
                      </Text>
                    </View>
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", marginTop: 14, gap: 10 }}>
                    <Text style={s.priceTxt}>{minPrice === 0 ? (lang === "fr" ? "Entrée libre" : "Free") : `${lang === "fr" ? "Dès" : "From"} ${minPrice.toLocaleString()} FCFA`}</Text>
                    <View style={{ flex: 1 }} />
                    <View style={s.detailsBtn}>
                      <Text style={s.detailsBtnTxt}>{lang === "fr" ? "Détails" : "Details"}</Text>
                    </View>
                    {minPrice === 0 || PAYMENTS_ENABLED ? (
                      <Pressable onPress={() => openEvent(item)} style={s.buyBtn} testID={`buy-${item.event_id}`}>
                        <Ionicons name="ticket" size={14} color="#fff" />
                        <Text style={s.buyBtnTxt}>
                          {minPrice === 0
                            ? (lang === "fr" ? "Réserver" : "Book")
                            : (lang === "fr" ? "Acheter" : "Buy")}
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              </Pressable>
            );
          }}
        />
      )}

      {/* Purchase modal */}
      <Modal visible={!!selected} transparent animationType="slide" onRequestClose={() => setSelected(null)}>
        <Pressable style={s.modalBg} onPress={() => setSelected(null)}>
          <Pressable style={s.modalCard} onPress={(e) => e.stopPropagation()}>
            {selected && (
              <ScrollView>
                <Image source={{ uri: selected.image }} style={s.modalImg} />
                <View style={{ padding: 18 }}>
                  <Text style={s.modalTitle}>{selected.title}</Text>
                  <Text style={s.modalSub}>{fmtDate(selected.date)} · {selected.time} · {selected.venue}, {selected.city}</Text>

                  {/* Full details */}
                  <Text style={s.modalDesc}>{selected.description}</Text>
                  {selected.organizer ? (
                    <View style={s.infoRow}>
                      <Ionicons name="people" size={14} color={luxe.rose} />
                      <Text style={s.infoTxt}>
                        {lang === "fr" ? "Organisé par" : "Organized by"} {selected.organizer}
                      </Text>
                    </View>
                  ) : null}
                  {selected.contact_phone ? (
                    <View style={s.infoRow}>
                      <Ionicons name="call" size={14} color={luxe.rose} />
                      <Text style={s.infoTxt}>{selected.contact_phone}</Text>
                    </View>
                  ) : null}
                  {selected.dress_code ? (
                    <View style={s.infoRow}>
                      <Ionicons name="shirt" size={14} color={luxe.rose} />
                      <Text style={s.infoTxt}>
                        {lang === "fr" ? "Dress code : " : "Dress code: "}{selected.dress_code}
                      </Text>
                    </View>
                  ) : null}
                  <View style={s.infoRow}>
                    <Ionicons name="person" size={14} color={luxe.rose} />
                    <Text style={s.infoTxt}>
                      {lang === "fr" ? `Capacité : ${selected.capacity} personnes` : `Capacity: ${selected.capacity} people`}
                    </Text>
                  </View>

                  {selected.program && selected.program.length > 0 ? (
                    <>
                      <Text style={s.sectionLbl}>{lang === "fr" ? "Programme" : "Programme"}</Text>
                      {selected.program.map((p) => (
                        <View key={`${p.time}-${p.label}`} style={s.progRow}>
                          <Text style={s.progTime}>{p.time}</Text>
                          <View style={s.progDot} />
                          <Text style={s.progLabel}>{p.label}</Text>
                        </View>
                      ))}
                    </>
                  ) : null}

                  {selected.includes && selected.includes.length > 0 ? (
                    <>
                      <Text style={s.sectionLbl}>{lang === "fr" ? "Inclus" : "Included"}</Text>
                      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
                        {selected.includes.map((inc) => (
                          <View key={inc} style={s.incPill}>
                            <Ionicons name="checkmark" size={11} color={luxe.rose} />
                            <Text style={s.incTxt}>{inc}</Text>
                          </View>
                        ))}
                      </View>
                    </>
                  ) : null}

                  <Text style={s.sectionLbl}>
                    {PAYMENTS_ENABLED || selected.tiers.some((t) => t.price === 0)
                      ? (lang === "fr" ? "Choisissez votre catégorie" : "Pick your tier")
                      : (lang === "fr" ? "Tarifs" : "Prices")}
                  </Text>
                  {selected.tiers.map((t) => {
                    const sel = tierName === t.name;
                    return (
                      <Pressable key={t.name} onPress={() => setTierName(t.name)} style={[s.tier, sel && s.tierActive]}>
                        <View style={{ flex: 1 }}>
                          <Text style={[s.tierName, sel && { color: "#fff" }]}>{t.name}</Text>
                          <Text style={[s.tierAvail, sel && { color: "rgba(255,255,255,0.85)" }]}>{t.available} {lang === "fr" ? "disponibles" : "available"}</Text>
                        </View>
                        <Text style={[s.tierPrice, sel && { color: "#fff" }]}>{t.price === 0 ? (lang === "fr" ? "Gratuit" : "Free") : `${t.price.toLocaleString()} F`}</Text>
                      </Pressable>
                    );
                  })}

                  {canBook ? (
                  <>
                  <Text style={s.sectionLbl}>{lang === "fr" ? "Quantité" : "Quantity"}</Text>
                  <View style={s.qtyRow}>
                    <Pressable onPress={() => setQty((q) => Math.max(1, q - 1))} style={s.qtyBtn}><Text style={s.qtyBtnTxt}>−</Text></Pressable>
                    <Text style={s.qtyVal}>{qty}</Text>
                    <Pressable onPress={() => setQty((q) => Math.min(10, q + 1))} style={s.qtyBtn}><Text style={s.qtyBtnTxt}>+</Text></Pressable>
                  </View>

                  <View style={s.totalRow}>
                    <Text style={s.totalLbl}>{lang === "fr" ? "Total" : "Total"}</Text>
                    <Text style={s.totalVal}>
                      {((selected.tiers.find((t) => t.name === tierName)?.price || 0) * qty).toLocaleString()} FCFA
                    </Text>
                  </View>

                  <Pressable onPress={reserve} disabled={buying} style={[s.payBtn, buying && { opacity: 0.6 }]} testID="confirm-buy">
                    <Ionicons name="ticket" size={18} color="#fff" />
                    <Text style={s.payBtnTxt}>
                      {buying
                        ? "..."
                        : selectedTier?.price === 0
                          ? (lang === "fr" ? "Réserver gratuitement" : "Book for free")
                          : (lang === "fr" ? "Payer et réserver" : "Pay and book")}
                    </Text>
                  </Pressable>
                  </>
                  ) : (
                    <Text style={s.mockNote}>
                      {lang === "fr"
                        ? "Pour les billets payants, contactez l'organisateur."
                        : "For paid tickets, contact the organiser."}
                    </Text>
                  )}
                </View>
              </ScrollView>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* My Tickets modal */}
      <Modal visible={showMyTickets} animationType="slide" onRequestClose={() => setShowMyTickets(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: luxe.bg }}>
          <ScreenHeader title={lang === "fr" ? "Mes billets" : "My tickets"} onBack={() => setShowMyTickets(false)} />
          {myTickets.length === 0 ? (
            <View style={{ flex: 1, justifyContent: "center", alignItems: "center", gap: 10, padding: 20 }}>
              <Ionicons name="ticket-outline" size={56} color={luxe.textMuted} />
              <Text style={{ color: luxe.textMuted, textAlign: "center" }}>{lang === "fr" ? "Vous n'avez pas encore de billets." : "You have no tickets yet."}</Text>
            </View>
          ) : (
            <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: 10 }}>
              {myTickets.map((t) => (
                <View key={t.ticket_id} style={s.ticketCard}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.ticketTitle}>{t.event_title}</Text>
                    <Text style={s.ticketMeta}>{fmtDate(t.event_date)} · {t.event_time}</Text>
                    <Text style={s.ticketMeta}>{t.event_venue}, {t.event_city}</Text>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 }}>
                      <View style={s.ticketPill}><Text style={s.ticketPillTxt}>{t.tier_name} × {t.quantity}</Text></View>
                      <Text style={{ fontWeight: "800", color: luxe.rose }}>{t.total.toLocaleString()} F</Text>
                    </View>
                  </View>
                  <View style={s.qrBox}>
                    <Ionicons name="qr-code" size={48} color={luxe.rose} />
                    <Text style={s.qrTxt} numberOfLines={1}>{t.qr_code.split(":").pop()}</Text>
                  </View>
                </View>
              ))}
            </ScrollView>
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  myTicketsBtn: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 10, height: 36, borderRadius: 999, backgroundColor: luxe.rose },
  myTicketsTxt: { color: "#fff", fontSize: 11, fontWeight: "800" },
  chip: { paddingHorizontal: 14, height: 36, justifyContent: "center", borderRadius: 999, backgroundColor: "#fff", borderWidth: 1, borderColor: luxe.borderSoft },
  chipActive: { backgroundColor: luxe.rose, borderColor: luxe.rose },
  chipTxt: { fontSize: 12, fontWeight: "700", color: luxe.textBody },
  whenRow: { flexDirection: "row", gap: 8, paddingHorizontal: spacing.lg, marginBottom: 4 },
  whenBtn: { flex: 1, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: "#fff", borderWidth: 1, borderColor: luxe.borderSoft },
  whenBtnActive: { backgroundColor: luxe.textHeading, borderColor: luxe.textHeading },
  whenTxt: { fontSize: 12, fontWeight: "800", color: luxe.textBody },
  seatsPill: { marginLeft: "auto", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: luxe.blushWash },
  seatsPillTxt: { fontSize: 10, fontWeight: "800", color: luxe.rose },
  detailsBtn: { paddingHorizontal: 12, paddingVertical: 9, borderRadius: 999, borderWidth: 1, borderColor: luxe.borderSoft, backgroundColor: "#fff" },
  detailsBtnTxt: { fontSize: 12, fontWeight: "800", color: luxe.textHeading },
  modalDesc: { fontSize: 13, color: luxe.textBody, lineHeight: 19, marginTop: 12 },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 8 },
  infoTxt: { flex: 1, fontSize: 12.5, color: luxe.textBody },
  progRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 8 },
  progTime: { width: 44, fontSize: 12, fontWeight: "800", color: luxe.rose },
  progDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: luxe.rose },
  progLabel: { flex: 1, fontSize: 13, color: luxe.textBody },
  incPill: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: luxe.blushWash },
  incTxt: { fontSize: 11, fontWeight: "700", color: luxe.rose },
  card: { backgroundColor: "#fff", borderRadius: 18, borderWidth: 1, borderColor: luxe.borderSoft, overflow: "hidden", position: "relative" },
  cardImg: { width: "100%", height: 170, backgroundColor: luxe.blushWash },
  cityBadge: { position: "absolute", top: 12, left: 12, flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, backgroundColor: "rgba(0,0,0,0.6)" },
  cityBadgeTxt: { color: "#fff", fontSize: 10, fontWeight: "700" },
  dateBox: { position: "absolute", top: 12, right: 12, backgroundColor: "#fff", borderRadius: 10, paddingHorizontal: 10, paddingVertical: 6, alignItems: "center" },
  dateMonth: { fontSize: 9, fontWeight: "800", color: luxe.rose, letterSpacing: 1 },
  dateDay: { fontSize: 20, fontWeight: "800", color: luxe.textHeading, marginTop: -2 },
  cardCat: { fontSize: 10, fontWeight: "800", color: luxe.rose, letterSpacing: 1 },
  cardTitle: { fontSize: 18, fontWeight: "800", color: luxe.textHeading, marginTop: 4 },
  cardDesc: { fontSize: 12, color: luxe.textBody, marginTop: 4, lineHeight: 17 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 8, flexWrap: "wrap" },
  metaTxt: { fontSize: 11, color: luxe.textMuted },
  priceTxt: { fontSize: 15, fontWeight: "800", color: luxe.textHeading },
  buyBtn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 999, backgroundColor: luxe.rose },
  buyBtnTxt: { color: "#fff", fontSize: 12, fontWeight: "800" },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "flex-end" },
  modalCard: { backgroundColor: "#fff", borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: "90%" },
  modalImg: { width: "100%", height: 160 },
  modalTitle: { fontSize: 22, fontWeight: "800", color: luxe.textHeading },
  modalSub: { fontSize: 12, color: luxe.textMuted, marginTop: 4 },
  sectionLbl: { fontSize: 11, fontWeight: "800", color: luxe.rose, letterSpacing: 0.8, textTransform: "uppercase", marginTop: 18, marginBottom: 6 },
  tier: { flexDirection: "row", alignItems: "center", padding: 14, borderRadius: 12, borderWidth: 1, borderColor: luxe.borderSoft, marginBottom: 8 },
  tierActive: { backgroundColor: luxe.rose, borderColor: luxe.rose },
  tierName: { fontSize: 14, fontWeight: "700", color: luxe.textHeading },
  tierAvail: { fontSize: 11, color: luxe.textMuted, marginTop: 2 },
  tierPrice: { fontSize: 15, fontWeight: "800", color: luxe.rose },
  qtyRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 24, paddingVertical: 8 },
  qtyBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: luxe.blushWash, alignItems: "center", justifyContent: "center" },
  qtyBtnTxt: { fontSize: 22, fontWeight: "800", color: luxe.rose },
  qtyVal: { fontSize: 22, fontWeight: "800", color: luxe.textHeading, minWidth: 40, textAlign: "center" },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingVertical: 14, marginTop: 6, borderTopWidth: 1, borderTopColor: luxe.borderSoft },
  totalLbl: { fontSize: 14, fontWeight: "600", color: luxe.textBody },
  totalVal: { fontSize: 22, fontWeight: "800", color: luxe.rose },
  payBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 16, borderRadius: 14, backgroundColor: luxe.rose, marginTop: 6 },
  payBtnTxt: { color: "#fff", fontSize: 15, fontWeight: "800" },
  mockNote: { fontSize: 13, lineHeight: 19, color: luxe.textBody, marginTop: 14 },
  ticketCard: { flexDirection: "row", gap: 12, padding: 14, borderRadius: 14, backgroundColor: "#fff", borderWidth: 1, borderColor: luxe.borderSoft },
  ticketTitle: { fontSize: 15, fontWeight: "800", color: luxe.textHeading },
  ticketMeta: { fontSize: 11, color: luxe.textMuted, marginTop: 2 },
  ticketPill: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: luxe.blushWash },
  ticketPillTxt: { fontSize: 10, fontWeight: "700", color: luxe.rose },
  qrBox: { width: 80, alignItems: "center", justifyContent: "center", gap: 4, padding: 8, borderRadius: 12, backgroundColor: luxe.blushWash },
  qrTxt: { fontSize: 8, fontWeight: "700", color: luxe.rose, fontFamily: "monospace" as any },
});
