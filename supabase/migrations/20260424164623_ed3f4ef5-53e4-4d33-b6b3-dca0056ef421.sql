ALTER TABLE public.partner_preferences
  ADD COLUMN IF NOT EXISTS physical_statuses public.physical_status_type[];