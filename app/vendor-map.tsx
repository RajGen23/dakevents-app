// Interactive vendor map (Leaflet/OpenStreetMap — no API key needed).
import { useEffect, useMemo, useState } from "react";
import { Platform, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import { useRouter } from "expo-router";

import { apiFetch } from "@/src/auth";
import { useLang } from "@/src/i18n";
import { luxe } from "@/src/theme";
import { ScreenHeader } from "@/src/ui";

// Static lat/lng for major Côte d'Ivoire cities
const CITY_COORDS: Record<string, [number, number]> = {
  "Abidjan": [5.3600, -4.0083],
  "Bouaké": [7.6905, -5.0297],
  "Yamoussoukro": [6.8276, -5.2893],
  "San Pedro": [4.7485, -6.6363],
  "Korhogo": [9.4580, -5.6294],
  "Daloa": [6.8772, -6.4502],
  "Man": [7.4126, -7.5536],
  "Gagnoa": [6.1316, -5.9506],
};

const fallback: [number, number] = [7.5, -5.5]; // center of CI

function buildMapHtml(vendors: any[], lang: "fr" | "en"): string {
  const pins = vendors.map((v) => {
    const c = CITY_COORDS[v.location || v.region || ""] || CITY_COORDS["Abidjan"];
    // Jitter slightly so pins don't all stack on the city center
    const jx = (Math.random() - 0.5) * 0.06;
    const jy = (Math.random() - 0.5) * 0.06;
    const popup = `<b>${(v.name || "").replace(/[<>"]/g, "")}</b><br/><span style='color:#9F9398'>${(v.category || "").replace(/[<>"]/g, "")}</span><br/>${(v.location || "").replace(/[<>"]/g, "")}${v.rating ? `<br/>⭐ ${v.rating.toFixed(1)}` : ""}`;
    return `L.marker([${c[0] + jx}, ${c[1] + jy}], {icon: pinIcon}).addTo(map).bindPopup("${popup.replace(/"/g, "&quot;")}");`;
  }).join("\n");
  return `<!doctype html><html><head><meta charset='utf-8'/><meta name='viewport' content='width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no'/>
<link rel='stylesheet' href='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'/>
<style>html,body,#map{height:100%;margin:0;padding:0;background:#fdf2f8;font-family:-apple-system,sans-serif;}
.pin-emoji{font-size:32px;text-align:center;line-height:1;text-shadow:0 2px 4px rgba(0,0,0,0.3);}
.legend{position:absolute;bottom:14px;left:14px;background:rgba(255,255,255,0.95);padding:8px 12px;border-radius:10px;font-size:11px;color:#1F1A1B;border:1px solid #f9a8d4;z-index:1000;}
</style></head><body>
<div id='map'></div>
<div class='legend'>📍 ${vendors.length} ${lang === "fr" ? "prestataires" : "vendors"}</div>
<script src='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'></script>
<script>
var map = L.map('map').setView([${fallback[0]}, ${fallback[1]}], 7);
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OpenStreetMap', maxZoom: 18 }).addTo(map);
var pinIcon = L.divIcon({ className:'pin-emoji', html:'📍', iconSize:[32,32], iconAnchor:[16,28], popupAnchor:[0,-26] });
${pins}
</script></body></html>`;
}

export default function VendorMap() {
  const router = useRouter();
  const { lang } = useLang();
  const [vendors, setVendors] = useState<any[]>([]);

  useEffect(() => {
    apiFetch<{ items: any[] }>("/vendors?per_page=200")
      .then((r) => setVendors(r.items || []))
      .catch(() => setVendors([]));
  }, []);

  const html = useMemo(() => buildMapHtml(vendors, lang as any), [vendors, lang]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: luxe.bg }} edges={["top"]}>
      <ScreenHeader
        title={lang === "fr" ? "Carte des prestataires" : "Vendor Map"}
        subtitle={lang === "fr" ? `${vendors.length} sur la carte` : `${vendors.length} on the map`}
        onBack={() => router.back()}
      />
      <View style={{ flex: 1 }}>
        {Platform.OS === "web" ? (
          // @ts-ignore
          <iframe srcDoc={html} style={{ width: "100%", height: "100%", border: 0 }} title="vendor-map" />
        ) : (
          <WebView originWhitelist={["*"]} source={{ html }} style={{ flex: 1 }} />
        )}
      </View>
      <View style={s.banner}>
        <Text style={s.bannerTxt}>
          {lang === "fr"
            ? "Touchez une épingle pour voir les détails du prestataire"
            : "Tap a pin to see vendor details"}
        </Text>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  banner: { padding: 10, backgroundColor: "#fff", borderTopWidth: 1, borderTopColor: luxe.borderSoft, alignItems: "center" },
  bannerTxt: { fontSize: 11, color: luxe.textMuted, fontStyle: "italic" },
});
