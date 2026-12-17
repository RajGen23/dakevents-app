// Switches and addresses that decide what a store build shows.

// Paid tickets and the paid 3D invitation stay hidden until a real payment
// provider is connected (also set PAYMENTS_ENABLED=true on the backend).
export const PAYMENTS_ENABLED = process.env.EXPO_PUBLIC_PAYMENTS_ENABLED === "true";

// The live server is the default so that a build can never ship without one:
// some build tools ignore the env block in eas.json.
export const BACKEND_URL =
  process.env.EXPO_PUBLIC_BACKEND_URL || "https://dakevents-api-production.up.railway.app";

export const PRIVACY_URL = `${BACKEND_URL}/privacy`;
export const TERMS_URL = "https://dakevents.ci/conditions-generales-dutilisation/";
export const SUPPORT_EMAIL = "info@dakevents.ci";

/** Page that guests open from a shared invitation link or QR code. */
export const invitationUrl = (slug: string) => `${BACKEND_URL}/i/${slug}`;
