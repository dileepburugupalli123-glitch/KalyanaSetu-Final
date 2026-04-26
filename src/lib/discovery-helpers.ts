import { supabase } from "@/integrations/supabase/client";
import { searchProfiles, type SearchFilters, type SearchResultRow } from "./search-helpers";
import { getMyProfile } from "./profile-helpers";

/**
 * Loose fallback recommendations used when strict matching returns nothing.
 * Strategy: drop community/caste/age constraints, keep gender + country.
 */
export async function getFallbackProfiles(limit = 5): Promise<SearchResultRow[]> {
  const profile = await getMyProfile();

  const filters: SearchFilters = {};
  if (profile?.gender === "male") filters.gender = "female";
  else if (profile?.gender === "female") filters.gender = "male";

  // Same country if known, otherwise unconstrained
  if (profile?.country) filters.countries = [profile.country];

  const { rows } = await searchProfiles(filters, 1);
  if (rows.length >= limit) return rows.slice(0, limit);

  // Still nothing? Drop country too.
  const { rows: rows2 } = await searchProfiles(
    { gender: filters.gender },
    1,
  );
  return rows2.slice(0, limit);
}

/** Number of new profiles created in the last `hours` window. */
export async function countNewProfiles(hours = 24): Promise<number> {
  const since = new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
  const { count } = await supabase
    .from("public_profiles")
    .select("id", { count: "exact", head: true })
    .gte("created_at", since);
  return count ?? 0;
}
