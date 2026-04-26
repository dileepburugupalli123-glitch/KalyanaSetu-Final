-- 1. Storage policy: owner-only reads on profile-photos bucket
DROP POLICY IF EXISTS "Authenticated users can read profile photo metadata" ON storage.objects;
DROP POLICY IF EXISTS "Profile photos are publicly readable" ON storage.objects;

CREATE POLICY "Owners can read their own profile photo files"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'profile-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- 2. Column-level lockdown on profiles: revoke contact + admin fields from authenticated role
REVOKE SELECT (mobile_number, mobile_country_code, verification_notes)
  ON public.profiles FROM authenticated;

-- Safe browse/search view (no contact / admin fields)
DROP VIEW IF EXISTS public.public_profiles;
CREATE VIEW public.public_profiles
WITH (security_invoker = on) AS
SELECT
  id, user_id, profile_code, full_name, gender, dob, height_cm,
  marital_status, religion, caste_id, sub_caste, mother_tongue,
  country, state, city, education, profession, employer, annual_income,
  diet, drinking, smoking, about_me, family_type, family_status,
  father_occupation, mother_occupation, siblings,
  verification_status, is_active,
  photo_visibility, profile_visibility, contact_visibility,
  profile_complete_pct, last_active_at, created_at, updated_at,
  profile_for, physical_status,
  star, raasi, gothra, kuja_dosham, birth_time, birth_country,
  birth_state, birth_city, chart_style
FROM public.profiles;

GRANT SELECT ON public.public_profiles TO authenticated, anon;

-- Owner self-view including contact fields
DROP VIEW IF EXISTS public.my_profile;
CREATE VIEW public.my_profile
WITH (security_invoker = on) AS
SELECT * FROM public.profiles
WHERE user_id = auth.uid();

GRANT SELECT ON public.my_profile TO authenticated;

-- 3. Restrictive defense-in-depth policies preventing non-admin role escalation
DROP POLICY IF EXISTS "Block non-admin role inserts" ON public.user_roles;
CREATE POLICY "Block non-admin role inserts"
  ON public.user_roles AS RESTRICTIVE
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Block non-admin role updates" ON public.user_roles;
CREATE POLICY "Block non-admin role updates"
  ON public.user_roles AS RESTRICTIVE
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Block non-admin role deletes" ON public.user_roles;
CREATE POLICY "Block non-admin role deletes"
  ON public.user_roles AS RESTRICTIVE
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));