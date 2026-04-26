-- Phase 1: paid membership + hidden profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_paid_member boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS paid_member_until timestamptz NULL;

CREATE INDEX IF NOT EXISTS idx_profiles_profile_code ON public.profiles (profile_code);
CREATE INDEX IF NOT EXISTS idx_profiles_last_active_at ON public.profiles (last_active_at DESC);

-- Hidden profiles
CREATE TABLE IF NOT EXISTS public.hidden_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_profile_id uuid NOT NULL,
  hidden_profile_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_profile_id, hidden_profile_id)
);

ALTER TABLE public.hidden_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner can manage own hidden list"
  ON public.hidden_profiles
  FOR ALL
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles p
                  WHERE p.id = hidden_profiles.owner_profile_id
                    AND p.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p
                       WHERE p.id = hidden_profiles.owner_profile_id
                         AND p.user_id = auth.uid()));

CREATE INDEX IF NOT EXISTS idx_hidden_owner ON public.hidden_profiles (owner_profile_id);

-- Refresh public_profiles view to include is_paid_member
CREATE OR REPLACE VIEW public.public_profiles AS
SELECT id, user_id, profile_code, full_name, gender, dob, height_cm, marital_status,
       religion, caste_id, sub_caste, mother_tongue, country, state, city, education,
       profession, employer, annual_income, diet, drinking, smoking, about_me,
       family_type, family_status, father_occupation, mother_occupation, siblings,
       verification_status, is_active, photo_visibility, profile_visibility,
       contact_visibility, profile_complete_pct, last_active_at, created_at, updated_at,
       profile_for, physical_status, star, raasi, gothra, kuja_dosham, birth_time,
       birth_country, birth_state, birth_city, chart_style,
       is_paid_member
FROM public.profiles;