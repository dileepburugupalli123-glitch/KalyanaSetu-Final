import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type VerificationStatus = Database["public"]["Enums"]["verification_status"];
export type CasteRequestStatus = Database["public"]["Enums"]["caste_request_status"];
export type ReportStatus = Database["public"]["Enums"]["report_status"];

export async function isCurrentUserAdmin(): Promise<boolean> {
  const { data: sessionData } = await supabase.auth.getSession();
  if (!sessionData.session) return false;
  const { data } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", sessionData.session.user.id)
    .eq("role", "admin")
    .maybeSingle();
  return !!data;
}

/* --------------------------------- Verifications --------------------------------- */

export async function listProfilesByVerification(status: VerificationStatus) {
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "id, profile_code, full_name, gender, dob, city, state, country, religion, verification_status, verification_notes, created_at",
    )
    .eq("verification_status", status)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function setVerificationStatus(
  profileId: string,
  status: VerificationStatus,
  notes?: string | null,
) {
  const patch: { verification_status: VerificationStatus; verification_notes?: string | null } = {
    verification_status: status,
  };
  if (notes !== undefined) patch.verification_notes = notes;
  const { error } = await supabase.from("profiles").update(patch).eq("id", profileId);
  if (error) throw error;
}

export async function getProfilePrimaryPhotoSigned(profileId: string) {
  const { data } = await supabase
    .from("profile_photos")
    .select("storage_path")
    .eq("profile_id", profileId)
    .order("is_primary", { ascending: false })
    .order("sort_order", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (!data?.storage_path) return null;
  const { data: signed } = await supabase.storage
    .from("profile-photos")
    .createSignedUrl(data.storage_path, 60 * 60);
  return signed?.signedUrl ?? null;
}

/* --------------------------------- Caste requests -------------------------------- */

export async function listCasteRequests(status: CasteRequestStatus) {
  const { data, error } = await supabase
    .from("caste_requests")
    .select("*")
    .eq("status", status)
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function approveCasteRequest(req: {
  id: string;
  requested_name: string;
  religion: string;
  region: string | null;
}) {
  // Insert (or no-op) into castes
  const { error: insErr } = await supabase.from("castes").insert({
    name: req.requested_name,
    religion: req.religion,
    region: req.region,
    is_approved: true,
  });
  // ignore unique violation if same name+religion already exists
  if (insErr && !/duplicate|unique/i.test(insErr.message)) throw insErr;

  const { error } = await supabase
    .from("caste_requests")
    .update({ status: "approved" })
    .eq("id", req.id);
  if (error) throw error;
}

export async function rejectCasteRequest(id: string, notes?: string) {
  const { error } = await supabase
    .from("caste_requests")
    .update({ status: "rejected", admin_notes: notes ?? null })
    .eq("id", id);
  if (error) throw error;
}

/* ------------------------------------ Reports ------------------------------------ */

export type ReportRow = Database["public"]["Tables"]["profile_reports"]["Row"] & {
  reported_profile?: { profile_code: string | null; full_name: string | null } | null;
};

export async function listReports(status: ReportStatus) {
  const { data, error } = await supabase
    .from("profile_reports")
    .select("*")
    .eq("status", status)
    .order("created_at", { ascending: false });
  if (error) throw error;
  const rows = (data ?? []) as ReportRow[];
  // Fetch reported profile codes/names in one extra query
  const ids = Array.from(new Set(rows.map((r) => r.reported_profile_id)));
  if (ids.length === 0) return rows;
  const { data: profs } = await supabase
    .from("profiles")
    .select("id, profile_code, full_name")
    .in("id", ids);
  const map = new Map((profs ?? []).map((p) => [p.id, p]));
  return rows.map((r) => ({
    ...r,
    reported_profile: map.get(r.reported_profile_id)
      ? {
          profile_code: map.get(r.reported_profile_id)!.profile_code,
          full_name: map.get(r.reported_profile_id)!.full_name,
        }
      : null,
  }));
}

export async function setReportStatus(
  id: string,
  status: ReportStatus,
  notes?: string | null,
) {
  const patch: { status: ReportStatus; admin_notes?: string | null } = { status };
  if (notes !== undefined) patch.admin_notes = notes;
  const { error } = await supabase.from("profile_reports").update(patch).eq("id", id);
  if (error) throw error;
}
