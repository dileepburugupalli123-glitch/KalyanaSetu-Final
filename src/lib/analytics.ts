import { supabase } from "@/integrations/supabase/client";

/**
 * Lightweight analytics: logs to our own analytics_events table AND
 * forwards to Google Analytics 4 (gtag) if available on window.
 *
 * Fire-and-forget — never throws, never blocks UI.
 */

export type EventName =
  | "user_signup"
  | "user_login"
  | "profile_completed"
  | "profile_viewed"
  | "interest_sent"
  | "match_viewed"
  | "search_performed"
  | "referral_link_copied"
  | "referral_shared"
  | "profile_shared"
  | "preferences_updated"
  | "empty_state_shown";

type Props = Record<string, string | number | boolean | null | undefined>;

function getSessionId(): string {
  if (typeof window === "undefined") return "ssr";
  try {
    let id = window.sessionStorage.getItem("ks_session_id");
    if (!id) {
      id = `s_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
      window.sessionStorage.setItem("ks_session_id", id);
    }
    return id;
  } catch {
    return "anon";
  }
}

declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    gtag?: (...args: any[]) => void;
    dataLayer?: unknown[];
  }
}

export async function trackEvent(name: EventName, properties: Props = {}): Promise<void> {
  try {
    // 1) GA4 (if loaded)
    if (typeof window !== "undefined" && typeof window.gtag === "function") {
      window.gtag("event", name, properties);
    }

    // 2) Our DB
    const { data: userData } = await supabase.auth.getUser();
    const userId = userData.user?.id ?? null;

    await supabase.from("analytics_events").insert({
      user_id: userId,
      event_name: name,
      properties: properties as never,
      session_id: getSessionId(),
      path: typeof window !== "undefined" ? window.location.pathname : null,
      referrer: typeof document !== "undefined" ? document.referrer || null : null,
      user_agent: typeof navigator !== "undefined" ? navigator.userAgent : null,
    });
  } catch {
    // Swallow — analytics must never break UX.
  }
}
