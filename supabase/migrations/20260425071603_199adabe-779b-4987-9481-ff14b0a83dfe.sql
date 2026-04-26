-- Reports table for users to flag profiles
CREATE TYPE public.report_reason AS ENUM (
  'fake_profile',
  'inappropriate_photos',
  'harassment',
  'spam',
  'married_or_engaged',
  'other'
);

CREATE TYPE public.report_status AS ENUM ('open', 'reviewing', 'resolved', 'dismissed');

CREATE TABLE public.profile_reports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  reported_profile_id UUID NOT NULL,
  reporter_user_id UUID NOT NULL,
  reason public.report_reason NOT NULL,
  details TEXT,
  status public.report_status NOT NULL DEFAULT 'open',
  admin_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (reported_profile_id, reporter_user_id, reason)
);

CREATE INDEX idx_profile_reports_profile ON public.profile_reports(reported_profile_id);
CREATE INDEX idx_profile_reports_status ON public.profile_reports(status);

ALTER TABLE public.profile_reports ENABLE ROW LEVEL SECURITY;

-- Reporter can submit
CREATE POLICY "Users can submit reports"
ON public.profile_reports
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = reporter_user_id);

-- Reporter can view their own reports
CREATE POLICY "Users can view their own reports"
ON public.profile_reports
FOR SELECT
TO authenticated
USING (auth.uid() = reporter_user_id);

-- Admins manage all
CREATE POLICY "Admins manage reports"
ON public.profile_reports
FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER profile_reports_set_updated_at
BEFORE UPDATE ON public.profile_reports
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();