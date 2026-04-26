import { supabase } from "@/integrations/supabase/client";

/** Update last_active_at for the current user's profile. Safe to call repeatedly. */
export async function pingPresence() {
  const { data } = await supabase.auth.getUser();
  if (!data.user) return;
  await supabase
    .from("profiles")
    .update({ last_active_at: new Date().toISOString() })
    .eq("user_id", data.user.id);
}

/** Returns true if the profile was active within the last `minutes` minutes. */
export function isOnline(lastActiveAt: string | null | undefined, minutes = 5) {
  if (!lastActiveAt) return false;
  const t = new Date(lastActiveAt).getTime();
  if (Number.isNaN(t)) return false;
  return Date.now() - t < minutes * 60 * 1000;
}

/** Human-friendly "last seen" string. */
export function formatLastSeen(lastActiveAt: string | null | undefined): string {
  if (!lastActiveAt) return "Last seen recently";
  const t = new Date(lastActiveAt).getTime();
  if (Number.isNaN(t)) return "Last seen recently";
  const diffMs = Date.now() - t;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "Online";
  if (mins < 60) return `Last seen ${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `Last seen ${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `Last seen ${days}d ago`;
  const weeks = Math.floor(days / 7);
  if (weeks < 4) return `Last seen ${weeks}w ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `Last seen ${months}mo ago`;
  return `Last seen ${Math.floor(days / 365)}y ago`;
}
