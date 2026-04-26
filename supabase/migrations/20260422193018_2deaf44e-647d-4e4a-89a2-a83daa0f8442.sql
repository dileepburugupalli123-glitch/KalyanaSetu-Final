
-- ============================================================
-- ENUMS
-- ============================================================
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');
CREATE TYPE public.verification_status AS ENUM ('pending', 'verified', 'rejected');
CREATE TYPE public.photo_visibility AS ENUM ('public', 'members_only', 'on_request');
CREATE TYPE public.profile_visibility AS ENUM ('public', 'members_only', 'hidden');
CREATE TYPE public.contact_visibility AS ENUM ('hidden', 'premium_only');
CREATE TYPE public.gender_type AS ENUM ('male', 'female', 'other');
CREATE TYPE public.marital_status_type AS ENUM ('never_married', 'divorced', 'widowed', 'awaiting_divorce');
CREATE TYPE public.diet_type AS ENUM ('vegetarian', 'non_vegetarian', 'eggetarian', 'vegan', 'jain');
CREATE TYPE public.habit_type AS ENUM ('never', 'occasionally', 'regularly');
CREATE TYPE public.family_type AS ENUM ('nuclear', 'joint');
CREATE TYPE public.caste_request_status AS ENUM ('pending', 'approved', 'rejected');

-- ============================================================
-- USER ROLES (separate table — security best practice)
-- ============================================================
CREATE TABLE public.user_roles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function to avoid RLS recursion
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all roles"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage roles"
  ON public.user_roles FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============================================================
-- CASTES LOOKUP
-- ============================================================
CREATE TABLE public.castes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  religion TEXT NOT NULL,
  region TEXT,
  is_approved BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (name, religion)
);
ALTER TABLE public.castes ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_castes_religion ON public.castes (religion, is_approved);

CREATE POLICY "Anyone can view approved castes"
  ON public.castes FOR SELECT
  TO authenticated
  USING (is_approved = true);

CREATE POLICY "Admins can manage castes"
  ON public.castes FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- Seed common castes (extensible; users can request more)
INSERT INTO public.castes (name, religion, region) VALUES
  ('Kamma', 'Hindu', 'South India'),
  ('Reddy', 'Hindu', 'South India'),
  ('Brahmin', 'Hindu', 'Pan India'),
  ('Kapu', 'Hindu', 'South India'),
  ('Naidu', 'Hindu', 'South India'),
  ('Velama', 'Hindu', 'South India'),
  ('Iyer', 'Hindu', 'South India'),
  ('Iyengar', 'Hindu', 'South India'),
  ('Nair', 'Hindu', 'South India'),
  ('Menon', 'Hindu', 'South India'),
  ('Vellalar', 'Hindu', 'South India'),
  ('Chettiar', 'Hindu', 'South India'),
  ('Gowda', 'Hindu', 'South India'),
  ('Lingayat', 'Hindu', 'South India'),
  ('Maratha', 'Hindu', 'West India'),
  ('Patel', 'Hindu', 'West India'),
  ('Brahmin', 'Hindu', 'North India'),
  ('Rajput', 'Hindu', 'North India'),
  ('Jat', 'Hindu', 'North India'),
  ('Khatri', 'Hindu', 'North India'),
  ('Agarwal', 'Hindu', 'North India'),
  ('Gupta', 'Hindu', 'North India'),
  ('Yadav', 'Hindu', 'Pan India'),
  ('Kayastha', 'Hindu', 'Pan India'),
  ('Sunni', 'Muslim', 'Pan India'),
  ('Shia', 'Muslim', 'Pan India'),
  ('Bohra', 'Muslim', 'West India'),
  ('Khoja', 'Muslim', 'West India'),
  ('Catholic', 'Christian', 'Pan India'),
  ('Protestant', 'Christian', 'Pan India'),
  ('Syrian Christian', 'Christian', 'South India'),
  ('Jain', 'Jain', 'Pan India'),
  ('Sikh', 'Sikh', 'North India'),
  ('Jat Sikh', 'Sikh', 'North India'),
  ('Buddhist', 'Buddhist', 'Pan India'),
  ('Parsi', 'Parsi', 'West India'),
  ('Other', 'Other', NULL),
  ('Caste No Bar', 'Other', NULL)
ON CONFLICT DO NOTHING;

-- ============================================================
-- CASTE REQUESTS (user-submitted additions for admin approval)
-- ============================================================
CREATE TABLE public.caste_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  requested_name TEXT NOT NULL,
  religion TEXT NOT NULL,
  region TEXT,
  requested_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status caste_request_status NOT NULL DEFAULT 'pending',
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.caste_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can submit caste requests"
  ON public.caste_requests FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = requested_by);

CREATE POLICY "Users can view their own requests"
  ON public.caste_requests FOR SELECT
  TO authenticated
  USING (auth.uid() = requested_by);

CREATE POLICY "Admins can manage caste requests"
  ON public.caste_requests FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============================================================
-- PROFILES (the main bio-data table)
-- ============================================================

-- Sequence for nice public profile codes: KS-000001, KS-000002 ...
CREATE SEQUENCE public.profile_code_seq START 1000;

CREATE OR REPLACE FUNCTION public.generate_profile_code()
RETURNS TEXT
LANGUAGE SQL
AS $$
  SELECT 'KS-' || LPAD(nextval('public.profile_code_seq')::TEXT, 6, '0')
$$;

