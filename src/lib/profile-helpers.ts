import { supabase } from "@/integrations/supabase/client";
import type { TablesUpdate } from "@/integrations/supabase/types";

export type ProfileUpdate = TablesUpdate<"profiles">;

export const ONBOARDING_TOTAL_STEPS = 6;

export type OnboardingStep = 1 | 2 | 3 | 4 | 5 | 6;

export const STEP_TITLES: Record<OnboardingStep, string> = {
  1: "About you",
  2: "Location",
  3: "Religion & community",
  4: "Religious / horoscope info",
  5: "Education, career & family",
  6: "About me",
};

/** Sum of weights = 100. */
const STEP_WEIGHTS: Record<OnboardingStep, number> = {
  1: 20,
  2: 15,
  3: 15,
  4: 15,
  5: 20,
  6: 15,
};

type ProfileLike = Record<string, unknown> & {
  full_name?: string | null;
  gender?: string | null;
  dob?: string | null;
  height_cm?: number | null;
  marital_status?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  religion?: string | null;
  caste_id?: string | null;
  mother_tongue?: string | null;
  education?: string | null;
  profession?: string | null;
  annual_income?: string | null;
  family_type?: string | null;
  family_status?: string | null;
  diet?: string | null;
  smoking?: string | null;
  drinking?: string | null;
  about_me?: string | null;
};

const stepFields: Record<OnboardingStep, (keyof ProfileLike)[]> = {
  1: ["full_name", "gender", "dob", "height_cm", "marital_status"],
  2: ["country", "state", "city"],
  3: ["religion", "caste_id", "mother_tongue"],
  4: ["star" as keyof ProfileLike, "raasi" as keyof ProfileLike, "kuja_dosham" as keyof ProfileLike],
  5: ["education", "profession", "family_type", "diet"],
  6: ["about_me"],
};

export function computeCompletePct(profile: ProfileLike): number {
  let pct = 0;
  (Object.keys(stepFields) as unknown as OnboardingStep[]).forEach((step) => {
    const fields = stepFields[step];
    const filled = fields.filter((f) => {
      const v = profile[f];
      return v !== null && v !== undefined && String(v).trim() !== "";
    }).length;
    pct += (filled / fields.length) * STEP_WEIGHTS[step];
  });
  return Math.round(pct);
}

export async function getMyProfile() {
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return null;
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", userData.user.id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function updateMyProfile(patch: ProfileUpdate) {
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) throw new Error("Not signed in");
  const { data: existing } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", userData.user.id)
    .maybeSingle();
  const combined = { ...(existing ?? {}), ...patch } as ProfileLike;
  const merged: ProfileUpdate = {
    ...patch,
    profile_complete_pct: computeCompletePct(combined),
  };

  const { data, error } = await supabase
    .from("profiles")
    .update(merged)
    .eq("user_id", userData.user.id)
    .select()
    .maybeSingle();
  if (error) throw error;
  return data;
}
