/**
 * Backend-ready helper for the female-user benefit flag.
 *
 * Returns true if the profile should be treated as having premium privileges.
 * Currently: explicit paid members OR female users (business rule). UI is
 * unchanged for now — call this helper from server-side gates as needed.
 */
export function isEffectivelyPremium(
  profile: { is_paid_member?: boolean | null; gender?: string | null } | null | undefined,
): boolean {
  if (!profile) return false;
  if (profile.is_paid_member) return true;
  if (profile.gender === "female") return true;
  return false;
}
