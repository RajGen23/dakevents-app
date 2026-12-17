// Icon font loader for Expo apps.
//
// Background: On Expo Go (SDK 54), Metro's asset resolver can return 0-byte
// .ttf files for `@expo/vector-icons`, which makes the bundled fonts fail with
// `ExpoFontLoader.loadAsync has been rejected ... font file for Ionicons is
// empty`. To avoid that we fetch each icon font from a CDN at runtime — but
// only when running inside the Expo Go client. On native dev/prod builds and
// on web the package's autolinked/stubbed fonts work fine, so we pass an
// empty map and `useFonts` resolves immediately.
//
// Resilience: jsDelivr is preferred but we add unpkg as a fallback CDN. The
// loader also has a hard timeout — if both CDNs are blocked on the user's
// network we still let the app render (icons just won't show until next
// launch). Better than a permanent stuck splash screen.

import { useEffect, useState } from "react";
import Constants, { ExecutionEnvironment } from "expo-constants";
import * as Font from "expo-font";

const ICON_VECTOR_VERSION = "15.0.3";

const ICON_FAMILIES = [
  "AntDesign",
  "Entypo",
  "EvilIcons",
  "Feather",
  "FontAwesome",
  "FontAwesome5_Brands",
  "FontAwesome5_Regular",
  "FontAwesome5_Solid",
  "FontAwesome6_Brands",
  "FontAwesome6_Regular",
  "FontAwesome6_Solid",
  "Fontisto",
  "Foundation",
  "Ionicons",
  "MaterialCommunityIcons",
  "MaterialIcons",
  "Octicons",
  "SimpleLineIcons",
  "Zocial",
] as const;

type IconFamily = (typeof ICON_FAMILIES)[number];

const CDNS = [
  (f: string) =>
    `https://cdn.jsdelivr.net/npm/@expo/vector-icons@${ICON_VECTOR_VERSION}/build/vendor/react-native-vector-icons/Fonts/${f}.ttf`,
  (f: string) =>
    `https://unpkg.com/@expo/vector-icons@${ICON_VECTOR_VERSION}/build/vendor/react-native-vector-icons/Fonts/${f}.ttf`,
];

// Try each CDN in order; resolve as soon as one works, otherwise reject.
async function loadFamily(family: IconFamily): Promise<void> {
  let lastErr: unknown = null;
  for (const buildUrl of CDNS) {
    try {
      await Font.loadAsync({ [family]: buildUrl(family) });
      return;
    } catch (e) {
      lastErr = e;
    }
  }
  // eslint-disable-next-line no-console
  console.warn(`[icon-fonts] Failed to load ${family} from all CDNs:`, lastErr);
  throw lastErr;
}

export const useIconFonts = (): readonly [boolean, Error | null] => {
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    // Only Expo Go needs the runtime CDN fetch; native builds and web work
    // with the bundled / web-stubbed fonts.
    if (Constants.executionEnvironment !== ExecutionEnvironment.StoreClient) {
      setLoaded(true);
      return;
    }

    let cancelled = false;
    // Hard timeout so a flaky network never stalls the splash screen forever.
    const timer = setTimeout(() => {
      if (!cancelled) {
        // eslint-disable-next-line no-console
        console.warn("[icon-fonts] Timed out — continuing without all fonts");
        setLoaded(true);
      }
    }, 12000);

    (async () => {
      // Settle all families in parallel; a single failure doesn't block the
      // others. We always flip to `loaded` so the app can render.
      const results = await Promise.allSettled(ICON_FAMILIES.map(loadFamily));
      if (cancelled) return;
      const failures = results.filter((r) => r.status === "rejected");
      if (failures.length === ICON_FAMILIES.length) {
        // Every font failed → surface as an error so the layout can decide.
        setError(new Error("Failed to load any icon font from CDNs"));
      }
      setLoaded(true);
    })();

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  return [loaded, error] as const;
};
