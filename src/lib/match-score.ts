import { ageFromDob, type SearchResultRow } from "./search-helpers";

type Viewer = {
  dob?: string | null;
  country?: string | null;
  state?: string | null;
  religion?: string | null;
  caste_id?: string | null;
  mother_tongue?: string | null;
} | null | undefined;

type Prefs = {
  age_min?: number | null;
  age_max?: number | null;
  countries?: string[] | null;
  religions?: string[] | null;
  caste_ids?: string[] | null;
  mother_tongues?: string[] | null;
} | null | undefined;

/**
 * Lightweight client-side match score (0–100) between the viewer (+ their
 * preferences) and a candidate profile. Used on cards. Heuristic, not
 * authoritative — the detailed PreferenceMatch component covers depth.
 */
export function computeMatchScore(
  viewer: Viewer,
  prefs: Prefs,
  candidate: Pick<
    SearchResultRow,
    "dob" | "country" | "state" | "religion" | "caste_id" | "mother_tongue"
  >,
): number | null {
  if (!viewer && !prefs) return null;

  // Weighted dimensions (sum = 100)
  const weights = { age: 25, location: 25, community: 25, language: 15, religion: 10 };
  let score = 0;
  let applicable = 0;

  // Age vs preference range (or vs viewer's own age band ±5)
  const candAge = ageFromDob(candidate.dob);
  if (candAge != null) {
    applicable += weights.age;
    const lo = prefs?.age_min ?? (viewer?.dob ? Math.max(18, (ageFromDob(viewer.dob) ?? 25) - 5) : null);
    const hi = prefs?.age_max ?? (viewer?.dob ? (ageFromDob(viewer.dob) ?? 35) + 5 : null);
    if (lo != null && hi != null) {
      if (candAge >= lo && candAge <= hi) score += weights.age;
      else {
        const dist = candAge < lo ? lo - candAge : candAge - hi;
        score += Math.max(0, weights.age - dist * 4);
      }
    } else {
      score += weights.age * 0.5;
    }
  }

  // Location: country match + state bonus
  if (viewer?.country || prefs?.countries?.length) {
    applicable += weights.location;
    const allowed = prefs?.countries?.length ? prefs.countries : viewer?.country ? [viewer.country] : [];
    if (candidate.country && allowed.includes(candidate.country)) {
      score += weights.location;
    } else if (candidate.country && viewer?.country === candidate.country) {
      score += weights.location * 0.7;
    }
  }

  // Community / caste
  if (prefs?.caste_ids?.length || viewer?.caste_id) {
    applicable += weights.community;
    const allowed = prefs?.caste_ids?.length
      ? prefs.caste_ids
      : viewer?.caste_id
        ? [viewer.caste_id]
        : [];
    if (candidate.caste_id && allowed.includes(candidate.caste_id)) score += weights.community;
  }

  // Language
  if (prefs?.mother_tongues?.length || viewer?.mother_tongue) {
    applicable += weights.language;
    const allowed = prefs?.mother_tongues?.length
      ? prefs.mother_tongues
      : viewer?.mother_tongue
        ? [viewer.mother_tongue]
        : [];
    if (candidate.mother_tongue && allowed.includes(candidate.mother_tongue))
      score += weights.language;
  }

  // Religion
  if (prefs?.religions?.length || viewer?.religion) {
    applicable += weights.religion;
    const allowed = prefs?.religions?.length
      ? prefs.religions
      : viewer?.religion
        ? [viewer.religion]
        : [];
    if (candidate.religion && allowed.includes(candidate.religion)) score += weights.religion;
  }

  if (applicable === 0) return null;
  return Math.max(10, Math.min(100, Math.round((score / applicable) * 100)));
}
