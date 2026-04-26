import { supabase } from "@/integrations/supabase/client";
import { searchProfiles, type SearchFilters, type SearchResultRow } from "./search-helpers";
import { getMyProfileId } from "./connections-helpers";
import { getMyPreferences } from "./preferences-helpers";

/**
 * Build SearchFilters from the current user's partner_preferences row,
 * picking the opposite gender by default if preferences don't specify one.
 */
async function buildFiltersFromPreferences(): Promise<SearchFilters> {
  const result = await getMyPreferences();
  const prefs = result?.preferences;
  const profile = result?.profile;

  const filters: SearchFilters = {};

  // Default opposite gender
  if (profile?.gender === "male") filters.gender = "female";
  else if (profile?.gender === "female") filters.gender = "male";

  if (!prefs) return filters;

  if (prefs.age_min) filters.ageMin = prefs.age_min;
  if (prefs.age_max) filters.ageMax = prefs.age_max;
  if (prefs.height_min_cm) filters.heightMinCm = prefs.height_min_cm;
  if (prefs.height_max_cm) filters.heightMaxCm = prefs.height_max_cm;
  if (prefs.religions?.length) filters.religions = prefs.religions;
  if (prefs.caste_ids?.length) filters.casteIds = prefs.caste_ids;
  if (prefs.mother_tongues?.length) filters.motherTongues = prefs.mother_tongues;
  if (prefs.countries?.length) filters.countries = prefs.countries;
  if (prefs.marital_statuses?.length) filters.maritalStatuses = prefs.marital_statuses;
  if (prefs.diet_pref) filters.diet = prefs.diet_pref;
  if (prefs.physical_statuses?.length) filters.physicalStatuses = prefs.physical_statuses;

  return filters;
}

/**
 * Deterministically shuffle a list using a daily seed so the
 * "Daily Recommendations" stay stable for the day, but rotate tomorrow.
 */
function dailyShuffle<T>(items: T[]): T[] {
  const today = new Date();
  const seed =
    today.getUTCFullYear() * 10000 +
    (today.getUTCMonth() + 1) * 100 +
    today.getUTCDate();

  // Mulberry32 PRNG
  let a = seed;
  const rand = () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Top recommendations matched to the user's preferences, daily-shuffled. */
export async function getDailyRecommendations(limit = 8): Promise<SearchResultRow[]> {
  const filters = await buildFiltersFromPreferences();
  const { rows: page1 } = await searchProfiles(filters, 1);
  const { rows: page2 } = await searchProfiles(filters, 2);
  const pool = [...page1, ...page2];
  if (pool.length === 0) return [];
  return dailyShuffle(pool).slice(0, limit);
}

/** Lightweight "Profiles you may like" — broader pool, freshness-weighted. */
export async function getProfilesYouMayLike(limit = 12): Promise<SearchResultRow[]> {
  // Use only gender from preferences for a wider pool
  const result = await getMyPreferences();
  const profile = result?.profile;
  const filters: SearchFilters = {};
  if (profile?.gender === "male") filters.gender = "female";
  else if (profile?.gender === "female") filters.gender = "male";

  const { rows } = await searchProfiles(filters, 1);
  return rows.slice(0, limit);
}

/** Top recommendations matched to the user's preferences via RPC. */
export async function getPersonalizedMatches(limit = 8): Promise<SearchResultRow[]> {
  const myProfileId = await getMyProfileId();
  if (!myProfileId) return [];

  const { data, error } = await supabase.rpc("get_personalized_matches", {
    p_my_profile_id: myProfileId,
    p_limit: limit,
  });

  if (error) {
    console.error("Error fetching personalized matches:", error);
    throw error;
  }
  return (data as SearchResultRow[]) || [];
}

/** Count primary photos for the current user's profile. */
export async function countMyPhotos(): Promise<number> {
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return 0;
  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("user_id", userData.user.id)
    .maybeSingle();
  if (!profile) return 0;
  const { count } = await supabase
    .from("profile_photos")
    .select("id", { count: "exact", head: true })
    .eq("profile_id", profile.id);
  return count ?? 0;
}
