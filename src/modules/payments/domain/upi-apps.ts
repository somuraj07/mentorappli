/**
 * One-tap UPI app links, built from the gateway's NPCI link
 * (upi://pay?pa=…&pn=…&am=…&cu=INR&tn=<ref>).
 *
 * The fields are parsed, validated and re-encoded here, never passed through,
 * so a malformed or hostile gateway response can't become a javascript: or
 * other link. am (exact amount, paise included) and tn (the reference) are
 * what the gateway matches the bank alert on, so both are always kept.
 */

export type Platform = "android" | "ios" | "other";

export interface UpiParams {
  pa: string;
  pn: string;
  am: string;
  cu: "INR";
  tn: string;
}

export interface UpiAppLink {
  id: "gpay" | "phonepe" | "paytm" | "bhim" | "any";
  label: string;
  href: string;
}

const VPA = /^[a-z0-9._-]{2,256}@[a-z][a-z0-9.-]{1,64}$/i;
const AMOUNT = /^\d{1,8}\.\d{2}$/;
const REF = /^[A-Z0-9]{4,35}$/i;

/** Parses and validates a gateway UPI link. Returns null for anything unexpected. */
export function parseUpiLink(link: string | null | undefined): UpiParams | null {
  if (!link || !link.toLowerCase().startsWith("upi://pay?")) return null;
  const q = new URLSearchParams(link.slice(link.indexOf("?") + 1));
  const pa = q.get("pa") ?? "";
  const pn = (q.get("pn") ?? "").slice(0, 60);
  const am = q.get("am") ?? "";
  const tn = q.get("tn") ?? "";
  const cu = q.get("cu") ?? "INR";
  if (!VPA.test(pa) || !AMOUNT.test(am) || !REF.test(tn) || cu !== "INR") return null;
  return { pa, pn, am, cu: "INR", tn };
}

const query = (p: UpiParams) => {
  const enc = (v: string) => encodeURIComponent(v).replace(/%40/g, "@");
  return `pa=${enc(p.pa)}&pn=${enc(p.pn)}&am=${p.am}&cu=${p.cu}&tn=${enc(p.tn)}`;
};

const ANDROID_PACKAGES = {
  gpay: "com.google.android.apps.nbu.paisa.user",
  phonepe: "com.phonepe.app",
  paytm: "net.one97.paytm",
  bhim: "in.org.npci.upiapp",
} as const;

const LABEL = { gpay: "Google Pay", phonepe: "PhonePe", paytm: "Paytm", bhim: "BHIM" } as const;

/**
 * Links for each app on this platform, plus a generic "any UPI app" link.
 *   Android: intent:// URLs with the app's package. Chrome opens that app
 *            directly, or its Play Store page if it isn't installed.
 *   iOS:     each app's own URL scheme (iOS can't choose between upi:// handlers).
 *   Desktop: none; the page shows the QR code instead.
 */
export function upiAppLinks(p: UpiParams, platform: Platform): UpiAppLink[] {
  const q = query(p);
  const generic: UpiAppLink = { id: "any", label: "Other UPI app", href: `upi://pay?${q}` };

  if (platform === "android") {
    return [
      ...(Object.keys(ANDROID_PACKAGES) as (keyof typeof ANDROID_PACKAGES)[]).map((id) => ({
        id,
        label: LABEL[id],
        href: `intent://pay?${q}#Intent;scheme=upi;package=${ANDROID_PACKAGES[id]};end`,
      })),
      generic,
    ];
  }
  if (platform === "ios") {
    return [
      { id: "gpay", label: LABEL.gpay, href: `gpay://upi/pay?${q}` },
      { id: "phonepe", label: LABEL.phonepe, href: `phonepe://pay?${q}` },
      { id: "paytm", label: LABEL.paytm, href: `paytmmp://pay?${q}` },
      generic,
    ];
  }
  return [];
}

export function detectPlatform(userAgent: string): Platform {
  if (/android/i.test(userAgent)) return "android";
  if (/iphone|ipad|ipod/i.test(userAgent) || (/macintosh/i.test(userAgent) && /mobile/i.test(userAgent))) return "ios";
  return "other";
}
