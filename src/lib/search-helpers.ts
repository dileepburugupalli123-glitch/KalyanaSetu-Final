import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

export type PublicProfile = Database["public"]["Views"]["public_profiles"]["Row"];

export type SearchResultRow = Pick<
  PublicProfile,
  | "id"
  | "profile_code"
  | "full_name"
  | "gender"
  | "dob"
  | "height_cm"
  | "religion"
  | "caste_id"
  | "mother_tongue"
  | "country"
  | "state"
  | "city"
  | "education"
  | "profession"
  | "marital_status"
  | "diet"
  | "physical_status"
  | "star"
  | "raasi"
  | "last_active_at"
  | "is_paid_member"
  | "verification_status"
  | "profile_complete_pct"
>;

export type SearchFilters = {
  gender?: "male" | "female" | "other";
  ageMin?: number;
  ageMax?: number;
  heightMinCm?: number;
  heightMaxCm?: number;
  religions?: string[];
  casteIds?: string[];
  motherTongues?: string[];
  countries?: string[];
  maritalStatuses?: Database["public"]["Enums"]["marital_status_type"][];
  diet?: Database["public"]["Enums"]["diet_type"];
  physicalStatuses?: Database["public"]["Enums"]["physical_status_type"][];
  star?: string;
  raasi?: string;
};

const PAGE_SIZE = 12;

function ageToMaxDob(age: number): string {
  // youngest dob for someone of "age" years old
  const d = new Date();
  d.setFullYear(d.getFullYear() - age);
  return d.toISOString().slice(0, 10);
}
function ageToMinDob(age: number): string {
  // oldest dob for someone exactly "age" years old (i.e. about to turn age+1)
  const d = new Date();
  d.setFullYear(d.getFullYear() - (age + 1));
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export async function searchProfiles(filters: SearchFilters, page: number) {
  // Exclude profiles the current user has hidden
  const { listHiddenIds } = await import("./matching-helpers");
  const hidden = await listHiddenIds();

  let q = supabase
    .from("public_profiles")
    .select(
      "id, profile_code, full_name, gender, dob, height_cm, religion, caste_id, mother_tongue, country, state, city, education, profession, marital_status, diet, physical_status, star, raasi, last_active_at, is_paid_member, verification_status, profile_complete_pct",
      { count: "exact" },
    )
    // Paid members surface first, then most-recently-active
    .order("is_paid_member", { ascending: false })
    .order("last_active_at", { ascending: false });

  if (hidden.length) {
    q = q.not("id", "in", `(${hidden.join(",")})`);
  }

  if (filters.gender) q = q.eq("gender", filters.gender);
  if (filters.maritalStatuses?.length) q = q.in("marital_status", filters.maritalStatuses);
  if (filters.diet) q = q.eq("diet", filters.diet);
  if (filters.physicalStatuses?.length) q = q.in("physical_status", filters.physicalStatuses);
  if (filters.religions?.length) q = q.in("religion", filters.religions);
  if (filters.casteIds?.length) q = q.in("caste_id", filters.casteIds);
  if (filters.motherTongues?.length) q = q.in("mother_tongue", filters.motherTongues);
  if (filters.countries?.length) q = q.in("country", filters.countries);
  if (filters.heightMinCm) q = q.gte("height_cm", filters.heightMinCm);
  if (filters.heightMaxCm) q = q.lte("height_cm", filters.heightMaxCm);
  if (filters.star) q = q.eq("star", filters.star);
  if (filters.raasi) q = q.eq("raasi", filters.raasi);

  if (filters.ageMin) q = q.lte("dob", ageToMaxDob(filters.ageMin));
  if (filters.ageMax) q = q.gte("dob", ageToMinDob(filters.ageMax));

  const from = (page - 1) * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;
  q = q.range(from, to);

  const { data, error, count } = await q;
  if (error) throw error;
  return { rows: data ?? [], total: count ?? 0, pageSize: PAGE_SIZE };
}

export function ageFromDob(dob: string | null | undefined): number | null {
  if (!dob) return null;
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age;
}

export function cmToFtIn(cm: number | null | undefined): string | null {
  if (!cm) return null;
  const totalIn = Math.round(cm / 2.54);
  const ft = Math.floor(totalIn / 12);
  const inch = totalIn % 12;
  return `${ft}' ${inch}"`;
}

export const SEARCH_PAGE_SIZE = PAGE_SIZE;

/** Look up a single profile by its KS-XXXXXX code. Returns null if not found. */
export async function findByProfileCode(code: string) {
  const trimmed = code.trim().toUpperCase();
  if (!trimmed) return null;
  const { data, error } = await supabase
    .from("public_profiles")
    .select(
      "id, profile_code, full_name, gender, dob, height_cm, religion, caste_id, mother_tongue, country, state, city, education, profession, marital_status, diet, physical_status, star, raasi, last_active_at, is_paid_member, verification_status, profile_complete_pct",
    )
    .eq("profile_code", trimmed)
    .maybeSingle();
  if (error) throw error;
  return data as SearchResultRow | null;
}
