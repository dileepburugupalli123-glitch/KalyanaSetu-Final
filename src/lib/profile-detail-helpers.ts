import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type PublicProfile = Database["public"]["Views"]["public_profiles"]["Row"];

export type ProfilePhotoSigned = {
  id: string;
  storage_path: string;
  is_primary: boolean;
  sort_order: number;
  signedUrl: string | null;
};

export async function getProfileByCode(profileCode: string) {
  const { data, error } = await supabase
    .from("public_profiles")
    .select("*")
    .eq("profile_code", profileCode)
    .maybeSingle();
  if (error) throw error;
  return data as PublicProfile | null;
}

export async function getProfilePhotosSigned(
  profileId: string,
): Promise<ProfilePhotoSigned[]> {
  const { data, error } = await supabase
    .from("profile_photos")
    .select("id, storage_path, is_primary, sort_order")
    .eq("profile_id", profileId)
    .order("is_primary", { ascending: false })
    .order("sort_order", { ascending: true });
  if (error) throw error;
  const rows = data ?? [];
  const withUrls = await Promise.all(
    rows.map(async (p) => {
      const { data: signed } = await supabase.storage
        .from("profile-photos")
        .createSignedUrl(p.storage_path, 60 * 60);
      return { ...p, signedUrl: signed?.signedUrl ?? null };
    }),
  );
  return withUrls;
}

export async function getCasteName(casteId: string | null | undefined) {
  if (!casteId) return null;
  const { data } = await supabase
    .from("castes")
    .select("name")
    .eq("id", casteId)
    .maybeSingle();
  return data?.name ?? null;
}

export async function getCurrentUserId() {
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

export type ReportReason = Database["public"]["Enums"]["report_reason"];

export async function submitProfileReport(input: {
  reportedProfileId: string;
  reason: ReportReason;
  details?: string;
}) {
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) throw new Error("Sign in to report this profile.");
  const { error } = await supabase.from("profile_reports").insert({
    reported_profile_id: input.reportedProfileId,
    reporter_user_id: userData.user.id,
    reason: input.reason,
    details: input.details ?? null,
  });
  if (error) throw error;
}

/** Fetch contact info (mobile) for a profile.
 *  Note: rely on RLS / explicit gating on the calling component before invoking this. */
export async function getProfileContact(profileId: string) {
  const { data, error } = await supabase
    .from("profiles")
    .select("mobile_country_code, mobile_number")
    .eq("id", profileId)
    .maybeSingle();
  if (error) throw error;
  return data;
}
