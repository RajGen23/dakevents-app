// Switches and addresses that decide what a store build shows.

// Paid tickets and the paid 3D invitation stay hidden until a real payment
// provider is connected (also set PAYMENTS_ENABLED=true on the backend).
export const PAYMENTS_ENABLED = process.env.EXPO_PUBLIC_PAYMENTS_ENABLED === "true";

const SITE = process.env.EXPO_PUBLIC_BACKEND_URL;

export const PRIVACY_URL = `${SITE}/privacy`;
export const TERMS_URL = "https://dakevents.ci/conditions-generales-dutilisation/";
export const SUPPORT_EMAIL = "info@dakevents.ci";

/** Page that guests open from a shared invitation link or QR code. */
export const invitationUrl = (slug: string) => `${SITE}/i/${slug}`;
