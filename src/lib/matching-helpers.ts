import { supabase } from "@/integrations/supabase/client";
import { ageFromDob } from "./search-helpers";
import type { PublicProfile } from "./profile-detail-helpers";
import { getMyProfileId } from "./connections-helpers";

export type PreferenceCheck = {
  label: string;
  yourValue: string;
  theirPref: string;
  matched: boolean;
  applicable: boolean;
};

export type PreferenceMatchResult = {
  total: number;
  matched: number;
  checks: PreferenceCheck[];
};

type Prefs = {
  age_min: number | null;
  age_max: number | null;
  height_min_cm: number | null;
  height_max_cm: number | null;
  religions: string[] | null;
  caste_ids: string[] | null;
  mother_tongues: string[] | null;
  countries: string[] | null;
  marital_statuses: string[] | null;
  physical_statuses: string[] | null;
  diet_pref: string | null;
  educations: string[] | null;
};

function check(
  label: string,
  yourValue: string | null | undefined,
  theirPref: string | null,
  matched: boolean,
  applicable = true,
): PreferenceCheck {
  return {
    label,
    yourValue: yourValue ?? "—",
    theirPref: theirPref ?? "Any",
    matched,
    applicable,
  };
}

function inRange(value: number | null, min: number | null, max: number | null) {
  if (value == null) return false;
  if (min != null && value < min) return false;
  if (max != null && value > max) return false;
  return true;
}

/** Compare the viewer's profile against the target profile owner's preferences. */
export async function comparePreferences(
  viewerProfile: PublicProfile | null,
  targetProfileId: string,
): Promise<PreferenceMatchResult | null> {
  if (!viewerProfile) return null;

  const { data: prefs, error } = await supabase
    .from("partner_preferences")
    .select(
      "age_min, age_max, height_min_cm, height_max_cm, religions, caste_ids, mother_tongues, countries, marital_statuses, physical_statuses, diet_pref, educations",
    )
    .eq("profile_id", targetProfileId)
    .maybeSingle();
  if (error) throw error;
  if (!prefs) return null;

  const p = prefs as Prefs;
  const checks: PreferenceCheck[] = [];

  // Age
  const myAge = ageFromDob(viewerProfile.dob);
  if (p.age_min != null || p.age_max != null) {
    checks.push(
      check(
        "Age",
        myAge != null ? `${myAge} yrs` : null,
        `${p.age_min ?? "any"} – ${p.age_max ?? "any"} yrs`,
        inRange(myAge, p.age_min, p.age_max),
      ),
    );
  }

  // Height
  if (p.height_min_cm != null || p.height_max_cm != null) {
    checks.push(
      check(
        "Height",
        viewerProfile.height_cm ? `${viewerProfile.height_cm} cm` : null,
        `${p.height_min_cm ?? "any"} – ${p.height_max_cm ?? "any"} cm`,
        inRange(viewerProfile.height_cm ?? null, p.height_min_cm, p.height_max_cm),
      ),
    );
  }

  // Religion
  if (p.religions?.length) {
    checks.push(
      check(
        "Religion",
        viewerProfile.religion,
        p.religions.join(", "),
        !!viewerProfile.religion && p.religions.includes(viewerProfile.religion),
      ),
    );
  }

  // Caste
  if (p.caste_ids?.length) {
    checks.push(
      check(
        "Community",
        viewerProfile.caste_id ? "Your community" : null,
        `${p.caste_ids.length} preferred`,
        !!viewerProfile.caste_id && p.caste_ids.includes(viewerProfile.caste_id),
      ),
    );
  }

  // Mother tongue
  if (p.mother_tongues?.length) {
    checks.push(
      check(
        "Mother tongue",
        viewerProfile.mother_tongue,
        p.mother_tongues.join(", "),
        !!viewerProfile.mother_tongue && p.mother_tongues.includes(viewerProfile.mother_tongue),
      ),
    );
  }

  // Country
  if (p.countries?.length) {
    checks.push(
      check(
        "Country",
        viewerProfile.country,
        p.countries.join(", "),
        !!viewerProfile.country && p.countries.includes(viewerProfile.country),
      ),
    );
  }

  // Marital
  if (p.marital_statuses?.length) {
    checks.push(
      check(
        "Marital status",
        viewerProfile.marital_status,
        p.marital_statuses.join(", "),
        !!viewerProfile.marital_status && p.marital_statuses.includes(viewerProfile.marital_status),
      ),
    );
  }

  // Physical
  if (p.physical_statuses?.length) {
    checks.push(
      check(
        "Physical status",
        viewerProfile.physical_status,
        p.physical_statuses.join(", "),
        !!viewerProfile.physical_status &&
          p.physical_statuses.includes(viewerProfile.physical_status),
      ),
    );
  }

  // Diet
  if (p.diet_pref) {
    checks.push(
      check(
        "Diet",
        viewerProfile.diet,
        p.diet_pref,
        viewerProfile.diet === p.diet_pref,
      ),
    );
  }

  // Education
  if (p.educations?.length) {
    const matched =
      !!viewerProfile.education &&
      p.educations.some((e) =>
        viewerProfile.education!.toLowerCase().includes(e.toLowerCase()),
      );
    checks.push(check("Education", viewerProfile.education, p.educations.join(", "), matched));
  }

  const matched = checks.filter((c) => c.matched).length;
  return { total: checks.length, matched, checks };
}

/** Hide a profile from search for the current user. */
export async function hideProfile(otherProfileId: string) {
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) throw new Error("Sign in required");
  const { data: me } = await supabase
    .from("profiles")
    .select("id")
    .eq("user_id", userData.user.id)
    .maybeSingle();
  if (!me) throw new Error("Profile missing");
  const { error } = await supabase
    .from("hidden_profiles")
    .insert({ owner_profile_id: me.id, hidden_profile_id: otherProfileId });
  if (error && !String(error.message).includes("duplicate")) throw error;
}

export async function listHiddenIds(): Promise<string[]> {
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return [];
  const { data: me } = await supabase
    .from("profiles")
    .select("id")
    .eq("user_id", userData.user.id)
    .maybeSingle();
  if (!me) return [];
  const { data } = await supabase
    .from("hidden_profiles")
    .select("hidden_profile_id")
    .eq("owner_profile_id", me.id);
  return (data ?? []).map((r) => r.hidden_profile_id);
}
