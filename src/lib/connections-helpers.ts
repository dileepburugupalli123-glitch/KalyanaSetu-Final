import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type InterestStatus = Database["public"]["Enums"]["interest_status"];

export async function getMyProfileId(): Promise<string | null> {
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return null;
  const { data } = await supabase
    .from("profiles")
    .select("id")
    .eq("user_id", userData.user.id)
    .maybeSingle();
  return data?.id ?? null;
}

/** Get my interest record for a specific receiver, if any. */
export async function getInterestTo(receiverProfileId: string) {
  const myId = await getMyProfileId();
  if (!myId) return null;
  const { data } = await supabase
    .from("profile_interests")
    .select("*")
    .eq("sender_profile_id", myId)
    .eq("receiver_profile_id", receiverProfileId)
    .maybeSingle();
  return data;
}

export async function sendInterest(receiverProfileId: string, message?: string) {
  const myId = await getMyProfileId();
  if (!myId) throw new Error("Sign in to send interest.");
  if (myId === receiverProfileId) throw new Error("You can't send interest to yourself.");
  // Upsert-style: if a withdrawn/declined row exists, reactivate it as pending
  const { data: existing } = await supabase
    .from("profile_interests")
    .select("id, status")
    .eq("sender_profile_id", myId)
    .eq("receiver_profile_id", receiverProfileId)
    .maybeSingle();
  if (existing) {
    const { error } = await supabase
      .from("profile_interests")
      .update({ status: "pending", message: message ?? null })
      .eq("id", existing.id);
    if (error) throw error;
    return;
  }
  const { error } = await supabase.from("profile_interests").insert({
    sender_profile_id: myId,
    receiver_profile_id: receiverProfileId,
    message: message ?? null,
  });
  if (error) throw error;
}

export async function withdrawInterest(interestId: string) {
  const { error } = await supabase
    .from("profile_interests")
    .update({ status: "withdrawn" })
    .eq("id", interestId);
  if (error) throw error;
}

/** Accept a received interest */
export const acceptInterest = (interestId: string) => respondToInterest(interestId, "accepted");

/** Decline a received interest */
export const declineInterest = (interestId: string) => respondToInterest(interestId, "declined");

export async function respondToInterest(
  interestId: string,
  status: "accepted" | "declined",
) {
  const { error } = await supabase
    .from("profile_interests")
    .update({ status })
    .eq("id", interestId);
  if (error) throw error;
}

export type OtherProfileSummary = {
  id: string | null;
  profile_code: string | null;
  full_name: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  religion: string | null;
  dob: string | null;
  height_cm: number | null;
  verification_status: string | null;
  last_active_at: string | null;
};

export type InboxRow = {
  id: string;
  status: InterestStatus;
  message: string | null;
  created_at: string;
  updated_at: string;
  other: OtherProfileSummary | null;
};

async function listInterestsByDirection(direction: "received" | "sent") {
  const myId = await getMyProfileId();
  if (!myId) return [] as InboxRow[];
  const isReceived = direction === "received";
  const filterCol = isReceived ? "receiver_profile_id" : "sender_profile_id";

  const { data: rows, error } = await supabase
    .from("profile_interests")
    .select("id, status, message, created_at, updated_at, sender_profile_id, receiver_profile_id")
    .eq(filterCol, myId)
    .order("created_at", { ascending: false });
  if (error) throw error;

  const otherIds = Array.from(new Set(
    (rows ?? []).map((r) => isReceived ? r.sender_profile_id : r.receiver_profile_id)
  )).filter(id => id !== myId);
  if (otherIds.length === 0) return [];

  const { data: others } = await supabase
    .from("public_profiles")
    .select("id, profile_code, full_name, city, state, country, religion, dob, height_cm, verification_status, last_active_at")
    .in("id", otherIds);

  const byId = new Map((others ?? []).map((p) => [p.id, p]));
  return (rows ?? []).map((r) => ({
    id: r.id,
    status: r.status,
    message: r.message,
    created_at: r.created_at,
    updated_at: r.updated_at,
    other: byId.get(isReceived ? r.sender_profile_id : r.receiver_profile_id) ?? null,
  })) as InboxRow[];
}

export const listReceivedInterests = () => listInterestsByDirection("received");
export const listSentInterests = () => listInterestsByDirection("sent");

/** Shortlist helpers */
export async function isShortlisted(otherProfileId: string) {
  const myId = await getMyProfileId();
  if (!myId) return false;
  const { data } = await supabase
    .from("profile_shortlists")
    .select("id")
    .eq("owner_profile_id", myId)
    .eq("shortlisted_profile_id", otherProfileId)
    .maybeSingle();
  return !!data;
}

export async function toggleShortlist(otherProfileId: string) {
  const myId = await getMyProfileId();
  if (!myId) throw new Error("Sign in to shortlist.");
  const { data: existing } = await supabase
    .from("profile_shortlists")
    .select("id")
    .eq("owner_profile_id", myId)
    .eq("shortlisted_profile_id", otherProfileId)
    .maybeSingle();
  if (existing) {
    const { error } = await supabase.from("profile_shortlists").delete().eq("id", existing.id);
    if (error) throw error;
    return false;
  }
  const { error } = await supabase.from("profile_shortlists").insert({
    owner_profile_id: myId,
    shortlisted_profile_id: otherProfileId,
  });
  if (error) throw error;
  return true;
}

export async function listMyShortlist(): Promise<OtherProfileSummary[]> {
  const myId = await getMyProfileId();
  if (!myId) return [];
  const { data: rows } = await supabase
    .from("profile_shortlists")
    .select("shortlisted_profile_id, created_at")
    .eq("owner_profile_id", myId)
    .order("created_at", { ascending: false });
  const ids = (rows ?? []).map((r) => r.shortlisted_profile_id);
  if (ids.length === 0) return [];
  const { data: others } = await supabase
    .from("public_profiles")
    .select("id, profile_code, full_name, city, state, country, religion, dob, height_cm, verification_status, last_active_at")
    .in("id", ids);
  const byId = new Map((others ?? []).map((p) => [p.id, p as OtherProfileSummary]));
  return ids.map((id) => byId.get(id)).filter((p): p is OtherProfileSummary => !!p);
}

/** Returns true if there is at least one accepted interest in either direction
 *  between the current user and the given profile. */
export async function hasMutualAcceptedInterest(otherProfileId: string): Promise<boolean> {
  const myId = await getMyProfileId();
  if (!myId) return false;
  const { data } = await supabase
    .from("profile_interests")
    .select("id, status, sender_profile_id, receiver_profile_id")
    .or(
      `and(sender_profile_id.eq.${myId},receiver_profile_id.eq.${otherProfileId}),and(sender_profile_id.eq.${otherProfileId},receiver_profile_id.eq.${myId})`,
    )
    .eq("status", "accepted")
    .limit(1);
  return !!(data && data.length > 0);
}
