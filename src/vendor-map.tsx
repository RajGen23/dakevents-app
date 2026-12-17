// Cross-platform mini map used inside the vendor profile page.
// Uses Leaflet + OpenStreetMap tiles inside a self-contained HTML document:
//   - Web: rendered through an <iframe srcDoc=…>.
//   - Native (Expo Go / iOS / Android): rendered inside a WebView.
// No API key required — the previous Google `output=embed` URL was rejected
// by Google inside native WebViews ("Google Maps Platform rejected your
// request"), which left the map blank on installed devices.

import React from "react";
import { Platform, View, StyleSheet } from "react-native";

type Props = {
  lat?: number | null;
  lng?: number | null;
  address?: string | null;
  height?: number;
  radius?: number;
};

function buildMapHtml({ lat, lng, address }: Props): string {
  const hasCoords =
    typeof lat === "number" && typeof lng === "number" &&
    !Number.isNaN(lat) && !Number.isNaN(lng);
  const q = ((address || "").trim() || "Abidjan, Côte d'Ivoire").replace(/["\\]/g, "");
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>
  html, body, #map { height: 100%; margin: 0; background: #EFEAE3; }
  .err { font: 12px -apple-system, sans-serif; color: #8A8178; text-align: center; padding-top: 40%; }
</style>
</head>
<body>
<div id="map"></div>
<script>
  function initMap(lat, lng, zoom) {
    var map = L.map('map', { attributionControl: false, zoomControl: true, scrollWheelZoom: false })
      .setView([lat, lng], zoom);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);
    L.circleMarker([lat, lng], {
      radius: 9, color: '#ffffff', weight: 3, fillColor: '#D6577A', fillOpacity: 1
    }).addTo(map);
  }
  var HAS = ${hasCoords ? "true" : "false"};
  if (HAS) {
    initMap(${hasCoords ? lat : 0}, ${hasCoords ? lng : 0}, 15);
  } else {
    fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent("${q}"))
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d && d[0]) initMap(parseFloat(d[0].lat), parseFloat(d[0].lon), 13);
        else document.getElementById('map').innerHTML = '<div class="err">Localisation introuvable</div>';
      })
      .catch(function () {
        document.getElementById('map').innerHTML = '<div class="err">Carte indisponible</div>';
      });
  }
</script>
</body>
</html>`;
}

export default function VendorMap({ lat, lng, address, height = 220, radius = 16 }: Props) {
  const html = buildMapHtml({ lat, lng, address });

  if (Platform.OS === "web") {
    // React Native Web ignores unknown JSX tags, so drop to createElement.
    return (
      <View style={[styles.wrap, { height, borderRadius: radius }]}>
        {React.createElement("iframe", {
          srcDoc: html,
          style: {
            border: 0,
            width: "100%",
            height: "100%",
            display: "block",
          },
          loading: "lazy",
          title: "Vendor map",
        })}
      </View>
    );
  }

  // Native: dynamically require the WebView so the web bundle stays small.
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { WebView } = require("react-native-webview");
  return (
    <View style={[styles.wrap, { height, borderRadius: radius }]}>
      <WebView
        source={{ html, baseUrl: "https://dakevents.ci" }}
        style={{ flex: 1 }}
        originWhitelist={["*"]}
        javaScriptEnabled
        domStorageEnabled
        mixedContentMode="always"
        setSupportMultipleWindows={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    width: "100%",
    overflow: "hidden",
    backgroundColor: "#EFEAE3",
  },
});
