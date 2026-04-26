import { supabase } from "@/integrations/supabase/client";
import type { TablesUpdate } from "@/integrations/supabase/types";

export type PreferencesUpdate = TablesUpdate<"partner_preferences">;

async function getMyProfileId() {
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return null;
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, gender")
    .eq("user_id", userData.user.id)
    .maybeSingle();
  if (error) throw error;
  return profile;
}

export async function getMyPreferences() {
  const profile = await getMyProfileId();
  if (!profile) return null;

  const { data, error } = await supabase
    .from("partner_preferences")
    .select("*")
    .eq("profile_id", profile.id)
    .maybeSingle();
  if (error) throw error;
  return { preferences: data, profile };
}

export async function updateMyPreferences(patch: PreferencesUpdate) {
  const profile = await getMyProfileId();
  if (!profile) throw new Error("Profile missing — finish onboarding first.");

  const { data, error } = await supabase
    .from("partner_preferences")
    .update(patch)
    .eq("profile_id", profile.id)
    .select()
    .maybeSingle();
  if (error) throw error;
  return data;
}
