/**
 * Build a shareable, absolute URL for a profile or referral.
 * Falls back gracefully when running on the server.
 */
function origin(): string {
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return "https://kalyanasetu.com";
}

export function profileShareUrl(profileCode: string, referralCode?: string | null): string {
  const base = `${origin()}/profile/${encodeURIComponent(profileCode)}`;
  return referralCode ? `${base}?ref=${encodeURIComponent(referralCode)}` : base;
}

export function referralShareUrl(referralCode: string): string {
  return `${origin()}/?ref=${encodeURIComponent(referralCode)}`;
}

export function whatsappShareLink(text: string, url: string): string {
  const msg = `${text} ${url}`;
  return `https://wa.me/?text=${encodeURIComponent(msg)}`;
}

export const PROFILE_SHARE_MESSAGE =
  "Check this profile on KalyanaSetu – Connecting Hearts & Families";

export const REFERRAL_SHARE_MESSAGE =
  "Join me on KalyanaSetu — a trusted matrimony platform connecting hearts and families.";