CREATE TABLE public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  profile_code TEXT NOT NULL UNIQUE DEFAULT public.generate_profile_code(),

  -- Basic
  full_name TEXT,
  gender gender_type,
  dob DATE,
  height_cm INTEGER,
  marital_status marital_status_type,

  -- Religious & community
  religion TEXT,
  caste_id UUID REFERENCES public.castes(id) ON DELETE SET NULL,
  sub_caste TEXT,
  mother_tongue TEXT,

  -- Location
  country TEXT,
  state TEXT,
  city TEXT,

  -- Education & career
  education TEXT,
  profession TEXT,
  employer TEXT,
  annual_income TEXT,

  -- Lifestyle
  diet diet_type,
  drinking habit_type,
  smoking habit_type,
  about_me TEXT,

  -- Family
  family_type family_type,
  family_status TEXT,
  father_occupation TEXT,
  mother_occupation TEXT,
  siblings TEXT,

  -- Trust
  verification_status verification_status NOT NULL DEFAULT 'pending',
  verification_notes TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,

  -- Privacy
  photo_visibility photo_visibility NOT NULL DEFAULT 'members_only',
  profile_visibility profile_visibility NOT NULL DEFAULT 'members_only',
  contact_visibility contact_visibility NOT NULL DEFAULT 'hidden',

  -- Meta
  profile_complete_pct INTEGER NOT NULL DEFAULT 0,
  onboarding_step INTEGER NOT NULL DEFAULT 0,
  last_active_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Performance indexes
CREATE INDEX idx_profiles_search ON public.profiles (gender, religion, caste_id, mother_tongue);
CREATE INDEX idx_profiles_location ON public.profiles (country, state, city);
CREATE INDEX idx_profiles_age ON public.profiles (dob);
CREATE INDEX idx_profiles_active ON public.profiles (is_active, verification_status, last_active_at DESC);
CREATE INDEX idx_profiles_user_id ON public.profiles (user_id);

-- Helper to check whether a profile is publicly viewable
CREATE OR REPLACE FUNCTION public.is_profile_viewable(_profile_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = _profile_id
      AND is_active = true
      AND verification_status = 'verified'
      AND profile_visibility != 'hidden'
  )
$$;

CREATE POLICY "Users can view their own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can view active verified profiles"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (
    is_active = true
    AND verification_status = 'verified'
    AND profile_visibility != 'hidden'
  );

CREATE POLICY "Admins can view all profiles"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can update any profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can delete their own profile"
  ON public.profiles FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- PARTNER PREFERENCES
-- ============================================================
CREATE TABLE public.partner_preferences (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  profile_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL UNIQUE,
  age_min INTEGER,
  age_max INTEGER,
  height_min_cm INTEGER,
  height_max_cm INTEGER,
  religions TEXT[],
  caste_ids UUID[],
  mother_tongues TEXT[],
  marital_statuses marital_status_type[],
  educations TEXT[],
  countries TEXT[],
  diet_pref diet_type,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.partner_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own preferences"
  ON public.partner_preferences FOR SELECT
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = profile_id AND p.user_id = auth.uid()));

CREATE POLICY "Users can update their own preferences"
  ON public.partner_preferences FOR UPDATE
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = profile_id AND p.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = profile_id AND p.user_id = auth.uid()));

CREATE POLICY "Users can insert their own preferences"
  ON public.partner_preferences FOR INSERT
  TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = profile_id AND p.user_id = auth.uid()));

CREATE TRIGGER trg_partner_prefs_updated_at
  BEFORE UPDATE ON public.partner_preferences
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============================================================
-- PROFILE PHOTOS
-- ============================================================
CREATE TABLE public.profile_photos (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  profile_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  storage_path TEXT NOT NULL,
  thumb_path TEXT,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profile_photos ENABLE ROW LEVEL SECURITY;
CREATE INDEX idx_profile_photos_profile ON public.profile_photos (profile_id, sort_order);

-- Helper: can the current user see this profile's photos?
CREATE OR REPLACE FUNCTION public.can_view_photos(_profile_id UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = _profile_id
      AND (
        p.user_id = auth.uid()                                -- owner
        OR (
          p.is_active = true
          AND p.verification_status = 'verified'
          AND p.profile_visibility != 'hidden'
          AND p.photo_visibility IN ('public', 'members_only')
          AND auth.uid() IS NOT NULL
        )
      )
  )
$$;

CREATE POLICY "View photos based on visibility"
  ON public.profile_photos FOR SELECT
  TO authenticated
  USING (public.can_view_photos(profile_id));

CREATE POLICY "Users can manage own photos"
  ON public.profile_photos FOR ALL
  TO authenticated
  USING (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = profile_id AND p.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = profile_id AND p.user_id = auth.uid()));

-- ============================================================
-- AUTO-CREATE PROFILE ON SIGNUP
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_profile_id UUID;
BEGIN
  -- Create profile
  INSERT INTO public.profiles (user_id, full_name)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', '')
  )
  RETURNING id INTO new_profile_id;

  -- Create preferences row
  INSERT INTO public.partner_preferences (profile_id) VALUES (new_profile_id);

  -- Default role
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user')
  ON CONFLICT DO NOTHING;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- STORAGE BUCKET FOR PHOTOS
-- ============================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('profile-photos', 'profile-photos', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Profile photos are publicly readable"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'profile-photos');

CREATE POLICY "Users can upload to their own folder"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'profile-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can update their own photos"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'profile-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Users can delete their own photos"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'profile-photos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
