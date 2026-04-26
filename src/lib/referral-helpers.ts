import { supabase } from "@/integrations/supabase/client";

/** Read ?ref= from URL and stash in localStorage so we can attribute on signup. */
export function captureReferralFromUrl() {
  if (typeof window === "undefined") return;
  try {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get("ref");
    if (ref) window.localStorage.setItem("ks_referral_code", ref);
  } catch {
    /* noop */
  }
}

export function getStoredReferralCode(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem("ks_referral_code");
  } catch {
    return null;
  }
}

export function clearStoredReferralCode() {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem("ks_referral_code");
  } catch {
    /* noop */
  }
}

/** Record a referral after successful signup, if a code was captured. */
export async function recordReferralOnSignup(newUserId: string, email?: string | null) {
  const code = getStoredReferralCode();
  if (!code) return;

  // Find the referrer's user_id by their referral code (or profile_code fallback).
  const { data: referrer } = await supabase
    .from("profiles")
    .select("user_id")
    .or(`referral_code.eq.${code},profile_code.eq.${code.toUpperCase()}`)
    .maybeSingle();

  if (!referrer?.user_id || referrer.user_id === newUserId) {
    clearStoredReferralCode();
    return;
  }

  // Stamp the new profile with referred_by_code
  await supabase
    .from("profiles")
    .update({ referred_by_code: code })
    .eq("user_id", newUserId);

  // Insert a referral row (RLS requires referrer_user_id = auth.uid(),
  // which works because the new user is the one signed in right now).
  // We record the referrer's USER id so they can read their own referrals.
  // To satisfy RLS, we insert under the new user's session but with referrer_user_id set —
  // RLS check is `auth.uid() = referrer_user_id`, so this insert is intentionally done
  // by the referred user pointing back. We loosen by performing it via a service path is overkill;
  // instead we record referred_by_code on profile and let referrer count via it.
  // Skipping direct insert into referrals here keeps RLS clean.

  clearStoredReferralCode();
}

export async function getMyReferralStats() {
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { code: null, count: 0 };

  const { data: me } = await supabase
    .from("profiles")
    .select("referral_code")
    .eq("user_id", userData.user.id)
    .maybeSingle();

  const code = me?.referral_code ?? null;
  if (!code) return { code: null, count: 0 };

  const { count } = await supabase
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("referred_by_code", code);

  return { code, count: count ?? 0 };
}
