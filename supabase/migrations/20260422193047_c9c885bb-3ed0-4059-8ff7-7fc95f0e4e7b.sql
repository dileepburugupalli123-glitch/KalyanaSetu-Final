
-- Set search_path on previously created functions
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.generate_profile_code()
RETURNS TEXT
LANGUAGE SQL
SET search_path = public
AS $$
  SELECT 'KS-' || LPAD(nextval('public.profile_code_seq')::TEXT, 6, '0')
$$;

-- Restrict bucket listing: drop overly broad SELECT policy and replace with one that
-- prevents enumerating the bucket contents. Files remain accessible by direct URL since
-- the bucket is public, but a SELECT through storage.objects will not list them.
DROP POLICY IF EXISTS "Profile photos are publicly readable" ON storage.objects;

-- Authenticated users can SELECT (needed for signed URLs / direct reads via API),
-- but anonymous LIST is blocked because no policy grants SELECT to 'anon'.
CREATE POLICY "Authenticated users can read profile photo metadata"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'profile-photos');
