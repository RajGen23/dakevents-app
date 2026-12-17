// Theme constants for DakEvents — pink & purple gradients.
export const colors = {
  primary: "#9B63FF",
  pink: "#FF85A2",
  gradient: ["#FF85A2", "#9B63FF"] as const,
  gradientReverse: ["#9B63FF", "#FF85A2"] as const,
  lightWash: "#F9F3FF",
  gold: "#D4AF37",
  bg: "#FCFAFB",
  card: "#FFFFFF",
  textHeading: "#2D1E2D",
  textBody: "#645A64",
  textMuted: "#9A909A",
  textInverse: "#FFFFFF",
  borderSubtle: "#F0E8F0",
  borderActive: "#E2B0FF",
  success: "#10B981",
  error: "#EF4444",
  overlay: "rgba(45, 30, 45, 0.45)",
};

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const shadows = {
  card: {
    shadowColor: "#9B63FF",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 20,
    elevation: 3,
  },
  button: {
    shadowColor: "#FF85A2",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 5,
  },
};

export const fonts = {
  serif: "serif",
  sans: "System",
};

// Brand
export const LOGO_URL =
  "https://customer-assets.emergentagent.com/job_shaadi-connect-27/artifacts/qs5p6aml_1-logo-slogan-600x216.webp";
// Bundled logo — guaranteed to render on native builds (no network needed).
export const LOGO_LOCAL = require("../assets/images/dakevents-logo.png");

// Hero banner imagery for the home dashboard carousel.
export const HERO_BANNERS = [
  "https://images.pexels.com/photos/30439697/pexels-photo-30439697.jpeg",
  "https://images.pexels.com/photos/20499528/pexels-photo-20499528.jpeg",
  "https://images.pexels.com/photos/32476128/pexels-photo-32476128.jpeg",
  "https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=1200",
  "https://images.unsplash.com/photo-1519741497674-611481863552?w=1200",
];

// ─────────────────────────────────────────────────────────────────────────
// LUXE palette — soft white / blush pink / beige used by the redesigned
// user Home screen ONLY. The rest of the app continues to use the legacy
// pink/purple gradient defined above.
// ─────────────────────────────────────────────────────────────────────────
export const luxe = {
  bg: "#FFFAF9",
  card: "#FFFFFF",
  blush: "#F8D7DA",
  blushSoft: "#FBEAEC",
  blushWash: "#FDF4F5",
  beige: "#F5EFE7",
  beigeWarm: "#EDE3D2",
  rose: "#D6577A",
  roseDeep: "#B83E5F",
  roseSoft: "#E8A5B0",
  textHeading: "#1F1A1B",
  textBody: "#5C5052",
  textMuted: "#9F9398",
  border: "#F2E6E2",
  borderSoft: "#F8EFEC",
  goldSoft: "#D9B68E",
  shadow: "rgba(214,87,122,0.10)",
} as const;

// Luxury imagery curated for the redesigned home screen.
export const LUXE_HERO =
  "https://images.unsplash.com/photo-1523438885200-e635ba2c371e?w=1600&q=80";

export const LUXE_VENUE_THUMBS = [
  "https://images.unsplash.com/photo-1640439505734-3851b53e5035?w=900&q=80",
  "https://images.unsplash.com/photo-1537274385128-70bd700a529c?w=900&q=80",
  "https://images.unsplash.com/photo-1712314947761-a8d718bd8c32?w=900&q=80",
  "https://images.unsplash.com/photo-1619631428133-e292eeaf53da?w=900&q=80",
];

export const LUXE_PROMO_BG =
  "https://images.unsplash.com/photo-1658035418696-84621e282fb0?w=1200&q=80";

// Full-screen hero slideshow images uploaded by the brand owner.
// Bundled locally (JPEG) so they render instantly on native builds with
// zero network dependency — remote WebP was unreliable on device.
export const HERO_SLIDESHOW_IMAGES = [
  require("../assets/images/hero-1.jpg"),
  require("../assets/images/hero-2.jpg"),
  require("../assets/images/hero-3.jpg"),
  require("../assets/images/hero-4.jpg"),
];

// Bottom-of-home large promotional image (luxury wedding decor).
export const BOTTOM_PROMO_IMAGE =
  "https://images.unsplash.com/photo-1519741497674-611481863552?w=1600&q=80";

// Promotional banners for the auto-sliding home carousel. Each banner
// deep-links to a real offer (or the full offers list).
export const LUXE_PROMO_BANNERS = [
  {
    image: "https://images.unsplash.com/photo-1658035418696-84621e282fb0?w=1200&q=80",
    titleKey: "promo_1_title",
    subKey: "promo_1_sub",
    ctaKey: "promo_cta",
    tint: "rgba(248,215,218,0.55)",
    target: "/offers",
  },
  {
    image: "https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?w=1200&q=80",
    titleKey: "promo_2_title",
    subKey: "promo_2_sub",
    ctaKey: "promo_cta",
    tint: "rgba(245,239,231,0.55)",
    target: "/offer/off_venues20",
  },
  {
    image: "https://images.unsplash.com/photo-1519225421980-715cb0215aed?w=1200&q=80",
    titleKey: "promo_3_title",
    subKey: "promo_3_sub",
    ctaKey: "promo_cta",
    tint: "rgba(217,182,142,0.45)",
    target: "/offer/off_photo15",
  },
];
